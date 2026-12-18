/**
 * Sauvegarde complète de l'espace de travail (L08.03, reprise du POC-05 ;
 * REQ-FUN-073.01).
 *
 * Étapes et garanties :
 * 1. Préparation : destination utilisable, hors des dossiers sauvegardés ;
 *    opération inscrite au journal avant toute écriture.
 * 2. Copie cohérente de la base (API de sauvegarde de SQLite), pendant
 *    que l'auteur continue d'écrire.
 * 3. Images et documents : la liste est lue dans la COPIE de la base ;
 *    chaque fichier est contrôlé (présent, de la bonne taille).
 * 4. Archive écrite sous un nom provisoire (.partial), empreintes
 *    calculées au passage : un fichier qui ne correspond plus à son
 *    empreinte arrête la sauvegarde.
 * 5. Relecture intégrale de l'archive écrite (empreintes, contrôle de la
 *    base copiée, correspondance base ↔ fichiers).
 * 6. Publication : empreinte de l'archive (.sha256), puis renommage d'un
 *    coup. Aucune archive n'apparaît sous son nom définitif avant d'être
 *    vérifiée.
 * 7. Rotation, seulement après publication.
 * 8. Nettoyage.
 *
 * Un échec, une annulation ou une coupure ne publient jamais d'archive
 * abîmée et ne touchent jamais aux sauvegardes précédentes.
 */
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';

import type { Migration } from '@roman-studio/database';

import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  CHECKSUM_SUFFIX,
  CHECKSUMS_ENTRY,
  DATABASE_ENTRY,
  DEFAULT_COMPRESSION_LEVEL,
  DEFAULT_LIMITS,
  MANIFEST_ENTRY,
  PARTIAL_SUFFIX,
  type ExtractionLimits,
} from './config.ts';
import { BackupError, toBackupError } from './errors.ts';
import { checkpoint, type RunControl } from './faults.ts';
import { NodeFileSystem, type FileSystem } from './fileSystem.ts';
import { sha256File } from './hash.ts';
import { OperationJournal, type JournalEntry } from './journal.ts';
import { roleOf, type BackupTrigger, type Manifest } from './manifest.ts';
import { assetEntry, isInside, sourceEntry } from './pathPolicy.ts';
import { archiveName, DEFAULT_RETENTION, rotateBackups, type RetentionPolicy } from './rotation.ts';
import { validateArchive } from './validator.ts';
import {
  assetCandidates,
  copyDatabase,
  readCapture,
  sourceFile,
  type WorkspaceLayout,
} from './workspace.ts';
import { writeZip, type ZipSource } from './zipWriter.ts';

export interface BackupOptions {
  readonly workspace: WorkspaceLayout;
  /** Dossier des sauvegardes. */
  readonly destination: string;
  /** Créer le dossier des sauvegardes s'il n'existe pas (dossier local par défaut). */
  readonly createDestination?: boolean;
  /** Dossier de travail de l'application (journal des opérations, copies temporaires). */
  readonly runtime: string;
  readonly migrations: readonly Migration[];
  readonly trigger: BackupTrigger;
  readonly appVersion: string;
  readonly fs?: FileSystem;
  readonly level?: number;
  readonly limits?: ExtractionLimits;
  /** Règle de rotation ; null : aucune rotation. */
  readonly retention?: RetentionPolicy | null;
  readonly now?: () => Date;
  readonly control?: RunControl;
  /** Appelé juste avant la copie de la base : les écritures précédentes y seront. */
  readonly beforeCapture?: () => void;
  /** Appelé juste après la copie de la base : les écritures suivantes n'y sont pas. */
  readonly onCaptured?: () => void | Promise<void>;
}

export interface BackupResult {
  readonly name: string;
  readonly archivePath: string;
  readonly archiveBytes: number;
  readonly sourceBytes: number;
  readonly files: number;
  readonly manifest: Manifest;
  readonly durationMs: number;
  readonly deleted: readonly string[];
  /** Rotation en échec : la sauvegarde publiée reste valide. */
  readonly rotationError?: string;
  /** Nettoyage reporté : la reprise le terminera ; la sauvegarde est valide. */
  readonly cleanupPending: boolean;
}

