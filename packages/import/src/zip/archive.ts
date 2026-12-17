/**
 * Lecture contrôlée d'une archive DOCX (yauzl).
 *
 * L'inventaire complet est validé AVANT toute lecture de contenu :
 * noms (traversées, chemins absolus, Windows, UNC, noms réservés),
 * collisions, liens symboliques, chiffrement, méthodes, tailles, ratio.
 * Chaque lecture recontrôle taille réelle et CRC-32 (calculé ici, yauzl
 * ne le vérifie pas). Rien n'est jamais écrit sur disque.
 */
import { crc32 } from 'node:zlib';

import yauzl from 'yauzl';

import type { ImportLimits } from '../config.ts';
import { ImportError } from '../errors.ts';

export interface ZipEntryInfo {
  name: string;
  compressedSize: number;
  size: number;
  method: number;
  crc32: number;
  directory: boolean;
}

export interface DocxArchive {
  entries: Map<string, ZipEntryInfo>;
  /** Index insensible à la casse (OOXML : noms de parties insensibles à la casse). */
  byLowerName: Map<string, string>;
  totalBytes: number;
  read(name: string, maxBytes: number): Promise<Buffer>;
  close(): void;
}

const RESERVED = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(\..*)?$/iu;
const FORBIDDEN = /[<>:"|?*]/u;
const S_IFMT = 0o170000;
const S_IFLNK = 0o120000;

function unsafe(message: string): ImportError {
  return new ImportError('UNSAFE_ARCHIVE', `Archive dangereuse : ${message}.`);
}

function invalid(message: string, cause?: unknown): ImportError {
  return new ImportError('INVALID_ARCHIVE', `Archive invalide : ${message}.`, { cause });
}

function hasControl(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }
  return false;
}

/** Motif de rejet d'un nom d'entrée, ou null s'il est sûr (SEC-001 à 005). */
export function entryNameViolation(name: string): string | null {
  if (name.length === 0) {
    return 'nom vide';
  }
  if (name.startsWith('\\\\') || name.startsWith('//')) {
    return 'chemin UNC';
  }
  if (/^[a-zA-Z]:/u.test(name)) {
    return 'chemin Windows absolu';
  }
  if (name.startsWith('/')) {
    return 'chemin absolu';
  }
  if (name.includes('\\')) {
    return 'séparateur Windows';
  }
  if (name.length > 512) {
    return 'nom trop long';
  }

  const segments = name.replace(/\/$/u, '').split('/');

  if (segments.length > 32) {
    return 'profondeur excessive';
  }

  for (const segment of segments) {
    if (segment === '..' || segment === '.') {
      return 'traversée de répertoires';
    }
    if (segment === '') {
      return 'segment vide';
    }
    if (segment.includes(':')) {
      return 'flux alternatif';
    }
    if (FORBIDDEN.test(segment) || hasControl(segment)) {
      return 'caractère interdit';
    }
    if (RESERVED.test(segment)) {
      return 'nom réservé Windows';
    }
    if (/[ .]$/u.test(segment) && segment !== '[Content_Types].xml') {
      return 'espace ou point final';
    }
  }

  return null;
}

/** Ouvre l'archive en mémoire : le worker isolé n'a aucun accès au disque (L07.01). */
function openBuffer(bytes: Buffer): Promise<yauzl.ZipFile> {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(
      bytes,
      // Noms décodés ici : yauzl les refuserait sans distinguer un nom dangereux
      // d'une archive corrompue (classification SEC-001 à 005).
      {
        lazyEntries: true,
        autoClose: false,
        strictFileNames: false,
        validateEntrySizes: true,
        decodeStrings: false,
      },
      (error, zip) => {
        if (error) {
          reject(invalid('structure ZIP illisible', error));
        } else {
          resolve(zip);
        }
      },
    );
  });
}

function listEntries(zip: yauzl.ZipFile): Promise<yauzl.Entry[]> {
  return new Promise((resolve, reject) => {
    const entries: yauzl.Entry[] = [];
    zip.on('entry', (entry: yauzl.Entry) => {
      entries.push(entry);
      zip.readEntry();
    });
    zip.on('end', () => {
      resolve(entries);
    });
    zip.on('error', (error: unknown) => {
      reject(invalid('répertoire central invalide', error));
    });
    zip.readEntry();
  });
}

/** Nom d'entrée : UTF-8 (bit 11) ou CP437 (caractères ASCII seulement acceptés sans le bit). */
function decodeName(entry: yauzl.Entry): string {
  const raw = entry.fileName as unknown as Buffer | string;
  if (typeof raw === 'string') return raw;
  if ((entry.generalPurposeBitFlag & 0x800) !== 0) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(raw);
    } catch {
      throw unsafe('nom d’entrée mal encodé');
    }
  }
  return raw.toString('latin1');
}

