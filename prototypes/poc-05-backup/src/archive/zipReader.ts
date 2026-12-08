/**
 * Lecture contrôlée d'une archive ZIP (TECH-004, TECH-018).
 *
 * L'inventaire complet est validé AVANT toute extraction : noms, liens
 * symboliques, chiffrement, méthode de compression, nombre d'entrées,
 * tailles déclarées, taux de compression, doublons et collisions.
 * Pendant l'extraction, les octets réellement décompressés sont comptés :
 * une entrée qui dépasse sa taille déclarée est interrompue.
 */
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { Transform, type Readable } from 'node:stream';
import { crc32 } from 'node:zlib';
import { pipeline } from 'node:stream/promises';

import yauzl from 'yauzl';

import type { ExtractionLimits } from '../config.ts';
import { BackupError, toBackupError } from '../errors.ts';
import type { FileSystem } from '../fileSystem.ts';
import { collisionViolation, entryNameViolation } from '../security/pathPolicy.ts';

const S_IFMT = 0o170000;
const S_IFLNK = 0o120000;

export interface ArchiveEntry {
  name: string;
  size: number;
  compressedSize: number;
  entry: yauzl.Entry;
}

/** Empreinte, taille et CRC-32 recalculés (indépendamment de la bibliothèque ZIP). */
export interface EntryDigest {
  sha256: string;
  size: number;
  crc32: number;
}

export interface OpenArchive {
  entries: Map<string, ArchiveEntry>;
  zip: yauzl.ZipFile;
  close: () => void;
}

function unsafe(message: string): BackupError {
  return new BackupError('UNSAFE_ARCHIVE', `Archive dangereuse : ${message}.`);
}

/** Ouvre l'archive et valide son inventaire. */
export async function openArchive(
  fs: FileSystem,
  path: string,
  limits: ExtractionLimits,
): Promise<OpenArchive> {
  fs.check('read', path);

  let zip: yauzl.ZipFile;

  try {
    zip = await yauzl.openPromise(path, {
      lazyEntries: true,
      autoClose: false,
      decodeStrings: true,
      validateEntrySizes: true,
      strictFileNames: true,
    });
  } catch (error) {
    throw toBackupError(error, 'INVALID_ARCHIVE', 'Archive illisible ou tronquée.');
  }

  const close = (): void => {
    if (zip.isOpen) {
      zip.close();
    }
  };

  try {
    if (zip.entryCount > limits.maxEntries) {
      throw unsafe('nombre excessif de fichiers');
    }

    const entries = new Map<string, ArchiveEntry>();
    const names: string[] = [];
    let total = 0;

    try {
      for await (const entry of zip.eachEntry()) {
        const name = entry.fileName;
        const violation = entryNameViolation(name, limits);

        if (violation) {
          throw unsafe(`${violation} (${name.slice(0, 80)})`);
        }

        if (name.endsWith('/')) {
          throw unsafe(`répertoire inattendu (${name})`);
        }

        if (((entry.externalFileAttributes >>> 16) & S_IFMT) === S_IFLNK) {
          throw unsafe(`lien symbolique (${name})`);
        }

        if (entry.isEncrypted()) {
          throw unsafe('archive chiffrée non prise en charge');
        }

        if (entry.compressionMethod !== 0 && entry.compressionMethod !== 8) {
          throw unsafe('méthode de compression non prise en charge');
        }

        if (entry.uncompressedSize > limits.maxEntryBytes) {
          throw unsafe(`taille individuelle excessive (${name})`);
        }

        total += entry.uncompressedSize;

        if (total > limits.maxTotalBytes) {
          throw unsafe('taille totale décompressée excessive');
        }

        if (
          entry.uncompressedSize >= limits.ratioCheckMinBytes &&
          entry.uncompressedSize / Math.max(1, entry.compressedSize) > limits.maxCompressionRatio
        ) {
          throw unsafe(`taux de compression anormal (${name})`);
        }

        names.push(name);
        entries.set(name, {
          name,
          size: entry.uncompressedSize,
          compressedSize: entry.compressedSize,
          entry,
        });
      }
    } catch (error) {
      if (error instanceof BackupError) {
        throw error;
      }

      const message = error instanceof Error ? error.message : '';
      throw new BackupError(
        /invalid relative path|absolute path|invalid characters/iu.test(message)
          ? 'UNSAFE_ARCHIVE'
          : 'INVALID_ARCHIVE',
        'Répertoire central de l’archive invalide.',
        { cause: error },
      );
    }

    const collision = collisionViolation(names);

    if (collision) {
      throw unsafe(collision);
    }

    return { entries, zip, close };
  } catch (error) {
    close();
    throw error;
  }
}