/** Vérifie qu'un dossier de sauvegarde est utilisable. */
export async function checkDestination(
  fs: FileSystem,
  destination: string,
  requiredBytes: number,
): Promise<void> {
  let stats;

  try {
    stats = await fs.lstat(destination);
  } catch (error) {
    throw toBackupError(error, 'DESTINATION_UNAVAILABLE', 'Dossier de sauvegarde introuvable.');
  }

  if (!stats.isDirectory()) {
    throw new BackupError(
      'DESTINATION_UNAVAILABLE',
      'Le dossier de sauvegarde n’est pas un dossier.',
    );
  }

  try {
    await fs.assertWritable(destination);
  } catch (error) {
    throw toBackupError(error, 'PERMISSION', 'Dossier de sauvegarde en lecture seule.');
  }

  let available: number;

  try {
    available = await fs.availableBytes(destination);
  } catch (error) {
    throw toBackupError(error, 'DESTINATION_UNAVAILABLE', 'Espace disponible inconnu.');
  }

  if (available < requiredBytes) {
    throw new BackupError('NO_SPACE', 'Espace insuffisant pour la sauvegarde.');
  }
}

/** Toute erreur est typée : aucune erreur système brute ne sort. */
export async function createBackup(options: BackupOptions): Promise<BackupResult> {
  try {
    return await createBackupUnsafe(options);
  } catch (error) {
    throw toBackupError(error, 'IO_ERROR', 'Échec de la sauvegarde.');
  }
}

interface Located {
  readonly entry: string;
  readonly path: string;
  readonly sha256: string;
  readonly size: number;
}

/** Fichier présent et de la taille attendue, sinon erreur. */
async function locate(
  fs: FileSystem,
  candidates: readonly string[],
  size: number,
): Promise<string> {
  for (const path of candidates) {
    const stats = await fs.lstat(path).catch(() => undefined);

    if (stats?.isFile() === true && stats.size === size) {
      return path;
    }
  }

  throw new BackupError('SOURCE_INVALID', 'Fichier cité par la base absent ou différent.');
}

