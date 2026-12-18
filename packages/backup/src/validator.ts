/**
 * Vérification complète d'une archive .rsbackup (reprise du POC-05).
 *
 * 1. Inventaire sûr (zipReader) : noms, liens, chiffrement, tailles.
 * 2. Manifeste et empreintes présents et conformes aux schémas.
 * 3. Correspondance exacte archive ↔ empreintes ↔ manifeste (aucun fichier
 *    manquant, aucun fichier non déclaré, tailles identiques).
 * 4. Lecture intégrale : SHA-256 et CRC-32 de chaque entrée ; une image ou
 *    un document a pour empreinte son propre nom.
 * 5. Base : integrity_check, foreign_key_check, historique des migrations
 *    connu de l'application ; images et documents cités présents, et
 *    aucun fichier que la base ne cite pas.
 */
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { migrationChecksum, type Migration } from '@roman-studio/database';

import {
  CHECKSUMS_ENTRY,
  DATABASE_ENTRY,
  DEFAULT_LIMITS,
  MANIFEST_ENTRY,
  type ExtractionLimits,
} from './config.ts';
import { BackupError } from './errors.ts';
import type { FileSystem } from './fileSystem.ts';
import {
  parseChecksums,
  parseManifest,
  roleOf,
  type Checksums,
  type Manifest,
} from './manifest.ts';
import { assetOfEntry, sourceOfEntry } from './pathPolicy.ts';
import {
  extractEntry,
  hashEntry,
  openArchive,
  readEntry,
  type ArchiveEntry,
  type OpenArchive,
} from './zipReader.ts';

const MAX_JSON_BYTES = 16 * 1024 * 1024;

export interface ValidationOptions {
  /** Migrations connues de l'application (historique de la base). */
  readonly migrations: readonly Migration[];
  /** Dossier temporaire où écrire la base pour la contrôler. */
  readonly scratch: string;
  /** Dossier isolé où extraire tous les fichiers (restauration d'essai). */
  readonly extractTo?: string;
  readonly limits?: ExtractionLimits;
  readonly onBytes?: (bytes: number) => void;
}

export interface ValidationResult {
  readonly manifest: Manifest;
  readonly checksums: Checksums;
  readonly totalBytes: number;
}

function integrity(message: string): BackupError {
  return new BackupError('INTEGRITY', message);
}

/** Lit une entrée une seule fois : CRC-32, SHA-256 et taille ; l'écrit si demandé. */
async function readAndCheck(
  fs: FileSystem,
  archive: OpenArchive,
  entry: ArchiveEntry,
  expected: { readonly sha256: string; readonly size: number },
  directory: string | null,
  onBytes?: (bytes: number) => void,
): Promise<void> {
  const digest = directory
    ? await extractEntry(fs, archive, entry, directory, onBytes)
    : await hashEntry(archive, entry, onBytes);

  // yauzl ne contrôle pas le CRC : il est recalculé ici.
  if (digest.crc32 !== entry.entry.crc32 >>> 0) {
    throw new BackupError('INVALID_ARCHIVE', `CRC incorrect : ${entry.name}`);
  }

  if (digest.size !== expected.size || digest.size !== entry.size) {
    throw integrity(`Taille incorrecte : ${entry.name}`);
  }

  if (digest.sha256 !== expected.sha256) {
    throw integrity(`Empreinte incorrecte : ${entry.name}`);
  }
}

function distinct(database: DatabaseSync, sql: string): Map<string, number> {
  return new Map(
    database
      .prepare(sql)
      .all()
      .map((row) => [String(row['sha256']), Number(row['size'])]),
  );
}

/**
 * Contrôles de la base copiée : intégrité, historique des migrations et
 * correspondance exacte avec les images et documents de l'archive.
 */
export function checkDatabase(
  path: string,
  files: { readonly assets: ReadonlyMap<string, number>; readonly sources: ReadonlySet<string> },
  migrations: readonly Migration[],
): number {
  let database: DatabaseSync;

  try {
    database = new DatabaseSync(path, { readOnly: true, allowExtension: false });
  } catch (error) {
    throw new BackupError('INTEGRITY', 'Base illisible.', { cause: error });
  }

  try {
    let rows;

    try {
      rows = database.prepare('PRAGMA integrity_check').all();
    } catch (error) {
      throw new BackupError('INTEGRITY', 'Base corrompue.', { cause: error });
    }

    if (rows.length !== 1 || rows[0]?.['integrity_check'] !== 'ok') {
      throw integrity('Base corrompue (integrity_check).');
    }

    if (database.prepare('PRAGMA foreign_key_check').all().length > 0) {
      throw integrity('Clés étrangères rompues dans la base.');
    }

    // Historique des migrations : connu de l'application, empreintes comprises.
    const history = database
      .prepare('SELECT version, checksum FROM schema_migrations ORDER BY version')
      .all();

    if (
      history.length === 0 ||
      history.length > migrations.length ||
      history.some((row, index) => {
        const migration = migrations[index];
        return (
          migration === undefined ||
          Number(row['version']) !== migration.version ||
          row['checksum'] !== migrationChecksum(migration)
        );
      })
    ) {
      throw new BackupError('INCOMPATIBLE', 'Base d’une version inconnue de l’application.');
    }

    const assets = distinct(database, 'SELECT sha256, size FROM assets');

    for (const [sha256, size] of assets) {
      if (files.assets.get(sha256) !== size) {
        throw integrity('Image citée par la base absente ou différente.');
      }
    }

    for (const sha256 of files.assets.keys()) {
      if (!assets.has(sha256)) {
        throw integrity('Image que la base ne cite pas.');
      }
    }

    const sources = distinct(
      database,
      'SELECT DISTINCT source_sha256 AS sha256, source_size AS size FROM imports',
    );

    for (const sha256 of sources.keys()) {
      if (!files.sources.has(sha256)) {
        throw integrity('Document importé cité par la base absent.');
      }
    }

    for (const sha256 of files.sources) {
      if (!sources.has(sha256)) {
        throw integrity('Document que la base ne cite pas.');
      }
    }

    return history.length;
  } finally {
    database.close();
  }
}

