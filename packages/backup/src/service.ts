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
 */
import { join } from 'node:path';

import { z } from 'zod';

import type { Migration } from '@roman-studio/database';

import { createBackup, type BackupResult } from './backup.ts';
import { BACKUP_ERROR_CODES, BackupError, toBackupError, type BackupErrorCode } from './errors.ts';
import { NodeFileSystem, type FileSystem } from './fileSystem.ts';
import { BACKUP_TRIGGERS, type BackupTrigger } from './manifest.ts';
import { recoverBackups, type RecoveryReport } from './recovery.ts';
import { latestBackupDate } from './rotation.ts';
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
    }
  | {
      readonly trigger: BackupTrigger | 'startup';
      readonly outcome: 'failed' | 'timeout';
      readonly code: BackupErrorCode;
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

  #failure: BackupFailure | undefined;

  #stopped = false;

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
      report = await recoverBackups({
        runtime: this.#options.runtime,
        destinations: [this.#options.destination],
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

    this.#failure = await this.#readFailure();
    // Rien n'a encore changé depuis l'ouverture.
    this.#baseline = this.#options.changes();
    return report;
  }

  get running(): boolean {
    return this.#running !== undefined;
  }

  get failure(): BackupFailure | undefined {
    return this.#failure;
  }

  /** La base a changé depuis la dernière copie (ou depuis l'ouverture). */
  hasChanges(): boolean {
    return this.#options.changes() !== this.#baseline;
  }

  /** Date de la sauvegarde la plus récente du dossier. */
  async lastBackupAt(): Promise<Date | undefined> {
    return latestBackupDate(this.#fs, this.#options.destination);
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
      this.#options.onEvent?.({
        trigger,
        outcome: 'published',
        files: result.files,
        sourceBytes: result.sourceBytes,
        archiveBytes: result.archiveBytes,
        durationMs: Math.round(result.durationMs),
        deleted: result.deleted.length,
        ...(result.rotationError === undefined ? {} : { rotationError: result.rotationError }),
      });
      await this.#setFailure(undefined);
      return result;
    } catch (error) {
      const failure = toBackupError(error, 'IO_ERROR', 'Échec de la sauvegarde.');
      // Annulée par la fermeture : atClose signale déjà le délai dépassé.
      const cancelledByClose = this.#stopped && failure.code === 'CANCELLED';

      if (!cancelledByClose) {
        this.#options.onEvent?.({ trigger, outcome: 'failed', code: failure.code });
      }

      if (trigger !== 'manual' && !cancelledByClose) {
        await this.#setFailure({
          at: this.#now().toISOString(),
          trigger,
          reason: 'error',
          code: failure.code,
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
    await this.#setFailure({
      at: this.#now().toISOString(),
      trigger: 'close',
      reason: 'timeout',
      code: 'CANCELLED',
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
    await this.#setFailure(undefined);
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

  async #readFailure(): Promise<BackupFailure | undefined> {
    try {
      const state = z
        .strictObject({ failure: failureSchema.optional() })
        .parse(JSON.parse((await this.#fs.readFile(this.#stateFile)).toString('utf8')));
      return state.failure;
    } catch {
      return undefined;
    }
  }

  async #setFailure(failure: BackupFailure | undefined): Promise<void> {
    this.#failure = failure;

    try {
      await this.#fs.mkdir(this.#options.runtime);
      await this.#fs.writeFileAtomic(
        this.#stateFile,
        JSON.stringify(failure === undefined ? {} : { failure }),
      );
    } catch {
      // État non retenu (disque plein) : le message ne pourra pas s'afficher.
    }
  }
}
