/**
 * Sauvegarde complète d'un espace de travail (BKP-001 à BKP-032).
 *
 * Étapes et garanties :
 * 1. Préparation : destination autorisée, existante, accessible en écriture,
 *    espace suffisant ; verrou de capture des ressources ; journal.
 * 2. Copie SQLite par l'API de sauvegarde (TECH-007) : état cohérent,
 *    transactions validées du WAL incluses, transactions en cours exclues.
 * 3. Ressources : la liste est lue dans la COPIE de la base, ce qui garantit
 *    la cohérence base / ressources ; chaque fichier est contrôlé.
 * 4. Archive `.partial` écrite en flux, empreintes calculées au passage.
 * 5. Vérification intégrale de l'archive écrite.
 * 6. Publication : empreinte de l'archive, puis renommage atomique.
 *    Aucune archive n'apparaît sous son nom final avant d'être vérifiée.
 * 7. Rotation, uniquement après une sauvegarde publiée.
 * 8. Nettoyage.
 */
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { backup as sqliteBackup, DatabaseSync } from 'node:sqlite';

import {
  BACKUP_EXTENSION,
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  CHECKSUM_SUFFIX,
  CHECKSUMS_ENTRY,
  DATABASE_ENTRY,
  DEFAULT_COMPRESSION_LEVEL,
  DEFAULT_LIMITS,
  MANIFEST_ENTRY,
  PARTIAL_SUFFIX,
  WORKSPACE_SCHEMA_VERSION,
  type ExtractionLimits,
} from './config.ts';
import { validateArchive } from './archive/validator.ts';
import { writeZip, type ZipSource } from './archive/zipWriter.ts';
import { BackupError, toBackupError } from './errors.ts';
import { checkpoint, type RunControl } from './faults.ts';
import type { FileSystem } from './fileSystem.ts';
import { OperationJournal, type JournalEntry } from './journal.ts';
import type { Manifest } from './manifest.ts';
import { sha256File } from './hash.ts';
import { ProgressTracker, type ProgressListener } from './progress.ts';
import { rotateBackups, type RetentionPolicy } from './retention.ts';
import { assertAllowedPath, isInside } from './security/pathPolicy.ts';
import { CAPTURE_LOCK, databaseFile } from './workspace/workspace.ts';

export interface BackupOptions {
  fs: FileSystem;
  workspace: string;
  destination: string;
  runtime: string;
  allowedRoots: readonly string[];
  level?: number;
  limits?: ExtractionLimits;
  retention?: RetentionPolicy;
  appVersion?: string;
  onProgress?: ProgressListener;
  control?: RunControl;
}

export interface BackupResult {
  backupId: string;
  archivePath: string;
  archiveBytes: number;
  sourceBytes: number;
  manifest: Manifest;
  durationMs: number;
  deleted: string[];
  /** Erreur de rotation : la sauvegarde publiée reste valide. */
  rotationError?: string;
  /** Nettoyage reporté : la reprise le terminera, la sauvegarde est valide. */
  cleanupPending: boolean;
}

const PHASES = [
  ['prepare', 2],
  ['sqlite', 8],
  ['assets', 2],
  ['compress', 55],
  ['verify', 30],
  ['publish', 3],
] as const;

function timestamp(date: Date): string {
  return date.toISOString().replace(/[-:]/gu, '').replace('T', '-').slice(0, 15);
}

export function archiveName(date: Date, id: string): string {
  return `roman-studio-${timestamp(date)}-${id.slice(0, 8)}${BACKUP_EXTENSION}`;
}

/** Vérifie qu'une destination de sauvegarde est utilisable (BKP-025 à BKP-030). */
export async function checkDestination(
  fs: FileSystem,
  destination: string,
  allowedRoots: readonly string[],
  requiredBytes: number,
): Promise<void> {
  await assertAllowedPath(fs, destination, allowedRoots, 'Destination');

  let stats;

  try {
    stats = await fs.lstat(destination);
  } catch (error) {
    throw toBackupError(error, 'DESTINATION_UNAVAILABLE', 'Destination indisponible.');
  }

  if (!stats.isDirectory()) {
    throw new BackupError('DESTINATION_UNAVAILABLE', 'La destination n’est pas un répertoire.');
  }

  try {
    await fs.assertWritable(destination);
  } catch (error) {
    throw toBackupError(error, 'PERMISSION', 'Destination non accessible en écriture.');
  }

  let available: number;

  try {
    available = await fs.availableBytes(destination);
  } catch (error) {
    throw toBackupError(error, 'DESTINATION_UNAVAILABLE', 'Espace disponible inconnu.');
  }

  if (available < requiredBytes) {
    throw new BackupError('NO_SPACE', 'Espace insuffisant sur la destination.');
  }
}