async function createBackupUnsafe(options: BackupOptions): Promise<BackupResult> {
  const fs = options.fs ?? new NodeFileSystem();
  const { workspace, destination, runtime, control } = options;
  const level = options.level ?? DEFAULT_COMPRESSION_LEVEL;
  const limits = options.limits ?? DEFAULT_LIMITS;
  const started = performance.now();
  const backupId = randomUUID();
  const createdAt = (options.now ?? (() => new Date()))();
  const name = archiveName(createdAt, backupId);
  const archivePath = join(destination, name);
  const partialPath = `${archivePath}${PARTIAL_SUFFIX}`;
  const checksumPath = `${archivePath}${CHECKSUM_SUFFIX}`;
  const staging = join(runtime, 'staging', backupId);
  const journal = new OperationJournal(fs, runtime);
  let entry: JournalEntry | null = null;
  let published = false;

  // 1. Préparation ------------------------------------------------------------
  checkpoint('backup:prepare', control);

  if (isInside(workspace.assets, destination) || isInside(workspace.sources, destination)) {
    throw new BackupError(
      'DESTINATION_FORBIDDEN',
      'Le dossier de sauvegarde ne peut pas être dans un dossier sauvegardé.',
    );
  }

  if (!(await fs.exists(workspace.database))) {
    throw new BackupError('SOURCE_INVALID', 'Espace de travail sans base de données.');
  }

  if (options.createDestination === true) {
    await fs.mkdir(destination);
  }

  // Dossier utilisable (taille exacte contrôlée après la copie de la base).
  await checkDestination(fs, destination, 0);

  try {
    await fs.mkdir(staging);
    entry = await journal.start({
      id: backupId,
      kind: 'backup',
      phase: 'backup:started',
      paths: { partial: partialPath, archive: archivePath, staging },
    });

    // 2. Copie de la base -------------------------------------------------------
    checkpoint('backup:sqlite', control);
    const databaseCopy = join(staging, 'roman-studio.db');
    options.beforeCapture?.();
    await copyDatabase(fs, workspace.database, databaseCopy);
    await options.onCaptured?.();
    const capture = readCapture(databaseCopy);

    // 3. Images et documents de la photographie ---------------------------------
    checkpoint('backup:files', control);
    const located: Located[] = [];

    for (const asset of capture.assets) {
      located.push({
        entry: assetEntry(asset.sha256),
        path: await locate(fs, assetCandidates(workspace, asset.sha256), asset.size),
        ...asset,
      });
    }

    for (const source of capture.sources) {
      located.push({
        entry: sourceEntry(source.sha256),
        path: await locate(fs, [sourceFile(workspace, source.sha256)], source.size),
        ...source,
      });
    }

    const databaseSize = (await fs.stat(databaseCopy)).size;
    const sourceBytes = databaseSize + located.reduce((sum, file) => sum + file.size, 0);
    // Archive au plus de la taille des fichiers, plus une marge de 10 %.
    await checkDestination(fs, destination, Math.ceil(sourceBytes * 1.1) + 1024 * 1024);

    // 4. Archive provisoire -----------------------------------------------------
    const sources: ZipSource[] = [
      {
        name: DATABASE_ENTRY,
        open: () => fs.createReadStream(databaseCopy),
        expectedSize: databaseSize,
      },
      ...located.map((file) => ({
        name: file.entry,
        open: () => fs.createReadStream(file.path),
        expectedSize: file.size,
      })),
    ];
    const expected = new Map(located.map((file) => [file.entry, file.sha256]));
    let manifest: Manifest | null = null;

    const { archiveBytes } = await writeZip(
      fs,
      partialPath,
      sources,
      (files) => {
        // Le contenu lu doit être celui que la base cite.
        for (const file of files) {
          const sha256 = expected.get(file.name);

          if (sha256 !== undefined && sha256 !== file.sha256) {
            throw new BackupError('SOURCE_INVALID', 'Fichier différent de son empreinte.');
          }
        }

        checkpoint('backup:compress', control);

        manifest = {
          format: BACKUP_FORMAT,
          formatVersion: BACKUP_FORMAT_VERSION,
          backupId,
          createdAt: createdAt.toISOString(),
          trigger: options.trigger,
          application: { name: 'Roman Studio', version: options.appVersion },
          database: {
            path: DATABASE_ENTRY,
            engine: 'sqlite',
            engineVersion: capture.sqliteVersion,
            schemaVersion: capture.schemaVersion,
          },
          compression: { method: 'deflate', level },
          integrity: { algorithm: 'sha256', checksumsFile: CHECKSUMS_ENTRY },
          files: files.map((file) => {
            const role = roleOf(file.name);

            if (role === undefined) {
              throw new BackupError('IO_ERROR', 'Fichier inattendu dans l’archive.');
            }

            return { path: file.name, size: file.size, role };
          }),
          statistics: capture.statistics,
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
      { level, signal: control?.signal },
    );

    entry = await journal.advance(entry, 'backup:written');
    checkpoint('backup:written', control);

    // 5. Relecture intégrale ------------------------------------------------------
    checkpoint('backup:verify', control);
    const scratch = join(staging, 'verification');
    await fs.mkdir(scratch);
    await validateArchive(fs, partialPath, { migrations: options.migrations, scratch, limits });
    entry = await journal.advance(entry, 'backup:verified');

    // 6. Publication -------------------------------------------------------------
    if ((await fs.exists(archivePath)) || (await fs.exists(checksumPath))) {
      throw new BackupError('DESTINATION_FORBIDDEN', 'Une archive porte déjà ce nom.');
    }

    const archiveHash = await sha256File(fs, partialPath);
    await fs.writeFileAtomic(checksumPath, `${archiveHash}  ${name}\n`);
    checkpoint('backup:publish', { ...control, critical: true });

    await fs.rename(partialPath, archivePath);
    await fs.fsyncDir(destination);
    published = true;
    entry = await journal.advance(entry, 'backup:published');

    // 7. Rotation (seulement après publication) -----------------------------------
    let deleted: string[] = [];
    let rotationError: string | undefined;
    const retention = options.retention === undefined ? DEFAULT_RETENTION : options.retention;

    if (retention !== null) {
      checkpoint('backup:rotate', { ...control, critical: true });

      try {
        deleted = (await rotateBackups(fs, destination, retention, { protect: [name] })).deleted;
      } catch (error) {
        // La sauvegarde publiée est valide : l'échec de rotation est signalé.
        rotationError = toBackupError(error, 'IO_ERROR', 'Rotation interrompue.').code;
      }
    }

    // 8. Nettoyage -----------------------------------------------------------------
    checkpoint('backup:cleanup', { ...control, critical: true });
    let cleanupPending = false;

    try {
      await fs.rm(staging);
      await journal.remove(backupId);
    } catch {
      cleanupPending = true;
    }

    if (manifest === null) {
      throw new BackupError('IO_ERROR', 'Manifeste non produit.');
    }

    return {
      name,
      archivePath,
      archiveBytes,
      sourceBytes,
      files: sources.length,
      manifest,
      durationMs: performance.now() - started,
      deleted,
      ...(rotationError === undefined ? {} : { rotationError }),
      cleanupPending,
    };
  } catch (error) {
    const failure = toBackupError(error, 'IO_ERROR', 'Échec de la sauvegarde.');

    // Nettoyage au mieux : une archive publiée est gardée. Si le nettoyage
    // échoue, le journal est gardé et la reprise le terminera.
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
      await attempt(() => fs.rm(checksumPath));
    }

    await attempt(() => fs.rm(staging));

    if (entry !== null) {
      const last = entry;
      await attempt(() =>
        cleaned
          ? journal.remove(backupId)
          : journal.advance(last, 'failed', failure.code).then(() => undefined),
      );
    }

    throw failure;
  }
}
