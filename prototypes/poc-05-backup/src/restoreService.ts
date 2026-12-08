/**
 * Restauration d'une sauvegarde (BKP-033 à BKP-046).
 *
 * L'espace actif n'est jamais modifié avant que la nouvelle version soit
 * complète et validée :
 * 1. Validation intégrale de l'archive et extraction dans un espace isolé
 *    (`runtime/staging/<id>/workspace`).
 * 2. Copie de récupération : l'espace actif est déplacé (renommage
 *    atomique) vers `runtime/recovery/<id>`.
 * 3. Bascule : l'espace restauré est renommé en espace actif.
 * 4. Contrôle de l'espace actif, puis validation (« committed »).
 * 5. Nettoyage de la copie de récupération.
 *
 * Chaque étape irréversible est précédée et suivie d'une écriture du
 * journal. En cas d'échec avant validation, l'état précédent est rétabli.
 * Après une coupure, `recoverOperations` termine ou annule l'opération
 * selon le journal et l'état réel des répertoires : jamais d'état hybride.
 */
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';

import { openDatabase } from '../../poc-03a-sqlite/src/database/connection.ts';
import { DEFAULT_LIMITS, type ExtractionLimits } from './config.ts';
import { validateArchive } from './archive/validator.ts';
import { BackupError, toBackupError } from './errors.ts';
import { checkpoint, type RunControl } from './faults.ts';
import type { FileSystem } from './fileSystem.ts';
import { OperationJournal, type JournalEntry } from './journal.ts';
import type { Manifest } from './manifest.ts';
import { ProgressTracker, type ProgressListener } from './progress.ts';
import { assertAllowedPath, isInside } from './security/pathPolicy.ts';
import { ASSET_KINDS, databaseFile } from './workspace/workspace.ts';

export interface RestoreOptions {
  fs: FileSystem;
  archive: string;
  workspace: string;
  runtime: string;
  allowedRoots: readonly string[];
  limits?: ExtractionLimits;
  onProgress?: ProgressListener;
  control?: RunControl;
}

export interface RestoreResult {
  operationId: string;
  manifest: Manifest;
  replacedExisting: boolean;
  durationMs: number;
  /** Nettoyage reporté (la reprise le terminera) ; la restauration est valide. */
  cleanupPending: boolean;
}

const PHASES = [
  ['prepare', 2],
  ['extract', 80],
  ['verify', 10],
  ['switch', 8],
] as const;

/** Contrôle rapide d'un espace actif après bascule. */
export function quickCheckWorkspace(workspace: string): void {
  const database = openDatabase(databaseFile(workspace), { readOnly: true });

  try {
    const rows = database.prepare('PRAGMA quick_check').all();

    if (rows.length !== 1 || rows[0]?.['quick_check'] !== 'ok') {
      throw new BackupError('INTEGRITY', 'Espace restauré invalide après bascule.');
    }
  } finally {
    database.close();
  }
}

/** Toute erreur est typée (CRIT-103) : aucune erreur système brute ne sort. */
export async function restoreBackup(options: RestoreOptions): Promise<RestoreResult> {
  try {
    return await restoreBackupUnsafe(options);
  } catch (error) {
    throw toBackupError(error, 'IO_ERROR', 'Échec de la restauration.');
  }
}