/** Copie SQLite cohérente (API de sauvegarde), autonome (mode DELETE). */
async function copyDatabase(fs: FileSystem, source: string, target: string): Promise<void> {
  fs.check('sqlite', source);
  const database = new DatabaseSync(source, { readOnly: true });

  try {
    // Une seule étape (rate négatif) : copie sous une même transaction de lecture,
    // sans redémarrage quand une autre connexion écrit pendant la copie.
    await sqliteBackup(database, target, { rate: -1 });
  } catch (error) {
    throw toBackupError(error, 'IO_ERROR', 'Copie de la base impossible.');
  } finally {
    database.close();
  }

  // La copie hérite du mode WAL : elle est rendue autonome (un seul fichier).
  const copy = new DatabaseSync(target);

  try {
    copy.exec('PRAGMA journal_mode = DELETE');
  } finally {
    copy.close();
  }
}

interface AssetRow {
  path: string;
  size: number;
  sha256: string;
}

function readSnapshot(path: string): {
  assets: AssetRow[];
  statistics: Manifest['statistics'];
  sqliteVersion: string;
} {
  const database = new DatabaseSync(path, { readOnly: true });

  try {
    const count = (table: string): number =>
      Number(database.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get()?.['total']);

    return {
      assets: database
        .prepare('SELECT path, size, sha256 FROM assets ORDER BY path')
        .all()
        .map((row) => ({
          path: String(row['path']),
          size: Number(row['size']),
          sha256: String(row['sha256']),
        })),
      statistics: {
        projects: count('projects'),
        manuscripts: count('manuscripts'),
        revisions: count('revisions'),
        snapshots: count('snapshots'),
        blocks: count('blocks'),
        assets: count('assets'),
      },
      sqliteVersion: String(database.prepare('SELECT sqlite_version() AS v').get()?.['v']),
    };
  } finally {
    database.close();
  }
}

/** Toute erreur est typée (CRIT-103) : aucune erreur système brute ne sort. */
export async function createBackup(options: BackupOptions): Promise<BackupResult> {
  try {
    return await createBackupUnsafe(options);
  } catch (error) {
    throw toBackupError(error, 'IO_ERROR', 'Échec de la sauvegarde.');
  }
}

