/**
 * Sauvegardes automatiques (L08.03 ; choix de l'auteur du 2026-12-17) :
 * - à la fermeture, si la base a changé depuis la dernière sauvegarde ;
 * - une fois par jour : si aucune sauvegarde n'a moins de 24 heures, une
 *   sauvegarde est lancée peu après l'ouverture, puis vérifiée chaque heure.
 *
 * Une seule sauvegarde à la fois. À la fermeture, l'attente est bornée :
 * au-delà, la sauvegarde est annulée (rien n'est publié) et l'échec est
 * retenu pour être signalé au démarrage suivant. Une sauvegarde réussie
 * efface l'échec retenu.
 *
 * Second dossier (L08.04 ; REQ-FUN-073.03) : après chaque sauvegarde
 * réussie, l'archive y est copiée et vérifiée. Un second dossier absent ou
 * défaillant n'affecte jamais la sauvegarde locale : le résultat de la
 * dernière copie est retenu pour être affiché.
 *
 * L'état (échec à signaler, second dossier, dernière copie) est propre à
 * cet ordinateur : il est rangé dans le dossier de l'application, pas dans
 * la base de l'auteur.
 */
import { join } from 'node:path';

import { z } from 'zod';

import type { Migration } from '@roman-studio/database';

import { createBackup, type BackupResult } from './backup.ts';
import { checkSecondaryFolder, copyToSecondary } from './copy.ts';
import { BACKUP_ERROR_CODES, BackupError, toBackupError, type BackupErrorCode } from './errors.ts';
import { NodeFileSystem, type FileSystem } from './fileSystem.ts';
import { BACKUP_TRIGGERS, type BackupTrigger } from './manifest.ts';
import { recoverBackups, type RecoveryReport } from './recovery.ts';
import { discardRestore, prepareRestore, scheduleRestore, type RestoreOutcome } from './restore.ts';
import { inventory, latestBackupDate, parseArchiveDate } from './rotation.ts';
import type { WorkspaceLayout } from './workspace.ts';

export const DAY_MS = 24 * 60 * 60 * 1000;
/** Première vérification après l'ouverture : 10 minutes. */
export const DAILY_FIRST_DELAY_MS = 10 * 60 * 1000;
/** Vérifications suivantes : chaque heure. */
export const DAILY_INTERVAL_MS = 60 * 60 * 1000;
/** Attente maximale à la fermeture : 2 minutes. */
export const CLOSE_TIMEOUT_MS = 2 * 60 * 1000;
/** Délai laissé à une sauvegarde annulée pour se terminer proprement. */
const SETTLE_MS = 5000;

const STATE_FILE = 'etat.json';

const failureSchema = z.strictObject({
  at: z.iso.datetime(),
  trigger: z.enum(BACKUP_TRIGGERS),
  reason: z.enum(['timeout', 'error']),
  code: z.enum(BACKUP_ERROR_CODES),
});

/** Échec d'une sauvegarde automatique, signalé à l'auteur au démarrage. */
export type BackupFailure = z.infer<typeof failureSchema>;

const copyResultSchema = z.strictObject({
  at: z.iso.datetime(),
  ok: z.boolean(),
  code: z.enum(BACKUP_ERROR_CODES).optional(),
});

/** Résultat de la dernière copie vers le second dossier. */
export type SecondaryCopy = z.infer<typeof copyResultSchema>;

const restoreNoticeSchema = z.strictObject({
  outcome: z.enum(['restored', 'cancelled']),
  restoredAt: z.iso.datetime(),
  safetyAt: z.iso.datetime().optional(),
});

/** Restauration faite (ou annulée) au démarrage, à signaler à l'auteur. */
export type RestoreNotice = z.infer<typeof restoreNoticeSchema>;

const stateSchema = z.strictObject({
  failure: failureSchema.optional(),
  restore: restoreNoticeSchema.optional(),
  secondary: z.string().min(1).optional(),
  lastCopy: copyResultSchema.optional(),
});

type ServiceState = z.infer<typeof stateSchema>;