export async function openDocxArchive(bytes: Buffer, limits: ImportLimits): Promise<DocxArchive> {
  if (bytes.length > limits.maxDocxBytes) {
    throw new ImportError('LIMIT_EXCEEDED', 'Document trop volumineux.');
  }

  const zip = await openBuffer(bytes);

  try {
    if (zip.entryCount > limits.maxEntries) {
      throw new ImportError('LIMIT_EXCEEDED', 'Nombre d’entrées ZIP excessif.');
    }

    const raw = await listEntries(zip);
    const entries = new Map<string, ZipEntryInfo>();
    const byLowerName = new Map<string, string>();
    const yauzlEntries = new Map<string, yauzl.Entry>();
    let totalBytes = 0;

    for (const entry of raw) {
      const name = decodeName(entry);
      entry.fileName = name;
      const violation = entryNameViolation(name);

      if (violation) {
        throw unsafe(violation);
      }

      if ((entry.generalPurposeBitFlag & 0x1) !== 0) {
        throw new ImportError('ENCRYPTED', 'Archive ZIP chiffrée : non prise en charge.');
      }

      const mode = (entry.externalFileAttributes >>> 16) & 0xffff;
      if ((mode & S_IFMT) === S_IFLNK) {
        throw unsafe('lien symbolique');
      }

      const directory = name.endsWith('/');

      if (entries.has(name)) {
        throw invalid('entrées dupliquées');
      }

      const lower = name.toLowerCase();
      if (byLowerName.has(lower)) {
        throw unsafe('collision de casse');
      }

      if (!directory) {
        if (entry.compressionMethod !== 0 && entry.compressionMethod !== 8) {
          throw invalid('méthode de compression non prise en charge');
        }

        if (entry.uncompressedSize > limits.maxTotalBytes) {
          throw new ImportError('LIMIT_EXCEEDED', 'Volume décompressé excessif.');
        }

        if (
          entry.uncompressedSize > limits.ratioFloorBytes &&
          entry.uncompressedSize > limits.maxRatio * Math.max(1, entry.compressedSize)
        ) {
          throw new ImportError('LIMIT_EXCEEDED', 'Ratio de compression excessif.');
        }

        if (entry.compressionMethod === 0 && entry.compressedSize !== entry.uncompressedSize) {
          throw invalid('taille déclarée incohérente');
        }

        totalBytes += entry.uncompressedSize;
        if (totalBytes > limits.maxTotalBytes) {
          throw new ImportError('LIMIT_EXCEEDED', 'Volume décompressé total excessif.');
        }
      }

      entries.set(name, {
        name,
        compressedSize: entry.compressedSize,
        size: entry.uncompressedSize,
        method: entry.compressionMethod,
        crc32: entry.crc32,
        directory,
      });
      byLowerName.set(lower, name);
      yauzlEntries.set(name, entry);
    }

    // Collision fichier / répertoire implicite (« a » et « a/b »).
    for (const name of entries.keys()) {
      const segments = name.split('/');
      for (let index = 1; index < segments.length; index += 1) {
        const prefix = segments.slice(0, index).join('/').toLowerCase();
        const existing = byLowerName.get(prefix);
        if (existing !== undefined && !entries.get(existing)?.directory) {
          throw unsafe('collision fichier / répertoire');
        }
      }
    }

    const read = async (name: string, maxBytes: number): Promise<Buffer> => {
      const entry = yauzlEntries.get(name);
      const info = entries.get(name);

      if (!entry || !info || info.directory) {
        throw new ImportError('INVALID_PACKAGE', 'Composant absent de l’archive.');
      }

      if (info.size > maxBytes) {
        throw new ImportError('LIMIT_EXCEEDED', 'Composant trop volumineux.');
      }

      const stream = await new Promise<NodeJS.ReadableStream>((resolve, reject) => {
        zip.openReadStream(entry, (error, readable) => {
          if (error) {
            reject(invalid('entrée illisible', error));
          } else {
            resolve(readable);
          }
        });
      });

      const chunks: Buffer[] = [];
      let size = 0;
      let crc = 0;

      try {
        for await (const chunk of stream) {
          const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          size += buffer.length;
          if (size > info.size || size > maxBytes) {
            throw invalid('taille réelle supérieure à la taille déclarée');
          }
          crc = crc32(buffer, crc);
          chunks.push(buffer);
        }
      } catch (error) {
        if (error instanceof ImportError) {
          throw error;
        }
        throw invalid('données compressées corrompues', error);
      }

      if (size !== info.size) {
        throw invalid('taille réelle différente de la taille déclarée');
      }

      if (crc >>> 0 !== info.crc32 >>> 0) {
        throw invalid('CRC incorrect');
      }

      return Buffer.concat(chunks, size);
    };

    return {
      entries,
      byLowerName,
      totalBytes,
      read,
      close: () => {
        zip.close();
      },
    };
  } catch (error) {
    zip.close();
    throw error;
  }
}
