/**
 * Restauration complète de l'espace (L08.05, reprise du POC-05 ;
 * REQ-FUN-073.04).
 *
 * En deux temps ; l'espace actif n'est jamais modifié avant que le nouveau
 * soit complet et vérifié :
 *
 * 1. Préparation, application ouverte (`prepareRestore`) : l'archive est
 *    relue en entier (empreintes, base, correspondance base ↔ fichiers) et
 *    extraite dans une zone isolée, sur le même disque que l'espace pour que
 *    la bascule ne soit que des renommages. Une archive abîmée est refusée :
 *    rien n'est touché.
 * 2. Bascule, au démarrage suivant, base fermée (`applyPendingRestore`) :
 *    l'espace actif (base, ressources, sources) est mis de côté, l'espace
 *    restauré prend sa place, il est contrôlé, puis l'ancien est retiré.
 *
 * Chaque étape est inscrite dans un fichier d'état écrit de façon atomique.
 * Après une coupure ou une erreur avant la fin du contrôle, l'opération est
 * annulée : l'ancien espace revient, tel quel. Après le contrôle, elle est
 * terminée. Jamais de mélange. Le dossier « Sauvegardes » n'est jamais
 * touché.
 */
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { migrationChecksum, type Migration } from '@roman-studio/database';
import { z } from 'zod';

import { DATABASE_ENTRY, DEFAULT_LIMITS, type ExtractionLimits } from './config.ts';
import { BackupError, toBackupError } from './errors.ts';
import { checkpoint, type RunControl } from './faults.ts';
import { NodeFileSystem, type FileSystem } from './fileSystem.ts';
import { validateArchive } from './validator.ts';
import type { WorkspaceLayout } from './workspace.ts';

/** Zone isolée, à côté de l'espace (même disque) : `Roman Studio\.restauration`. */
export const RESTORE_FOLDER = '.restauration';
const STATE_FILE = 'restauration.json';

const ITEMS = ['database', 'wal', 'shm', 'assets', 'sources'] as const;
type Item = (typeof ITEMS)[number];

const PHASES = ['prepared', 'switching', 'verified'] as const;

const stateSchema = z.strictObject({
  id: z.uuid(),
  phase: z.enum(PHASES),
  /** Date de la sauvegarde restaurée (manifeste). */
  restoredAt: z.iso.datetime(),
  /** Date de la sauvegarde « avant restauration ». */
  safetyAt: z.iso.datetime().optional(),
  /** Éléments présents dans l'espace actif avant la bascule. */
  present: z.array(z.enum(ITEMS)).optional(),
});

type RestoreState = z.infer<typeof stateSchema>;

export interface RestorePlan {
  readonly id: string;
  readonly restoredAt: string;
}

/** Résultat de la bascule, au démarrage. */
export type RestoreOutcome =
  | { readonly outcome: 'none' }
  | {
      readonly outcome: 'restored';
      readonly restoredAt: string;
      readonly safetyAt?: string;
    }
  | {
      /** Annulée (coupure, contrôle en échec) : l'espace d'avant est revenu. */
      readonly outcome: 'cancelled';
      readonly restoredAt: string;
      readonly code: string;
    };

function zone(workspace: WorkspaceLayout, id: string): string {
  return join(dirname(workspace.database), RESTORE_FOLDER, id);
}

/** Emplacement actif d'un élément de l'espace. */
function active(workspace: WorkspaceLayout, item: Item): string {
  switch (item) {
    case 'database':
      return workspace.database;
    case 'wal':
      return `${workspace.database}-wal`;
    case 'shm':
      return `${workspace.database}-shm`;
    case 'assets':
      return workspace.assets;
    case 'sources':
      return workspace.sources;
  }
}

/** Emplacement de l'élément restauré, dans la zone isolée. */
function restored(base: string, item: Item): string {
  switch (item) {
    case 'database':
      return join(base, 'espace', ...DATABASE_ENTRY.split('/'));
    case 'wal':
    case 'shm':
      return join(base, 'espace', 'database', `roman-studio.db-${item}`);
    case 'assets':
      return join(base, 'espace', 'ressources');
    case 'sources':
      return join(base, 'espace', 'sources');
  }
}

/** Emplacement de l'élément mis de côté (ancien espace), dans la zone isolée. */
function previous(base: string, item: Item): string {
  return join(base, 'ancien', item);
}

class RestoreJournal {
  readonly #fs: FileSystem;

  readonly #file: string;

  constructor(fs: FileSystem, runtime: string) {
    this.#fs = fs;
    this.#file = join(runtime, STATE_FILE);
  }