export async function validateArchive(
  fs: FileSystem,
  path: string,
  options: ValidationOptions,
): Promise<ValidationResult> {
  const archive = await openArchive(fs, path, options.limits ?? DEFAULT_LIMITS);

  try {
    if (!archive.entries.has(MANIFEST_ENTRY)) {
      throw new BackupError('INVALID_MANIFEST', 'Manifeste absent.');
    }

    if (!archive.entries.has(CHECKSUMS_ENTRY)) {
      throw new BackupError('INVALID_MANIFEST', 'Fichier d’empreintes absent.');
    }

    const manifest = parseManifest(await readEntry(archive, MANIFEST_ENTRY, MAX_JSON_BYTES));
    const checksums = parseChecksums(await readEntry(archive, CHECKSUMS_ENTRY, MAX_JSON_BYTES));

    // Correspondance archive ↔ empreintes ↔ manifeste.
    const declared = new Map(checksums.files.map((file) => [file.path, file]));

    for (const name of archive.entries.keys()) {
      if (name !== CHECKSUMS_ENTRY && !declared.has(name)) {
        throw new BackupError('INVALID_ARCHIVE', `Fichier non déclaré : ${name}`);
      }
    }

    for (const name of declared.keys()) {
      if (!archive.entries.has(name)) {
        throw integrity(`Fichier manquant : ${name}`);
      }
    }

    if (manifest.files.length !== declared.size - 1) {
      throw new BackupError('INVALID_MANIFEST', 'Le manifeste ne correspond pas à l’archive.');
    }

    for (const file of manifest.files) {
      const checksum = declared.get(file.path);

      if (checksum === undefined || roleOf(file.path) === undefined) {
        throw new BackupError('INVALID_MANIFEST', 'Le manifeste ne correspond pas à l’archive.');
      }

      if (checksum.size !== file.size || archive.entries.get(file.path)?.size !== file.size) {
        throw integrity(`Taille déclarée incorrecte : ${file.path}`);
      }
    }

    // Lecture intégrale de chaque entrée ; la base d'abord.
    const directory = options.extractTo ?? null;
    const databaseEntry = archive.entries.get(DATABASE_ENTRY);
    const databaseChecksum = declared.get(DATABASE_ENTRY);

    if (databaseEntry === undefined || databaseChecksum === undefined) {
      throw integrity('Base absente de l’archive.');
    }

    const databaseDirectory = directory ?? options.scratch;
    await readAndCheck(
      fs,
      archive,
      databaseEntry,
      databaseChecksum,
      databaseDirectory,
      options.onBytes,
    );

    const assets = new Map<string, number>();
    const sources = new Set<string>();
    let totalBytes = databaseEntry.size;

    for (const [name, entry] of archive.entries) {
      if (name === DATABASE_ENTRY || name === CHECKSUMS_ENTRY) {
        continue;
      }

      const checksum = declared.get(name);

      if (checksum === undefined) {
        throw new BackupError('INVALID_ARCHIVE', `Fichier non déclaré : ${name}`);
      }

      await readAndCheck(fs, archive, entry, checksum, directory, options.onBytes);
      totalBytes += entry.size;

      // Une image ou un document porte le nom de sa propre empreinte.
      const asset = assetOfEntry(name);
      const source = sourceOfEntry(name);

      if ((asset ?? source) !== undefined && (asset ?? source) !== checksum.sha256) {
        throw integrity(`Fichier différent de son empreinte : ${name}`);
      }

      if (asset !== undefined) {
        assets.set(asset, checksum.size);
      } else if (source !== undefined) {
        sources.add(source);
      }
    }

    const schemaVersion = checkDatabase(
      join(databaseDirectory, ...DATABASE_ENTRY.split('/')),
      { assets, sources },
      options.migrations,
    );

    if (schemaVersion !== manifest.database.schemaVersion) {
      throw new BackupError('INVALID_MANIFEST', 'Version du schéma déclarée incorrecte.');
    }

    return { manifest, checksums, totalBytes };
  } finally {
    archive.close();
  }
}