/** Flux décompressé d'une entrée, limité à sa taille déclarée. */
export async function openEntry(archive: OpenArchive, entry: ArchiveEntry): Promise<Readable> {
  let stream: Readable;

  try {
    stream = await archive.zip.openReadStreamPromise(entry.entry);
  } catch (error) {
    throw toBackupError(error, 'INVALID_ARCHIVE', `Entrée illisible : ${entry.name}`);
  }

  let received = 0;
  const guard = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      received += chunk.length;

      if (received > entry.size) {
        callback(unsafe(`taille réelle supérieure à la taille déclarée (${entry.name})`));
        return;
      }

      callback(null, chunk);
    },
  });

  stream.on('error', (error) => guard.destroy(error));
  return stream.pipe(guard);
}

/** Lit une petite entrée (manifeste, empreintes) en mémoire. */
export async function readEntry(
  archive: OpenArchive,
  name: string,
  maxBytes: number,
): Promise<Buffer> {
  const entry = archive.entries.get(name);

  if (!entry) {
    throw new BackupError('INVALID_ARCHIVE', `Entrée absente : ${name}`);
  }

  if (entry.size > maxBytes) {
    throw unsafe(`${name} trop volumineux`);
  }

  const chunks: Buffer[] = [];

  try {
    for await (const chunk of await openEntry(archive, entry)) {
      chunks.push(chunk as Buffer);
    }
  } catch (error) {
    throw toBackupError(error, 'INVALID_ARCHIVE', `Entrée corrompue : ${name}`);
  }

  return Buffer.concat(chunks);
}

/** Extrait une entrée dans `directory` et retourne son empreinte et sa taille. */
export async function extractEntry(
  fs: FileSystem,
  archive: OpenArchive,
  entry: ArchiveEntry,
  directory: string,
  onBytes?: (bytes: number) => void,
): Promise<EntryDigest> {
  const target = join(directory, ...entry.name.split('/'));
  await fs.mkdir(dirname(target));

  const hash = createHash('sha256');
  let size = 0;
  let crc = 0;

  const meter = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      hash.update(chunk);
      crc = crc32(chunk, crc);
      size += chunk.length;
      onBytes?.(chunk.length);
      callback(null, chunk);
    },
  });

  try {
    await pipeline(await openEntry(archive, entry), meter, fs.createWriteStream(target));
  } catch (error) {
    throw toBackupError(error, 'INVALID_ARCHIVE', `Extraction impossible : ${entry.name}`);
  }

  return { sha256: hash.digest('hex'), size, crc32: crc >>> 0 };
}

/** Empreinte d'une entrée sans l'écrire sur disque. */
export async function hashEntry(
  archive: OpenArchive,
  entry: ArchiveEntry,
  onBytes?: (bytes: number) => void,
): Promise<EntryDigest> {
  const hash = createHash('sha256');
  let size = 0;
  let crc = 0;

  try {
    for await (const chunk of await openEntry(archive, entry)) {
      const buffer = chunk as Buffer;
      hash.update(buffer);
      crc = crc32(buffer, crc);
      size += buffer.length;
      onBytes?.(buffer.length);
    }
  } catch (error) {
    throw toBackupError(error, 'INVALID_ARCHIVE', `Entrée corrompue : ${entry.name}`);
  }

  return { sha256: hash.digest('hex'), size, crc32: crc >>> 0 };
}