  async read(): Promise<RestoreState | undefined> {
    if (!(await this.#fs.exists(this.#file))) {
      return undefined;
    }

    try {
      return stateSchema.parse(JSON.parse((await this.#fs.readFile(this.#file)).toString('utf8')));
    } catch (error) {
      throw new BackupError('INVALID_MANIFEST', 'État de restauration illisible.', {
        cause: error,
      });
    }
  }

  async write(state: RestoreState): Promise<void> {
    await this.#fs.mkdir(dirname(this.#file));
    await this.#fs.writeFileAtomic(this.#file, JSON.stringify(state));
  }

  async remove(): Promise<void> {
    await this.#fs.rm(this.#file);
  }
}

/**
 * Préparation (application ouverte) : relecture intégrale et extraction dans
 * la zone isolée. Rien de l'espace actif n'est touché ; en cas d'échec, la
 * zone est retirée.
 */
export async function prepareRestore(options: {
  readonly archivePath: string;
  readonly workspace: WorkspaceLayout;
  readonly runtime: string;
  readonly migrations: readonly Migration[];
  readonly fs?: FileSystem;
  readonly limits?: ExtractionLimits;
  readonly control?: RunControl;
}): Promise<RestorePlan> {
  const fs = options.fs ?? new NodeFileSystem();
  const journal = new RestoreJournal(fs, options.runtime);

  if ((await journal.read()) !== undefined) {
    throw new BackupError('LOCKED', 'Une restauration attend déjà le redémarrage.');
  }

  const id = randomUUID();
  const base = zone(options.workspace, id);

  try {
    // Place : au moins la taille de l'archive dépliée (estimée large).
    const size = (await fs.stat(options.archivePath)).size;
    await fs.mkdir(join(base, 'verification'));

    if ((await fs.availableBytes(base)) < size * 2 + 1024 * 1024) {
      throw new BackupError('NO_SPACE', 'Espace insuffisant pour préparer la restauration.');
    }

    checkpoint('restore:extract', options.control);
    const { manifest } = await validateArchive(fs, options.archivePath, {
      migrations: options.migrations,
      scratch: join(base, 'verification'),
      extractTo: join(base, 'espace'),
      limits: options.limits ?? DEFAULT_LIMITS,
    });
    await fs.rm(join(base, 'verification'));

    return { id, restoredAt: manifest.createdAt };
  } catch (error) {
    await fs.rm(base).catch(() => undefined);
    throw toBackupError(error, 'IO_ERROR', 'Préparation de la restauration impossible.');
  }
}

/** Inscrit la restauration préparée : elle aura lieu au prochain démarrage. */
export async function scheduleRestore(options: {
  readonly plan: RestorePlan;
  readonly safetyAt?: string;
  readonly runtime: string;
  readonly fs?: FileSystem;
}): Promise<void> {
  await new RestoreJournal(options.fs ?? new NodeFileSystem(), options.runtime).write({
    id: options.plan.id,
    phase: 'prepared',
    restoredAt: options.plan.restoredAt,
    ...(options.safetyAt === undefined ? {} : { safetyAt: options.safetyAt }),
  });
}

/** Abandonne une restauration préparée mais pas encore inscrite. */
export async function discardRestore(options: {
  readonly plan: RestorePlan;
  readonly workspace: WorkspaceLayout;
  readonly fs?: FileSystem;
}): Promise<void> {
  await (options.fs ?? new NodeFileSystem()).rm(zone(options.workspace, options.plan.id));
}

/** Contrôle de la base restaurée, à sa place : intégrité et migrations connues. */
function verifyDatabase(path: string, migrations: readonly Migration[]): void {
  let database: DatabaseSync;

  try {
    database = new DatabaseSync(path, { readOnly: true, allowExtension: false });
  } catch (error) {
    throw new BackupError('INTEGRITY', 'Base restaurée illisible.', { cause: error });
  }

  try {
    let check;

    try {
      check = database.prepare('PRAGMA quick_check').all();
    } catch (error) {
      throw new BackupError('INTEGRITY', 'Base restaurée abîmée.', { cause: error });
    }

    if (check.length !== 1 || check[0]?.['quick_check'] !== 'ok') {
      throw new BackupError('INTEGRITY', 'Base restaurée abîmée.');
    }

    const history = database
      .prepare('SELECT version, checksum FROM schema_migrations ORDER BY version')
      .all();

    if (
      history.length === 0 ||
      history.some(
        (row, index) =>
          migrations[index] === undefined ||
          row['checksum'] !== migrationChecksum(migrations[index]),
      )
    ) {
      throw new BackupError('INCOMPATIBLE', 'Base restaurée d’une version inconnue.');
    }
  } finally {
    database.close();
  }
}

/** Remet l'ancien espace en place ; sans effet sur ce qui n'a pas bougé. */
async function rollback(
  fs: FileSystem,
  workspace: WorkspaceLayout,
  base: string,
  present: readonly Item[],
): Promise<void> {
  for (const item of ITEMS) {
    const target = active(workspace, item);
    const old = previous(base, item);
    const oldAside = await fs.exists(old);

    // L'élément en place est le nouveau si l'ancien est de côté, ou s'il
    // n'y avait rien avant la bascule.
    if ((oldAside || !present.includes(item)) && (await fs.exists(target))) {
      await fs.rm(target);
    }

    if (oldAside) {
      await fs.rename(old, target);
    }
  }
}

/**
 * Bascule au démarrage, AVANT l'ouverture de la base. Sans restauration en
 * attente : rien. À appeler à chaque démarrage : elle reprend aussi une
 * bascule coupée (annulée, ou terminée si le contrôle avait réussi).
 */
export async function applyPendingRestore(options: {
  readonly workspace: WorkspaceLayout;
  readonly runtime: string;
  readonly migrations: readonly Migration[];
  readonly fs?: FileSystem;
  readonly control?: RunControl;
}): Promise<RestoreOutcome> {
  const fs = options.fs ?? new NodeFileSystem();
  const { workspace, control } = options;
  const journal = new RestoreJournal(fs, options.runtime);
  let state: RestoreState | undefined;

  try {
    state = await journal.read();
  } catch {
    // État illisible : il ne peut rien désigner de sûr ; l'espace actif reste.
    await journal.remove();
    return { outcome: 'none' };
  }

  if (state === undefined) {
    // Préparation jamais inscrite (application fermée avant) : zone retirée.
    await fs.rm(join(dirname(workspace.database), RESTORE_FOLDER));
    return { outcome: 'none' };
  }

  const base = zone(workspace, state.id);
  const finish = async (outcome: RestoreOutcome): Promise<RestoreOutcome> => {
    checkpoint('restore:cleanup', control);
    await fs.rm(base);
    await journal.remove();
    return outcome;
  };

  // Contrôle déjà réussi : la restauration est terminée.
  if (state.phase === 'verified') {
    return finish({
      outcome: 'restored',
      restoredAt: state.restoredAt,
      ...(state.safetyAt === undefined ? {} : { safetyAt: state.safetyAt }),
    });
  }

  // Bascule commencée puis coupée : annulée.
  if (state.phase === 'switching') {
    await rollback(fs, workspace, base, state.present ?? []);
    return finish({ outcome: 'cancelled', restoredAt: state.restoredAt, code: 'INTERRUPTED' });
  }

  // Bascule.
  const present: Item[] = [];

  for (const item of ITEMS) {
    if (await fs.exists(active(workspace, item))) {
      present.push(item);
    }
  }

  if (!(await fs.exists(restored(base, 'database')))) {
    // Zone restaurée absente : rien à basculer.
    return finish({ outcome: 'cancelled', restoredAt: state.restoredAt, code: 'MISSING' });
  }

  state = { ...state, phase: 'switching', present };
  await journal.write(state);

  try {
    await fs.mkdir(join(base, 'ancien'));

    for (const [index, item] of present.entries()) {
      await fs.rename(active(workspace, item), previous(base, item));

      // Coupure possible avec une partie seulement de l'ancien espace de côté.
      if (index === 0) {
        checkpoint('restore:aside', control);
      }
    }

    let moved = 0;

    for (const item of ITEMS) {
      if (await fs.exists(restored(base, item))) {
        await fs.mkdir(dirname(active(workspace, item)));
        await fs.rename(restored(base, item), active(workspace, item));
        moved += 1;

        // Coupure possible avec une partie seulement du nouvel espace en place.
        if (moved === 1) {
          checkpoint('restore:switch', control);
        }
      }
    }

    checkpoint('restore:verify', control);
    verifyDatabase(workspace.database, options.migrations);
    await journal.write({ ...state, phase: 'verified' });
  } catch (error) {
    await rollback(fs, workspace, base, present);
    return finish({
      outcome: 'cancelled',
      restoredAt: state.restoredAt,
      code: toBackupError(error, 'IO_ERROR', 'Bascule impossible.').code,
    });
  }

  return finish({
    outcome: 'restored',
    restoredAt: state.restoredAt,
    ...(state.safetyAt === undefined ? {} : { safetyAt: state.safetyAt }),
  });
}
