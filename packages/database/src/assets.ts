import { createHash, randomUUID } from 'node:crypto';
import {
  closeSync,
  createReadStream,
  createWriteStream,
  existsSync,
  fsyncSync,
  mkdirSync,
  openSync,
  readdirSync,
  readSync,
  renameSync,
  rmSync,
  statSync,
} from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

import { AppError } from '@roman-studio/core';

import { ASSET_MAX_BYTES, type AssetMediaType } from './schema/assets.ts';
import { translateStorageError } from './sqliteErrors.ts';

/**
 * Stockage des ressources (L04.03a ; REQ-FUN-015.01, 015.02, RM-015).
 *
 * - Chaque contenu est rangé une seule fois, sous son empreinte :
 *   ressources/<2 premiers caractères>/<empreinte>. Deux imports du même
 *   fichier ne créent qu'un fichier et qu'une ligne.
 * - Copie en deux temps : d'abord dans ressources/.staging/<id>.partial,
 *   avec calcul de l'empreinte et forçage sur disque, puis renommage d'un
 *   coup. La ligne de la base n'est écrite qu'après : elle désigne toujours
 *   un fichier complet. Une copie interrompue n'est jamais enregistrée ;
 *   ses restes sont effacés au démarrage suivant (cleanupStaging).
 * - PNG et JPEG seulement, reconnus au contenu (signature), jamais à
 *   l'extension ; 25 Mo au plus.
 */

export const ASSETS_FOLDER = 'ressources';
const STAGING_FOLDER = '.staging';
const PARTIAL_SUFFIX = '.partial';
const SHA256 = /^[0-9a-f]{64}$/u;

export interface AssetInfo {
  readonly sha256: string;
  readonly size: number;
  readonly mediaType: AssetMediaType;
}

export interface ImportedAsset extends AssetInfo {
  /** Contenu déjà présent : rien n'a été copié. */
  readonly deduplicated: boolean;
}

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG_SIGNATURE = Buffer.from([0xff, 0xd8, 0xff]);

/** Type reconnu aux premiers octets du fichier, sinon undefined. */
export function detectMediaType(header: Uint8Array): AssetMediaType | undefined {
  const bytes = Buffer.from(header);

  if (bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE)) {
    return 'image/png';
  }

  if (bytes.subarray(0, JPEG_SIGNATURE.length).equals(JPEG_SIGNATURE)) {
    return 'image/jpeg';
  }

  return undefined;
}

const tooLarge = () => new AppError('INVALID', 'Image trop volumineuse : 25 Mo au plus.');

const unsupported = () =>
  new AppError(
    'INVALID',
    'Format non pris en charge : seules les images PNG et JPEG sont acceptées.',
  );

function readHeader(path: string): Buffer {
  const header = Buffer.alloc(16);
  const descriptor = openSync(path, 'r');

  try {
    const read = readSync(descriptor, header, 0, header.length, 0);
    return header.subarray(0, read);
  } finally {
    closeSync(descriptor);
  }
}

function fsyncFile(path: string): void {
  const descriptor = openSync(path, 'r+');

  try {
    fsyncSync(descriptor);
  } finally {
    closeSync(descriptor);
  }
}

export class AssetStore {
  readonly #database: DatabaseSync;

  readonly #root: string;

  readonly #now: () => string;

  constructor(database: DatabaseSync, root: string, options: { now?: () => string } = {}) {
    this.#database = database;
    this.#root = root;
    this.#now = options.now ?? (() => new Date().toISOString());
  }

  /** Emplacement du fichier d'une ressource (jamais transmis à la fenêtre). */
  filePath(sha256: string): string {
    if (!SHA256.test(sha256)) {
      throw new AppError('INVALID', 'Empreinte de ressource invalide.');
    }

    return join(this.#root, sha256.slice(0, 2), sha256);
  }

  get(sha256: string): AssetInfo | undefined {
    const row = this.#database
      .prepare('SELECT sha256, size, media_type FROM assets WHERE sha256 = ?')
      .get(sha256);

    return row === undefined
      ? undefined
      : {
          sha256: String(row['sha256']),
          size: Number(row['size']),
          mediaType: String(row['media_type']) as AssetMediaType,
        };
  }

  /** Efface les restes de copies interrompues ; renvoie leur nombre. */
  cleanupStaging(): number {
    const staging = join(this.#root, STAGING_FOLDER);
    let removed = 0;

    if (!existsSync(staging)) {
      return 0;
    }

    for (const name of readdirSync(staging)) {
      if (name.endsWith(PARTIAL_SUFFIX)) {
        rmSync(join(staging, name), { force: true });
        removed += 1;
      }
    }

    return removed;
  }

  /** Importe une image depuis un chemin du disque (déjà autorisé). */
  async importFile(source: string): Promise<ImportedAsset> {
    let size: number;

    try {
      size = statSync(source).size;
    } catch (error) {
      throw new AppError('IO_ERROR', "Le fichier n'a pas pu être lu.", { cause: error });
    }

    if (size > ASSET_MAX_BYTES) {
      throw tooLarge();
    }

    if (size === 0 || detectMediaType(readHeader(source)) === undefined) {
      throw unsupported();
    }

    const staging = join(this.#root, STAGING_FOLDER);
    const partial = join(staging, `${randomUUID()}${PARTIAL_SUFFIX}`);

    try {
      mkdirSync(staging, { recursive: true });
      const { sha256, written } = await this.#copy(source, partial);
      fsyncFile(partial);

      // Le contenu copié fait foi : le fichier d'origine a pu changer.
      const mediaType = detectMediaType(readHeader(partial));

      if (written === 0 || mediaType === undefined) {
        throw unsupported();
      }

      const target = this.filePath(sha256);
      const deduplicated = existsSync(target);

      if (deduplicated) {
        rmSync(partial, { force: true });
      } else {
        mkdirSync(join(this.#root, sha256.slice(0, 2)), { recursive: true });
        renameSync(partial, target);
      }

      this.#database
        .prepare(
          'INSERT OR IGNORE INTO assets (sha256, size, media_type, created_at) VALUES (?, ?, ?, ?)',
        )
        .run(sha256, written, mediaType, this.#now());

      return { sha256, size: written, mediaType, deduplicated };
    } catch (error) {
      rmSync(partial, { force: true });

      if (error instanceof AppError) {
        throw error;
      }

      const storage = translateStorageError(error);
      throw storage === error
        ? new AppError('IO_ERROR', "L'image n'a pas pu être enregistrée.", { cause: error })
        : storage;
    }
  }

  /** Copie bornée avec calcul de l'empreinte au passage. */
  async #copy(source: string, target: string): Promise<{ sha256: string; written: number }> {
    const hash = createHash('sha256');
    let written = 0;

    const meter = new Transform({
      transform(chunk: Buffer, _encoding, callback) {
        written += chunk.length;

        if (written > ASSET_MAX_BYTES) {
          callback(tooLarge());
          return;
        }

        hash.update(chunk);
        callback(null, chunk);
      },
    });

    await pipeline(createReadStream(source), meter, createWriteStream(target, { flags: 'wx' }));
    return { sha256: hash.digest('hex'), written };
  }
}