async function createBackupUnsafe(options: BackupOptions): Promise<BackupResult> {
  const { fs, workspace, destination, runtime } = options;
  const control = options.control;
  const level = options.level ?? DEFAULT_COMPRESSION_LEVEL;
  const limits = options.limits ?? DEFAULT_LIMITS;
  const progress = new ProgressTracker(options.onProgress, PHASES);
  const started = performance.now();
  const backupId = randomUUID();
  const createdAt = new Date();
  const name = archiveName(createdAt, backupId);
  const archivePath = join(destination, name);
  const partialPath = `${archivePath}${PARTIAL_SUFFIX}`;
  const staging = join(runtime, 'staging', backupId);
  const lock = join(workspace, CAPTURE_LOCK);
  const journal = new OperationJournal(fs, runtime);
  let entry: JournalEntry | null = null;
  let published = false;

  // 1. Préparation ------------------------------------------------------------
  progress.report('prepare');
  checkpoint('backup:prepare', control);

  await assertAllowedPath(fs, workspace, options.allowedRoots, 'Espace de travail');
  await assertAllowedPath(fs, runtime, options.allowedRoots, 'Répertoire de travail');

  if (isInside(workspace, destination)) {
    throw new BackupError(
      'DESTINATION_FORBIDDEN',
      'La destination ne peut pas être dans l’espace sauvegardé.',
    );
  }

  if (!(await fs.exists(databaseFile(workspace)))) {
    throw new BackupError('SOURCE_INVALID', 'Espace de travail sans base de données.');
  }

  const databaseBytes = (await fs.stat(databaseFile(workspace))).size;
  const estimated = readSnapshot(databaseFile(workspace)).assets.reduce(
    (sum, asset) => sum + asset.size,
    0,
  );
  // Archive + copie de la base + marge de 20 %.
  await checkDestination(
    fs,
    destination,
    options.allowedRoots,
    Math.ceil((estimated + 2 * databaseBytes) * 1.2),
  );

  try {
    await fs.mkdir(staging);
    entry = await journal.start({
      id: backupId,
      kind: 'backup',
      phase: 'backup:started',
      paths: { partial: partialPath, archive: archivePath, staging, lock },
    });
    await fs.writeFileAtomic(lock, String(process.pid));

    // 2. Copie SQLite ---------------------------------------------------------
    progress.report('sqlite');
    checkpoint('backup:sqlite', control);
    const databaseCopy = join(staging, 'roman-studio.sqlite');
    await copyDatabase(fs, databaseFile(workspace), databaseCopy);
    const snapshot = readSnapshot(databaseCopy);

    // 3. Ressources de la photographie -----------------------------------------
    progress.report('assets');
    checkpoint('backup:assets', control);

    for (const asset of snapshot.assets) {
      const stats = await fs.lstat(join(workspace, asset.path)).catch((error: unknown) => {
        throw new BackupError('SOURCE_INVALID', `Ressource absente : ${asset.path}`, {
          cause: error,
        });
      });

      if (!stats.isFile() || stats.size !== asset.size) {
        throw new BackupError('SOURCE_INVALID', `Ressource incohérente : ${asset.path}`);
      }
    }

    const metadataFiles = (await fs.exists(join(workspace, 'metadata')))
      ? (await fs.readdir(join(workspace, 'metadata')))
          .filter((file) => file.endsWith('.json'))
          .sort()
      : [];

    // 4. Empreintes et archive --------------------------------------------------
    checkpoint('backup:hash', control);
    const databaseSize = (await fs.stat(databaseCopy)).size;
    const sourceBytes = databaseSize + snapshot.assets.reduce((sum, asset) => sum + asset.size, 0);
    let written = 0;

    const sources: ZipSource[] = [
      {
        name: DATABASE_ENTRY,
        open: () => fs.createReadStream(databaseCopy),
        expectedSize: databaseSize,
      },
      ...snapshot.assets.map((asset) => ({
        name: asset.path,
        open: () => fs.createReadStream(join(workspace, asset.path)),
        expectedSize: asset.size,
      })),
      ...metadataFiles.map((file) => ({
        name: `metadata/${file}`,
        open: () => fs.createReadStream(join(workspace, 'metadata', file)),
      })),
    ];

    const expectedHashes = new Map(snapshot.assets.map((asset) => [asset.path, asset.sha256]));
    let manifest: Manifest | null = null;
    let compressing = false;

    const { entries, archiveBytes } = await writeZip(
      fs,
      partialPath,
      sources,
      (files) => {
        // Une ressource modifiée sur disque est détectée (CRIT-111).
        for (const file of files) {
          const expected = expectedHashes.get(file.name);

          if (expected !== undefined && expected !== file.sha256) {
            throw new BackupError('SOURCE_INVALID', `Ressource modifiée : ${file.name}`);
          }
        }

        manifest = {
          format: BACKUP_FORMAT,
          formatVersion: BACKUP_FORMAT_VERSION,
          backupId,
          createdAt: createdAt.toISOString(),
          type: 'full',
          scope: 'workspace',
          application: { name: 'Roman Studio', version: options.appVersion ?? '0.1.0' },
          database: {
            path: DATABASE_ENTRY,
            engine: 'sqlite',
            engineVersion: snapshot.sqliteVersion,
            schemaVersion: WORKSPACE_SCHEMA_VERSION,
          },
          compression: { method: 'deflate', level },
          integrity: { algorithm: 'sha256', checksumsFile: CHECKSUMS_ENTRY },
          files: files.map((file) => ({
            path: file.name,
            size: file.size,
            role:
              file.name === DATABASE_ENTRY
                ? 'database'
                : file.name.startsWith('assets/')
                  ? 'asset'
                  : 'metadata',
          })),
          statistics: snapshot.statistics,
        } satisfies Manifest;

        const manifestBytes = Buffer.from(JSON.stringify(manifest, null, 2));
        const checksums = {
          algorithm: 'sha256',
          files: [
            ...files.map((file) => ({ path: file.name, size: file.size, sha256: file.sha256 })),
            {
              path: MANIFEST_ENTRY,
              size: manifestBytes.length,
              sha256: createHash('sha256').update(manifestBytes).digest('hex'),
            },
          ],
        };

        return [
          { name: MANIFEST_ENTRY, data: manifestBytes },
          { name: CHECKSUMS_ENTRY, data: Buffer.from(JSON.stringify(checksums, null, 2)) },
        ];
      },
      {
        level,
        signal: control?.signal,
        beforeEntry: (entryName) => {
          if (!compressing && entryName !== DATABASE_ENTRY) {
            compressing = true;
            checkpoint('backup:compress', control);
          }
        },
        onBytes: (bytes) => {
          written += bytes;
          progress.report('compress', written / Math.max(1, sourceBytes));
        },
      },
    );

    void entries;
    checkpoint('backup:write', control);
    entry = await journal.advance(entry, 'backup:written');

    // 5. Vérification ----------------------------------------------------------
    progress.report('verify');
    checkpoint('backup:verify', control);
    const scratch = join(staging, 'verify');
    await fs.mkdir(scratch);
    let verified = 0;
    await validateArchive(fs, partialPath, {
      limits,
      scratch,
      onBytes: (bytes) => {
        verified += bytes;
        progress.report('verify', verified / Math.max(1, sourceBytes));
      },
    });
    entry = await journal.advance(entry, 'backup:verified');

    // 6. Publication -----------------------------------------------------------
    progress.report('publish');
    if ((await fs.exists(archivePath)) || (await fs.exists(`${archivePath}${CHECKSUM_SUFFIX}`))) {
      throw new BackupError('DESTINATION_FORBIDDEN', 'Une archive porte déjà ce nom.');
    }

    const archiveHash = await sha256File(fs, partialPath);
    await fs.writeFileAtomic(`${archivePath}${CHECKSUM_SUFFIX}`, `${archiveHash}  ${name}\n`);
    checkpoint('backup:publish', { ...control, critical: true });

    await fs.rename(partialPath, archivePath);
    await fs.fsyncDir(destination);
    published = true;
    entry = await journal.advance(entry, 'backup:published');

    // 7. Rotation (seulement après publication) --------------------------------
    let deleted: string[] = [];
    let rotationError: string | undefined;

    if (options.retention) {
      checkpoint('backup:rotate', { ...control, critical: true });

      try {
        deleted = (await rotateBackups(fs, destination, options.retention, { protect: [name] }))
          .deleted;
      } catch (error) {
        // La sauvegarde publiée est valide : l'échec de rotation est signalé.
        rotationError = toBackupError(error, 'IO_ERROR', 'Rotation interrompue.').code;
      }
    }

    // 8. Nettoyage ---------------------------------------------------------------
    checkpoint('backup:cleanup', { ...control, critical: true });
    let cleanupPending = false;

    try {
      await fs.rm(staging);
      await fs.rm(lock);
      await journal.remove(backupId);
    } catch {
      cleanupPending = true;
    }

    progress.complete();

    if (!manifest) {
      throw new BackupError('IO_ERROR', 'Manifeste non produit.');
    }

    return {
      backupId,
      archivePath,
      archiveBytes,
      sourceBytes,
      manifest,
      durationMs: performance.now() - started,
      deleted,
      ...(rotationError === undefined ? {} : { rotationError }),
      cleanupPending,
    };
  } catch (error) {
    const failure = toBackupError(error, 'IO_ERROR', 'Échec de la sauvegarde.');

    // Nettoyage au mieux : l'archive publiée est conservée. Si le nettoyage
    // échoue, le journal est conservé et la reprise le terminera.
    let cleaned = true;
    const attempt = async (operation: () => Promise<void>): Promise<void> => {
      try {
        await operation();
      } catch {
        cleaned = false;
      }
    };

    if (!published) {
      await attempt(() => fs.rm(partialPath));
      await attempt(() => fs.rm(`${archivePath}${CHECKSUM_SUFFIX}`));
    }

    await attempt(() => fs.rm(staging));
    await attempt(() => fs.rm(lock));

    if (entry) {
      await attempt(() =>
        cleaned
          ? journal.remove(backupId)
          : journal.advance(entry as JournalEntry, 'failed', failure.code).then(() => undefined),
      );
    }

    throw failure;
  }
}
