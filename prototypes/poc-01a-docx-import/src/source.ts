/**
 * Document source : contrôles, empreinte, copie indépendante.
 * Le fichier original n'est jamais ouvert en écriture (CRIT-006, CRIT-012).
 */
import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { access } from 'node:fs/promises';
import { basename, extname } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import type { ImportLimits } from './config.ts';
import { ImportError, toImportError } from './errors.ts';

export const ACCEPTED_EXTENSIONS = new Set(['.docx', '.docm', '.dotx', '.dotm']);

export interface SourceInfo {
  path: string;
  name: string;
  extension: string;
  size: number;
  mtimeMs: number;
}

export async function inspectSource(
  fs: FileSystem,
  path: string,
  limits: ImportLimits,
): Promise<SourceInfo> {
  let stats;
  try {
    stats = await fs.stat(path);
  } catch (error) {
    throw toImportError(error, 'NOT_FOUND', 'Document source introuvable.');
  }
  if (!stats.isFile()) {
    throw new ImportError('NOT_A_FILE', 'Le chemin sélectionné n’est pas un fichier.');
  }

  try {
    fs.check('access', path);
    await access(path, constants.R_OK);
  } catch (error) {
    throw toImportError(error, 'PERMISSION', 'Lecture du document source refusée.');
  }

  const extension = extname(path).toLowerCase();
  if (!ACCEPTED_EXTENSIONS.has(extension)) {
    throw new ImportError('UNSUPPORTED_FORMAT', 'Extension non prise en charge (DOCX attendu).');
  }
  if (stats.size === 0) {
    throw new ImportError('INVALID_ARCHIVE', 'Archive invalide : fichier vide.');
  }
  if (stats.size > limits.maxDocxBytes) {
    throw new ImportError('LIMIT_EXCEEDED', 'Document trop volumineux.');
  }

  // Format réel par signature (IMP-004).
  const header = await readHeader(fs, path);
  if (header.subarray(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]))) {
    throw new ImportError(
      'ENCRYPTED',
      'Document protégé par mot de passe (conteneur chiffré) : non pris en charge.',
    );
  }
  if (!(
    header[0] === 0x50 &&
    header[1] === 0x4b &&
    (header[2] === 0x03 || header[2] === 0x05) &&
    (header[3] === 0x04 || header[3] === 0x06)
  )) {
    throw new ImportError('UNSUPPORTED_FORMAT', 'Le fichier n’est pas une archive DOCX.');
  }

  return { path, name: basename(path), extension, size: stats.size, mtimeMs: stats.mtimeMs };
}

async function readHeader(fs: FileSystem, path: string): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let length = 0;
  try {
    for await (const chunk of fs.createReadStream(path)) {
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk as Uint8Array);
      chunks.push(buffer);
      length += buffer.length;
      if (length >= 8) break;
    }
  } catch (error) {
    throw toImportError(error, 'IO_ERROR', 'Lecture du document source impossible.');
  }
  return Buffer.concat(chunks).subarray(0, 8);
}

export async function sha256Of(fs: FileSystem, path: string): Promise<string> {
  const hash = createHash('sha256');
  try {
    for await (const chunk of fs.createReadStream(path)) hash.update(chunk as Uint8Array);
  } catch (error) {
    throw toImportError(error, 'IO_ERROR', 'Lecture impossible.');
  }
  return hash.digest('hex');
}

/** Copie indépendante (lecture seule de la source) et empreinte en une passe. */
export async function copySource(
  fs: FileSystem,
  source: string,
  target: string,
  signal?: AbortSignal,
): Promise<string> {
  const hash = createHash('sha256');
  const tap = new Transform({
    transform(chunk: Buffer, _encoding, callback) {
      hash.update(chunk);
      callback(null, chunk);
    },
  });
  try {
    await pipeline(
      fs.createReadStream(source),
      tap,
      fs.createWriteStream(target),
      signal ? { signal } : {},
    );
    await fs.fsyncFile(target);
  } catch (error) {
    throw toImportError(error, 'IO_ERROR', 'Copie du document source impossible.');
  }
  return hash.digest('hex');
}