async function restoreBackupUnsafe(options: RestoreOptions): Promise<RestoreResult> {
  const { fs, archive, workspace, runtime } = options;
  const control: RunControl = { ...options.control };
  const limits = options.limits ?? DEFAULT_LIMITS;
  const progress = new ProgressTracker(options.onProgress, PHASES);
  const started = performance.now();
  const id = randomUUID();
  const stagingRoot = join(runtime, 'staging', id);
  const staging = join(stagingRoot, 'workspace');
  const recovery = join(runtime, 'recovery', id);
  const journal = new OperationJournal(fs, runtime);

  // 1. Préparation ------------------------------------------------------------
  progress.report('prepare');
  checkpoint('restore:prepare', control);

  await assertAllowedPath(fs, archive, options.allowedRoots, 'Archive');
  await assertAllowedPath(fs, workspace, options.allowedRoots, 'Espace de travail');
  await assertAllowedPath(fs, runtime, options.allowedRoots, 'Répertoire de travail');

  if (isInside(workspace, runtime) || isInside(workspace, archive)) {
    throw new BackupError(
      'DESTINATION_FORBIDDEN',
      'L’archive et le répertoire de travail doivent être hors de l’espace restauré.',
    );
  }

  if (!(await fs.exists(dirname(workspace)))) {
    throw new BackupError('DESTINATION_UNAVAILABLE', 'Répertoire parent de l’espace introuvable.');
  }

  const replacedExisting = await fs.exists(workspace);

  if (replacedExisting) {
    const stats = await fs.lstat(workspace);

    if (!stats.isDirectory() || stats.isSymbolicLink()) {
      throw new BackupError(
        'DESTINATION_FORBIDDEN',
        'L’espace de travail n’est pas un répertoire.',
      );
    }
  }

  await fs.mkdir(staging);
  let entry: JournalEntry = await journal.start({
    id,
    kind: 'restore',
    phase: 'restore:started',
    paths: { workspace, staging, stagingRoot, recovery, archive },
  });

  let activeMoved = false;
  let switched = false;
  let committed = false;

  try {
    // 2. Validation et extraction isolée ---------------------------------------
    let extracted = 0;
    let total = (await fs.stat(archive)).size;

    const validation = await validateArchive(fs, archive, {
      limits,
      extractTo: staging,
      scratch: staging,
      onBytes: (bytes) => {
        extracted += bytes;
        progress.report('extract', extracted / Math.max(1, total * 2));
      },
      step: (step) => {
        const point = {
          manifest: 'restore:manifest',
          sqlite: 'restore:extract-sqlite',
          assets: 'restore:extract-assets',
          hashes: 'restore:verify-hashes',
          logic: 'restore:verify-logic',
        } as const;
        checkpoint(point[step], control);
      },
    });
    total = validation.totalBytes;

    // Le manifeste et les empreintes ne font pas partie de l'espace de travail.
    await fs.rm(join(staging, 'manifest.json'));
    await fs.rm(join(staging, 'checksums.json'));

    // Répertoires vides non archivés.
    for (const kind of ASSET_KINDS) {
      await fs.mkdir(join(staging, 'assets', kind));
    }
    await fs.mkdir(join(staging, 'metadata'));

    entry = await journal.advance(entry, 'restore:verified');
    progress.report('verify', 1);

    // 3. Copie de récupération (phase critique) ---------------------------------
    control.critical = true;
    checkpoint('restore:recovery-copy', control);

    if (replacedExisting) {
      await fs.mkdir(dirname(recovery));
      entry = await journal.advance(entry, 'restore:moving-active');
      await fs.rename(workspace, recovery);
      activeMoved = true;
      entry = await journal.advance(entry, 'restore:active-moved');
    }

    // 4. Bascule -----------------------------------------------------------------
    progress.report('switch');
    checkpoint('restore:before-switch', control);
    entry = await journal.advance(entry, 'restore:switching');
    checkpoint('restore:switch', control);
    await fs.rename(staging, workspace);
    switched = true;
    await fs.fsyncDir(dirname(workspace));
    entry = await journal.advance(entry, 'restore:switched');

    quickCheckWorkspace(workspace);
    entry = await journal.advance(entry, 'restore:committed');
    committed = true;
    checkpoint('restore:after-commit', control);

    // 5. Nettoyage -----------------------------------------------------------------
    checkpoint('restore:cleanup', control);
    let cleanupPending = false;

    try {
      await fs.rm(recovery);
      await fs.rm(stagingRoot);
      await journal.remove(id);
    } catch {
      // La restauration est validée : seul le nettoyage est reporté.
      cleanupPending = true;
    }

    progress.complete();

    return {
      operationId: id,
      manifest: validation.manifest,
      replacedExisting,
      durationMs: performance.now() - started,
      cleanupPending,
    };
  } catch (error) {
    const failure = toBackupError(error, 'IO_ERROR', 'Échec de la restauration.');

    if (committed) {
      throw failure;
    }

    // Retour à l'état précédent (BKP-045).
    try {
      if (switched) {
        await fs.rename(workspace, join(stagingRoot, 'rejected'));
      }

      if (activeMoved) {
        await fs.rename(recovery, workspace);
      }

      await fs.rm(stagingRoot);
      await journal.remove(id);
    } catch {
      // La reprise au prochain démarrage terminera le retour arrière.
      await journal.advance(entry, 'failed', failure.code).catch(() => undefined);
    }

    throw failure;
  }
}