/** Événement à journaliser : des nombres et des codes, jamais de chemin ni de texte. */
export type BackupEvent =
  | {
      readonly trigger: BackupTrigger;
      readonly outcome: 'published';
      readonly files: number;
      readonly sourceBytes: number;
      readonly archiveBytes: number;
      readonly durationMs: number;
      readonly deleted: number;
      readonly rotationError?: string;
      /** Copie vers le second dossier, s'il y en a un. */
      readonly secondary?: 'copied' | 'failed';
      readonly secondaryCode?: BackupErrorCode;
    }
  | {
      readonly trigger: BackupTrigger | 'startup';
      readonly outcome: 'failed' | 'timeout';
      readonly code: BackupErrorCode;
    }
  | {
      /** Bascule d'une restauration au démarrage (L08.05). */
      readonly trigger: 'startup';
      readonly outcome: 'restored' | 'restore-cancelled';
      readonly code?: string;
    }
  | {
      readonly trigger: 'startup';
      readonly outcome: 'recovered';
      readonly operations: number;
      readonly kept: number;
      readonly removed: number;
    };

export interface BackupServiceOptions {
  readonly workspace: WorkspaceLayout;
  readonly destination: string;
  readonly runtime: string;
  readonly migrations: readonly Migration[];
  readonly appVersion: string;
  /** Compteur de modifications de la base depuis l'ouverture (total_changes). */
  readonly changes: () => number;
  readonly onEvent?: (event: BackupEvent) => void;
  readonly fs?: FileSystem;
  readonly now?: () => Date;
  /** Résultat de la bascule faite au démarrage, avant l'ouverture de la base (L08.05). */
  readonly restoreOutcome?: RestoreOutcome;
}

/** Une sauvegarde de la liste : dans le dossier local, le second, ou les deux. */
export interface BackupListItem {
  readonly name: string;
  readonly createdAt: Date;
  readonly bytes: number;
  readonly local: boolean;
  readonly secondary: boolean;
  /** Marquée .keep : jamais retirée par la rotation. */
  readonly kept: boolean;
}

export type CloseOutcome = 'published' | 'skipped' | 'timeout' | 'failed';

export class BackupService {
  readonly #options: BackupServiceOptions;

  readonly #fs: FileSystem;

  readonly #now: () => Date;

  /** Valeur du compteur de modifications au moment de la dernière copie. */
  #baseline: number;

  #running: Promise<BackupResult> | undefined;

  #controller: AbortController | undefined;

  #timers: NodeJS.Timeout[] = [];

  #state: ServiceState = {};

  #stopped = false;

  #saving: Promise<void> = Promise.resolve();

  constructor(options: BackupServiceOptions) {
    this.#options = options;
    this.#fs = options.fs ?? new NodeFileSystem();
    this.#now = options.now ?? (() => new Date());
    this.#baseline = options.changes();
  }

  /**
   * Reprise des sauvegardes interrompues et lecture de l'échec retenu.
   * Un échec de la reprise est journalisé ; il n'empêche pas de démarrer.
   */
  async start(): Promise<RecoveryReport | undefined> {
    let report: RecoveryReport | undefined;

    try {
      this.#state = await this.#readState();
      report = await recoverBackups({
        runtime: this.#options.runtime,
        destinations: [
          this.#options.destination,
          ...(this.#state.secondary === undefined ? [] : [this.#state.secondary]),
        ],
        fs: this.#fs,
      });

      if (report.operations > 0 || report.removed > 0) {
        this.#options.onEvent?.({ trigger: 'startup', outcome: 'recovered', ...report });
      }
    } catch (error) {
      this.#options.onEvent?.({
        trigger: 'startup',
        outcome: 'failed',
        code: toBackupError(error, 'IO_ERROR', 'Reprise impossible.').code,
      });
    }

    const restored = this.#options.restoreOutcome;

