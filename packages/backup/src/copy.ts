/**
 * Copie d'une sauvegarde vers le second dossier (L08.04 ; REQ-FUN-073.03) :
 * clé USB, NAS ou dossier synchronisé.
 *
 * Même prudence que la sauvegarde : la copie est écrite sous un nom
 * provisoire, relue et comparée à l'empreinte de l'archive d'origine, puis
 * publiée d'un coup avec son empreinte ; la rotation suit. Un second dossier
 * absent ou défaillant n'affecte jamais la sauvegarde locale.
 */
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';

import { CHECKSUM_SUFFIX, PARTIAL_SUFFIX } from './config.ts';
import { BackupError, toBackupError } from './errors.ts';
import { checkpoint, type RunControl } from './faults.ts';
import { NodeFileSystem, type FileSystem } from './fileSystem.ts';
import { sha256File } from './hash.ts';
import { isInside } from './pathPolicy.ts';
import { DEFAULT_RETENTION, rotateBackups, type RetentionPolicy } from './rotation.ts';
import type { WorkspaceLayout } from './workspace.ts';

export interface SecondaryCopyResult {
  readonly name: string;
  readonly deleted: readonly string[];
  readonly rotationError?: string;
}

/**
 * Second dossier acceptable : dossier existant, accessible en écriture, ni le
 * dossier local ni l'un de ses sous-dossiers, hors des dossiers sauvegardés.
 */
export async function checkSecondaryFolder(
  folder: string,
  options: {
    readonly destination: string;
    readonly workspace: WorkspaceLayout;
    readonly fs?: FileSystem;
  },
): Promise<void> {
  const fs = options.fs ?? new NodeFileSystem();

  if (isInside(options.destination, folder)) {
    throw new BackupError(
      'DESTINATION_FORBIDDEN',
      'Le second dossier doit être différent du dossier local.',
    );
  }

  if (isInside(options.workspace.assets, folder) || isInside(options.workspace.sources, folder)) {
    throw new BackupError(
      'DESTINATION_FORBIDDEN',
      'Le second dossier ne peut pas être dans un dossier sauvegardé.',
    );
  }

  const stats = await fs.lstat(folder).catch(() => undefined);

  if (stats?.isDirectory() !== true) {
    throw new BackupError('DESTINATION_UNAVAILABLE', 'Second dossier introuvable.');
  }

  try {
    await fs.assertWritable(folder);
  } catch (error) {
    throw toBackupError(error, 'PERMISSION', 'Second dossier en lecture seule.');
  }
}

/** Copie l'archive publiée `archivePath` dans `folder`, vérifiée, puis rotation. */
export async function copyToSecondary(options: {
  readonly archivePath: string;
  readonly name: string;
  readonly folder: string;
  readonly destination: string;
  readonly workspace: WorkspaceLayout;
  readonly fs?: FileSystem;
  readonly retention?: RetentionPolicy | null;
  readonly control?: RunControl;
}): Promise<SecondaryCopyResult> {
  const fs = options.fs ?? new NodeFileSystem();
  const { folder, name, control } = options;
  const target = join(folder, name);
  const partial = `${target}${PARTIAL_SUFFIX}`;
  const checksum = `${target}${CHECKSUM_SUFFIX}`;
  let published = false;

  try {
    await checkSecondaryFolder(folder, { ...options, fs });
    const size = (await fs.stat(options.archivePath)).size;

    if ((await fs.availableBytes(folder)) < size + 1024 * 1024) {
      throw new BackupError('NO_SPACE', 'Espace insuffisant dans le second dossier.');
    }

    // Empreinte attendue : celle de l'archive locale, relue à l'instant.
    const expected = await sha256File(fs, options.archivePath);

    if ((await fs.exists(target)) || (await fs.exists(checksum))) {
      throw new BackupError('DESTINATION_FORBIDDEN', 'Une archive porte déjà ce nom.');
    }

    checkpoint('copy:write', control);
    const written = createHash('sha256');
    await pipeline(
      fs.createReadStream(options.archivePath),
      new Transform({
        transform(chunk: Buffer, _encoding, callback) {
          written.update(chunk);
          callback(null, chunk);
        },
      }),
      fs.createWriteStream(partial),
    );
    await fs.fsyncFile(partial);

    // Relecture de la copie : ce qui est sur le disque, pas ce qui a été envoyé.
    checkpoint('copy:verify', control);

    if (written.digest('hex') !== expected || (await sha256File(fs, partial)) !== expected) {
      throw new BackupError('INTEGRITY', 'Copie différente de la sauvegarde d’origine.');
    }

    await fs.writeFileAtomic(checksum, `${expected}  ${name}\n`);
    checkpoint('copy:publish', { ...control, critical: true });
    await fs.rename(partial, target);
    await fs.fsyncDir(folder);
    published = true;

    let deleted: string[] = [];
    let rotationError: string | undefined;
    const retention = options.retention === undefined ? DEFAULT_RETENTION : options.retention;

    if (retention !== null) {
      try {
        deleted = (await rotateBackups(fs, folder, retention, { protect: [name] })).deleted;
      } catch (error) {
        rotationError = toBackupError(error, 'IO_ERROR', 'Rotation interrompue.').code;
      }
    }

    return { name, deleted, ...(rotationError === undefined ? {} : { rotationError }) };
  } catch (error) {
    if (!published) {
      await fs.rm(partial).catch(() => undefined);
      await fs.rm(checksum).catch(() => undefined);
    }

    throw toBackupError(
      error,
      'DESTINATION_UNAVAILABLE',
      'Copie vers le second dossier impossible.',
    );
  }
}
