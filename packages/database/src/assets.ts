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
  writeFileSync,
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
 *
 * L04.03b (REQ-FUN-015.03, 015.04) :
 * - Liens indépendants entre une ressource et un manuscrit.
 * - Une ressource est « utilisée » tant qu'un lien existe ou qu'une
 *   version de bloc, même ancienne, la cite. Rien n'est jamais effacé
 *   automatiquement : orphans() liste les ressources inutilisées, et
 *   collect() n'efface que celles que l'auteur a confirmées.
 * - Effacement en deux temps : la ligne est supprimée dans la transaction
 *   et le fichier mis de côté (.retires). Il n'est effacé qu'une fois la
 *   suppression validée ; si elle a été annulée, il est remis en place.
 */

export const ASSETS_FOLDER = 'ressources';
const STAGING_FOLDER = '.staging';
/** Fichiers retirés en attente : effacés seulement une fois la ligne supprimée pour de bon. */
const REMOVED_FOLDER = '.retires';
const PARTIAL_SUFFIX = '.partial';
const INCOMING_SUFFIX = '.entrant';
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

export interface AssetLink {
  readonly manuscriptId: string;
  readonly sha256: string;
}

export interface UnusedAsset extends AssetInfo {
  readonly createdAt: string;
}

/** Ressource ni liée, ni citée par aucune version de bloc (même ancienne). */
const UNUSED = `
  NOT EXISTS (SELECT 1 FROM asset_links AS l WHERE l.asset_sha256 = a.sha256)
  AND NOT EXISTS (
    SELECT 1 FROM block_versions AS b
    WHERE instr(b.content_json, '"asset":"' || a.sha256 || '"') > 0
  )
`;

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

  /**
   * Remise en ordre au démarrage : copies interrompues effacées ; fichiers
   * mis de côté remis en place si leur ligne existe encore (effacement
   * annulé), effacés sinon.
   */
  recover(): { partials: number; restored: number; purged: number } {
    return { partials: this.cleanupStaging(), ...this.#settleRemoved() };
  }

  /** Efface les restes de copies interrompues ; renvoie leur nombre. */
  cleanupStaging(): number {
    const staging = join(this.#root, STAGING_FOLDER);
    let removed = 0;

    if (!existsSync(staging)) {
      return 0;
    }

    for (const name of readdirSync(staging)) {
      // .entrant : image reçue en mémoire, coupée avant sa copie (importBytes).
      if (name.endsWith(PARTIAL_SUFFIX) || name.endsWith(INCOMING_SUFFIX)) {
        rmSync(join(staging, name), { force: true });
        removed += 1;
      }
    }

    return removed;
  }

  link(manuscriptId: string, sha256: string, now = this.#now()): boolean {
    const manuscript = this.#database
      .prepare('SELECT project_id FROM manuscripts WHERE id = ?')
      .get(manuscriptId);

    if (manuscript === undefined) {
      throw new AppError('NOT_FOUND', 'Manuscrit introuvable.');
    }

    if (this.get(sha256) === undefined) {
      throw new AppError('NOT_FOUND', 'Ressource introuvable.');
    }

    const result = this.#database
      .prepare(
        `INSERT OR IGNORE INTO asset_links (manuscript_id, project_id, asset_sha256, created_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run(manuscriptId, String(manuscript['project_id']), sha256, now);

    return Number(result.changes) === 1;
  }

  /** Retire un seul lien ; les autres liens de la ressource sont conservés. */
  unlink(manuscriptId: string, sha256: string): boolean {
    const result = this.#database
      .prepare('DELETE FROM asset_links WHERE manuscript_id = ? AND asset_sha256 = ?')
      .run(manuscriptId, sha256);

    return Number(result.changes) === 1;
  }

  links(manuscriptId: string): AssetInfo[] {
    return this.#database
      .prepare(
        `SELECT a.sha256, a.size, a.media_type FROM asset_links AS l
         JOIN assets AS a ON a.sha256 = l.asset_sha256
         WHERE l.manuscript_id = ? ORDER BY l.created_at, a.sha256`,
      )
      .all(manuscriptId)
      .map((row) => ({
        sha256: String(row['sha256']),
        size: Number(row['size']),
        mediaType: String(row['media_type']) as AssetMediaType,
      }));
  }

  /** Ressources inutilisées : candidates à l'effacement, jamais effacées ici. */
  orphans(): UnusedAsset[] {
    return this.#database
      .prepare(
        `SELECT a.sha256, a.size, a.media_type, a.created_at FROM assets AS a
         WHERE ${UNUSED} ORDER BY a.created_at, a.sha256`,
      )
      .all()
      .map((row) => ({
        sha256: String(row['sha256']),
        size: Number(row['size']),
        mediaType: String(row['media_type']) as AssetMediaType,
        createdAt: String(row['created_at']),
      }));
  }

  /**
   * Efface les ressources confirmées par l'auteur. Toutes doivent être
   * inutilisées au moment de l'effacement ; sinon rien n'est effacé.
   * À appeler dans une transaction (unité de travail du bus).
   */
  collect(sha256s: readonly string[]): number {
    // Effacements précédents validés : leurs fichiers peuvent partir.
    this.#settleRemoved();

    const unique = [...new Set(sha256s)];

    for (const sha256 of unique) {
      const row = this.#database
        .prepare(`SELECT 1 AS used FROM assets AS a WHERE a.sha256 = ? AND NOT (${UNUSED})`)
        .get(sha256);

      if (row !== undefined) {
        throw new AppError('CONFLICT', 'Une ressource est encore utilisée : rien n’a été effacé.');
      }

      if (this.get(sha256) === undefined) {
        throw new AppError('NOT_FOUND', 'Ressource introuvable : rien n’a été effacé.');
      }
    }

    const removed = join(this.#root, REMOVED_FOLDER);
    mkdirSync(removed, { recursive: true });

    for (const sha256 of unique) {
      this.#database.prepare('DELETE FROM assets WHERE sha256 = ?').run(sha256);
      const file = this.filePath(sha256);

      if (existsSync(file)) {
        renameSync(file, join(removed, sha256));
      }
    }

    return unique.length;
  }

  #settleRemoved(): { restored: number; purged: number } {
    const removed = join(this.#root, REMOVED_FOLDER);
    let restored = 0;
    let purged = 0;

    if (!existsSync(removed)) {
      return { restored, purged };
    }

    for (const name of readdirSync(removed)) {
      const file = join(removed, name);

      if (!SHA256.test(name)) {
        continue;
      }

      if (this.get(name) === undefined) {
        rmSync(file, { force: true });
        purged += 1;
      } else {
        mkdirSync(join(this.#root, name.slice(0, 2)), { recursive: true });
        renameSync(file, this.filePath(name));
        restored += 1;
      }
    }

    return { restored, purged };
  }

  /** Importe une image depuis un chemin du disque (déjà autorisé). */
  /**
   * Importe une image reçue en mémoire (L07.02 : images d'un document
   * Word). Même chemin que importFile : copie en deux temps, type vérifié
   * au contenu, déduplication par empreinte.
   */
  async importBytes(bytes: Uint8Array): Promise<ImportedAsset> {
    if (bytes.length > ASSET_MAX_BYTES) {
      throw tooLarge();
    }

    const staging = join(this.#root, STAGING_FOLDER);
    const incoming = join(staging, `${randomUUID()}${INCOMING_SUFFIX}`);
    mkdirSync(staging, { recursive: true });
    writeFileSync(incoming, bytes, { flag: 'wx' });

    try {
      return await this.importFile(incoming);
    } finally {
      rmSync(incoming, { force: true });
    }
  }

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