    if (restored !== undefined && restored.outcome !== 'none') {
      await this.#save({
        ...this.#state,
        restore: {
          outcome: restored.outcome,
          restoredAt: restored.restoredAt,
          ...(restored.outcome === 'restored' && restored.safetyAt !== undefined
            ? { safetyAt: restored.safetyAt }
            : {}),
        },
      });
    }

    // Rien n'a encore changé depuis l'ouverture.
    this.#baseline = this.#options.changes();
    return report;
  }

  get running(): boolean {
    return this.#running !== undefined;
  }

  get failure(): BackupFailure | undefined {
    return this.#state.failure;
  }

  /** Restauration faite ou annulée au dernier démarrage, à signaler. */
  get restoreNotice(): RestoreNotice | undefined {
    return this.#state.restore;
  }

  async dismissRestore(): Promise<void> {
    await this.#save({ ...this.#state, restore: undefined });
  }

  /**
   * Prépare la restauration complète de la sauvegarde `name` (L08.05) :
   * archive relue et extraite dans la zone isolée, puis sauvegarde de
   * l'état actuel (« avant restauration »), puis inscription. La bascule
   * aura lieu au prochain démarrage ; plus aucune sauvegarde ne démarre
   * d'ici là. En cas d'échec, rien n'est inscrit ni touché.
   */
  async restore(name: string, from: 'local' | 'secondary'): Promise<{ restoredAt: string }> {
    const folder = from === 'local' ? this.#options.destination : this.#state.secondary;

    if (folder === undefined || parseArchiveDate(name) === null) {
      throw new BackupError('DESTINATION_UNAVAILABLE', 'Sauvegarde introuvable.');
    }

    if (this.#running !== undefined) {
      await this.#running.catch(() => undefined);
    }

    const archivePath = join(folder, name);

    if (!(await this.#fs.exists(archivePath))) {
      throw new BackupError('DESTINATION_UNAVAILABLE', 'Sauvegarde introuvable.');
    }

    const plan = await prepareRestore({
      archivePath,
      workspace: this.#options.workspace,
      runtime: this.#options.runtime,
      migrations: this.#options.migrations,
      fs: this.#fs,
    });

    try {
      const safety = await this.run('restore');
      await scheduleRestore({
        plan,
        safetyAt: safety.manifest.createdAt,
        runtime: this.#options.runtime,
        fs: this.#fs,
      });
    } catch (error) {
      await discardRestore({ plan, workspace: this.#options.workspace, fs: this.#fs });
      throw error;
    }

    this.stop();
    return { restoredAt: plan.restoredAt };
  }

  /** Second dossier choisi par l'auteur, s'il y en a un. */
  get secondary(): string | undefined {
    return this.#state.secondary;
  }

  /** Résultat de la dernière copie vers le second dossier. */
  get lastCopy(): SecondaryCopy | undefined {
    return this.#state.lastCopy;
  }

  /** Choisit le second dossier, après contrôle ; la prochaine sauvegarde y sera copiée. */
  async setSecondary(folder: string): Promise<void> {
    await checkSecondaryFolder(folder, {
      destination: this.#options.destination,
      workspace: this.#options.workspace,
      fs: this.#fs,
    });
    await this.#save({ ...this.#state, secondary: folder, lastCopy: undefined });
  }

  /** Arrête les copies vers le second dossier ; rien n'y est effacé. */
  async removeSecondary(): Promise<void> {
    await this.#save({ ...this.#state, secondary: undefined, lastCopy: undefined });
  }

  /** La base a changé depuis la dernière copie (ou depuis l'ouverture). */
  hasChanges(): boolean {
    return this.#options.changes() !== this.#baseline;
  }

  /** Date de la sauvegarde la plus récente du dossier. */
  async lastBackupAt(): Promise<Date | undefined> {
    return latestBackupDate(this.#fs, this.#options.destination);
  }

  /**
   * Sauvegardes complètes des deux dossiers, la plus récente en premier :
   * date, taille et emplacements. Les archives ne sont pas relues (liste
   * rapide) ; un dossier absent est simplement ignoré.
   */
  async list(): Promise<BackupListItem[]> {
    const items = new Map<string, BackupListItem>();
    const folders: [string | undefined, 'local' | 'secondary'][] = [
      [this.#options.destination, 'local'],
      [this.#state.secondary, 'secondary'],
    ];

    for (const [folder, place] of folders) {
      const stats =
        folder === undefined ? undefined : await this.#fs.lstat(folder).catch(() => undefined);

      if (folder === undefined || stats?.isDirectory() !== true) {
        continue;
      }

      for (const item of await inventory(this.#fs, folder, { verify: false })) {
        if (item.status !== 'valid' || item.date === null) {
          continue;
        }

        const size =
          (await this.#fs.stat(join(folder, item.name)).catch(() => undefined))?.size ?? 0;
        const known = items.get(item.name) ?? {
          name: item.name,
          createdAt: item.date,
          bytes: size,
          local: false,
          secondary: false,
          kept: false,
        };
        items.set(item.name, { ...known, [place]: true, kept: known.kept || item.protected });
      }
    }

    return [...items.values()].sort(
      (left, right) =>
        right.createdAt.getTime() - left.createdAt.getTime() || right.name.localeCompare(left.name),
    );
  }

  /** Aucune sauvegarde de moins de 24 heures. */
  async isDue(): Promise<boolean> {
    const last = await this.lastBackupAt();
    return last === undefined || this.#now().getTime() - last.getTime() >= DAY_MS;
  }

  /** Lance une sauvegarde après celle en cours, s'il y en a une. */
  async run(trigger: BackupTrigger): Promise<BackupResult> {
    if (this.#stopped) {
      throw new BackupError('CANCELLED', 'Application en cours de fermeture.');
    }

    const previous = this.#running;

    if (previous !== undefined) {
      await previous.catch(() => undefined);
    }

    const controller = new AbortController();
    // La tâche comprend la sauvegarde ET sa suite (journal, échec retenu) :
    // tant qu'elle n'est pas finie, une sauvegarde est « en cours ».
    const task = this.#execute(trigger, controller.signal);
    this.#running = task;
    this.#controller = controller;

    try {
      return await task;
    } finally {
      if (this.#running === task) {
        this.#running = undefined;
        this.#controller = undefined;
      }
    }
  }

  async #execute(trigger: BackupTrigger, signal: AbortSignal): Promise<BackupResult> {
    let baseline = this.#baseline;

    try {
      const result = await createBackup({
        workspace: this.#options.workspace,
        destination: this.#options.destination,
        createDestination: true,
        runtime: this.#options.runtime,
        migrations: this.#options.migrations,
        trigger,
        appVersion: this.#options.appVersion,
        fs: this.#fs,
        now: this.#now,
        control: { signal },
        beforeCapture: () => {
          baseline = this.#options.changes();
        },
      });
      this.#baseline = baseline;
      const copy = await this.#copy(result, signal);
      this.#options.onEvent?.({
        trigger,
        outcome: 'published',
        files: result.files,
        sourceBytes: result.sourceBytes,
        archiveBytes: result.archiveBytes,
        durationMs: Math.round(result.durationMs),
        deleted: result.deleted.length,
        ...(result.rotationError === undefined ? {} : { rotationError: result.rotationError }),
        ...(copy === undefined
          ? {}
          : {
              secondary: copy.ok ? ('copied' as const) : ('failed' as const),
              ...(copy.code === undefined ? {} : { secondaryCode: copy.code }),
            }),
      });
      await this.#save({
        ...this.#state,
        failure: undefined,
        ...(copy === undefined ? {} : { lastCopy: copy }),
      });
      return result;
    } catch (error) {
      const failure = toBackupError(error, 'IO_ERROR', 'Échec de la sauvegarde.');
      // Annulée par la fermeture : atClose signale déjà le délai dépassé.
      const cancelledByClose = this.#stopped && failure.code === 'CANCELLED';

      if (!cancelledByClose) {
        this.#options.onEvent?.({ trigger, outcome: 'failed', code: failure.code });
      }

      // Sauvegarde demandée par l'auteur : l'échec lui est montré tout de suite.
      if (trigger !== 'manual' && trigger !== 'restore' && !cancelledByClose) {
        await this.#save({
          ...this.#state,
          failure: { at: this.#now().toISOString(), trigger, reason: 'error', code: failure.code },
        });
      }

      throw failure;
    }
  }

  /**
   * Sauvegarde quotidienne : première vérification après `firstDelayMs`,
   * puis toutes les `intervalMs`. Les minuteries ne retiennent jamais
   * l'application ouverte.
   */
  scheduleDaily(firstDelayMs = DAILY_FIRST_DELAY_MS, intervalMs = DAILY_INTERVAL_MS): void {
    const tick = async (): Promise<void> => {
      try {
        if (this.#stopped || this.running || !(await this.isDue())) {
          return;
        }

        await this.run('daily');
      } catch {
        // Échec journalisé et retenu par run ; nouvel essai à la prochaine heure.
      }
    };

    const first = setTimeout(() => {
      void tick();
      const every = setInterval(() => void tick(), intervalMs);
      every.unref();
      this.#timers.push(every);
    }, firstDelayMs);
    first.unref();
    this.#timers.push(first);
  }

  /** Une sauvegarde sera faite ou attendue à la fermeture. */
  needsCloseBackup(): boolean {
    // Restauration inscrite : plus aucune sauvegarde avant le redémarrage.
    if (this.#stopped) {
      return false;
    }

    return this.running || this.hasChanges();
  }

  /**
   * Fermeture : attend la sauvegarde en cours, puis sauvegarde si la base a
   * changé. Jamais plus de `timeoutMs` : au-delà, la sauvegarde est annulée,
   * rien n'est publié, et l'échec est retenu pour le démarrage suivant.
   */
  async atClose(timeoutMs = CLOSE_TIMEOUT_MS): Promise<CloseOutcome> {
    this.#stopTimers();
    const deadline = Date.now() + timeoutMs;

    const work = (async (): Promise<CloseOutcome> => {
      if (this.#running !== undefined) {
        await this.#running.catch(() => undefined);
      }

      if (!this.hasChanges()) {
        return 'skipped';
      }

      try {
        await this.run('close');
        return 'published';
      } catch {
        return 'failed';
      }
    })();

    let timer: NodeJS.Timeout | undefined;
    const expired = new Promise<'expired'>((resolve) => {
      timer = setTimeout(() => resolve('expired'), Math.max(0, deadline - Date.now()));
    });

    try {
      const first = await Promise.race([work, expired]);

      if (first !== 'expired') {
        return first;
      }
    } finally {
      clearTimeout(timer);
    }

    // Délai dépassé : annulation ; plus aucune sauvegarde ne démarre.
    this.#stopped = true;
    this.#controller?.abort();
    await this.#save({
      ...this.#state,
      failure: {
        at: this.#now().toISOString(),
        trigger: 'close',
        reason: 'timeout',
        code: 'CANCELLED',
      },
    });
    this.#options.onEvent?.({ trigger: 'close', outcome: 'timeout', code: 'CANCELLED' });

    let settle: NodeJS.Timeout | undefined;
    const settled = await Promise.race([
      work,
      new Promise<'expired'>((resolve) => {
        settle = setTimeout(() => resolve('expired'), SETTLE_MS);
      }),
    ]);
    clearTimeout(settle);

    // Publiée malgré tout pendant l'annulation (étape finale non interrompue).
    return settled === 'published' ? 'published' : 'timeout';
  }

  /** L'auteur a pris connaissance de l'échec signalé. */
  async dismissFailure(): Promise<void> {
    await this.#save({ ...this.#state, failure: undefined });
  }

  /** Copie vers le second dossier ; jamais d'erreur : le résultat est rendu. */
  async #copy(result: BackupResult, signal: AbortSignal): Promise<SecondaryCopy | undefined> {
    const folder = this.#state.secondary;

    if (folder === undefined) {
      return undefined;
    }

    const at = this.#now().toISOString();

    try {
      await copyToSecondary({
        archivePath: result.archivePath,
        name: result.name,
        folder,
        destination: this.#options.destination,
        workspace: this.#options.workspace,
        fs: this.#fs,
        control: { signal },
      });
      return { at, ok: true };
    } catch (error) {
      return {
        at,
        ok: false,
        code: toBackupError(error, 'DESTINATION_UNAVAILABLE', 'Copie impossible.').code,
      };
    }
  }

  stop(): void {
    this.#stopped = true;
    this.#stopTimers();
  }

  #stopTimers(): void {
    for (const timer of this.#timers) {
      clearTimeout(timer);
    }
    this.#timers = [];
  }

  get #stateFile(): string {
    return join(this.#options.runtime, STATE_FILE);
  }

  async #readState(): Promise<ServiceState> {
    try {
      return stateSchema.parse(
        JSON.parse((await this.#fs.readFile(this.#stateFile)).toString('utf8')),
      );
    } catch {
      return {};
    }
  }

  /**
   * Toutes les écritures de l'état sont terminées. À attendre avant de
   * quitter : sous Windows, une écriture lente (antivirus) pourrait sinon
   * être coupée par l'arrêt de l'application.
   */
  async settled(): Promise<void> {
    await this.#saving;
  }

  /** Écritures de l'état l'une après l'autre, dans l'ordre des demandes. */
  #save(state: ServiceState): Promise<void> {
    this.#state = state;
    this.#saving = this.#saving.then(() => this.#write(state));
    return this.#saving;
  }

  async #write(state: ServiceState): Promise<void> {
    try {
      await this.#fs.mkdir(this.#options.runtime);
      await this.#fs.writeFileAtomic(this.#stateFile, JSON.stringify(state));
    } catch {
      // État non retenu (disque plein) : il sera perdu à la fermeture.
    }
  }
}
