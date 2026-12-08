/**
 * Validation complète d'une archive .rsbackup (BKP-016 à BKP-024, BKP-034).
 *
 * 1. Inventaire sûr (zipReader).
 * 2. Manifeste et empreintes présents et conformes aux schémas.
 * 3. Correspondance exacte archive ↔ empreintes ↔ manifeste (aucun fichier
 *    manquant, aucun fichier non déclaré, tailles identiques).
 * 4. Lecture intégrale : SHA-256 et CRC-32 de chaque entrée.
 * 5. Base SQLite : integrity_check, foreign_key_check, historique des
 *    migrations, contrôles logiques POC-03A (révisions, empreintes de blocs,
 *    index de recherche), références vers des ressources présentes.
 */
import { join } from 'node:path';

import { openDatabase } from '../../../poc-03a-sqlite/src/database/connection.ts';
import { migrationChecksum } from '../../../poc-03a-sqlite/src/database/migrations/index.ts';
import { IntegrityService } from '../../../poc-03a-sqlite/src/services/integrityService.ts';
import {
  CHECKSUMS_ENTRY,
  DATABASE_ENTRY,
  MANIFEST_ENTRY,
  type ExtractionLimits,
} from '../config.ts';
import { BackupError } from '../errors.ts';
import type { FileSystem } from '../fileSystem.ts';
import { parseChecksums, parseManifest, type Checksums, type Manifest } from '../manifest.ts';
import { WORKSPACE_MIGRATIONS } from '../workspace/workspace.ts';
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
  limits: ExtractionLimits;
  /** Répertoire isolé où écrire les fichiers (restauration) ; sinon : base seule, en temporaire. */
  extractTo?: string;
  /** Répertoire temporaire pour la base lors d'une simple vérification. */
  scratch: string;
  onBytes?: (bytes: number) => void;
  /** Appelé entre les étapes (points d'interruption). */
  step?: (name: 'manifest' | 'sqlite' | 'assets' | 'hashes' | 'logic') => void;
}

export interface ValidationResult {
  manifest: Manifest;
  checksums: Checksums;
  totalBytes: number;
}

function integrity(message: string): BackupError {
  return new BackupError('INTEGRITY', message);
}

/** Lit une entrée une seule fois : CRC-32, SHA-256 et taille ; l'écrit si demandé. */
async function readAndCheck(
  fs: FileSystem,
  archive: OpenArchive,
  entry: ArchiveEntry,
  expected: { sha256: string; size: number },
  directory: string | null,
  onBytes?: (bytes: number) => void,
): Promise<void> {
  const digest = directory
    ? await extractEntry(fs, archive, entry, directory, onBytes)
    : await hashEntry(archive, entry, onBytes);

  // yauzl ne contrôle pas le CRC : il est recalculé ici (ARC-010).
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

/** Contrôles logiques de la base extraite. */
export function checkDatabase(
  path: string,
  assets: Map<string, { sha256: string; size: number }>,
): void {
  let database;

  try {
    database = openDatabase(path, { readOnly: true });
  } catch (error) {
    throw new BackupError('INTEGRITY', 'Base SQLite illisible.', { cause: error });
  }

  try {
    let integrityRows;

    try {
      integrityRows = database.prepare('PRAGMA integrity_check').all();
    } catch (error) {
      throw new BackupError('INTEGRITY', 'Base SQLite corrompue.', { cause: error });
    }

    if (integrityRows.length !== 1 || integrityRows[0]?.['integrity_check'] !== 'ok') {
      throw integrity('Base SQLite corrompue (integrity_check).');
    }

    if (database.prepare('PRAGMA foreign_key_check').all().length > 0) {
      throw integrity('Violation de clés étrangères dans la base.');
    }

    // Historique des migrations : même schéma, mêmes empreintes.
    const history = database
      .prepare('SELECT version, checksum FROM schema_migrations ORDER BY version')
      .all();

    if (
      history.length !== WORKSPACE_MIGRATIONS.length ||
      history.some((row, index) => {
        const migration = WORKSPACE_MIGRATIONS[index];
        return (
          migration === undefined ||
          Number(row['version']) !== migration.version ||
          row['checksum'] !== migrationChecksum(migration)
        );
      })
    ) {
      throw new BackupError('INCOMPATIBLE', 'Schéma SQLite incompatible.');
    }

    // Contrôles logiques de POC-03A (révisions, blocs, index), hors
    // historique des migrations (S5 est propre à POC-05).
    const issues = new IntegrityService(database)
      .check()
      .issues.filter((issue) => issue.code !== 'MIGRATION_HISTORY');

    if (issues.length > 0) {
      throw integrity(`Contrôle logique en échec (${issues[0]?.code ?? ''}).`);
    }

    // Références vers des ressources présentes et identiques (ARC-020).
    const referenced = new Set<string>();

    for (const row of database.prepare('SELECT path, size, sha256 FROM assets').all()) {
      const path = String(row['path']);
      const file = assets.get(path);
      referenced.add(path);

      if (!file) {
        throw integrity(`Ressource référencée absente : ${path}`);
      }

      if (file.size !== Number(row['size']) || file.sha256 !== row['sha256']) {
        throw integrity(`Ressource différente de sa référence : ${path}`);
      }
    }

    for (const path of assets.keys()) {
      if (!referenced.has(path)) {
        throw integrity(`Ressource non référencée : ${path}`);
      }
    }
  } finally {
    database.close();
  }
}

export async function validateArchive(
  fs: FileSystem,
  path: string,
  options: ValidationOptions,
): Promise<ValidationResult> {
  const archive = await openArchive(fs, path, options.limits);

  try {
    options.step?.('manifest');

    if (!archive.entries.has(MANIFEST_ENTRY)) {
      throw new BackupError('INVALID_MANIFEST', 'Manifeste absent.');
    }

    if (!archive.entries.has(CHECKSUMS_ENTRY)) {
      throw new BackupError('INVALID_MANIFEST', 'Fichier d’empreintes absent.');
    }

    const manifestBytes = await readEntry(archive, MANIFEST_ENTRY, MAX_JSON_BYTES);
    const manifest = parseManifest(manifestBytes);
    const checksums = parseChecksums(await readEntry(archive, CHECKSUMS_ENTRY, MAX_JSON_BYTES));

    // Correspondance archive ↔ empreintes ↔ manifeste.
    const declared = new Map(checksums.files.map((file) => [file.path, file]));
    const archiveNames = [...archive.entries.keys()].filter((name) => name !== CHECKSUMS_ENTRY);

    for (const name of archiveNames) {
      if (!declared.has(name)) {
        throw new BackupError('INVALID_ARCHIVE', `Fichier non déclaré : ${name}`);
      }
    }

    for (const name of declared.keys()) {
      if (!archive.entries.has(name)) {
        throw integrity(`Fichier manquant : ${name}`);
      }
    }

    const manifestFiles = new Map(manifest.files.map((file) => [file.path, file]));

    if (manifestFiles.size !== declared.size - 1) {
      throw new BackupError('INVALID_MANIFEST', 'Le manifeste ne correspond pas à l’archive.');
    }

    for (const [name, file] of manifestFiles) {
      const checksum = declared.get(name);

      if (!checksum) {
        throw new BackupError(
          'INVALID_MANIFEST',
          `Le manifeste ne correspond pas à l’archive : ${name}`,
        );
      }

      if (checksum.size !== file.size || archive.entries.get(name)?.size !== file.size) {
        throw integrity(`Taille déclarée incorrecte : ${name}`);
      }

      const expectedRole =
        name === DATABASE_ENTRY ? 'database' : name.startsWith('assets/') ? 'asset' : 'metadata';

      if (file.role !== expectedRole) {
        throw new BackupError('INVALID_MANIFEST', `Rôle de fichier incohérent : ${name}`);
      }
    }

    // Le manifeste lu doit correspondre à son empreinte.
    const manifestChecksum = declared.get(MANIFEST_ENTRY);
    const manifestEntry = archive.entries.get(MANIFEST_ENTRY);

    if (!manifestChecksum || !manifestEntry) {
      throw new BackupError('INVALID_MANIFEST', 'Empreinte du manifeste absente.');
    }

    // Lecture intégrale de chaque entrée.
    const directory = options.extractTo ?? null;
    const databaseEntry = archive.entries.get(DATABASE_ENTRY);

    if (!databaseEntry) {
      throw integrity('Base SQLite absente de l’archive.');
    }

    const databaseChecksum = declared.get(DATABASE_ENTRY);

    if (!databaseChecksum) {
      throw integrity('Empreinte de la base absente.');
    }

    options.step?.('sqlite');
    const databaseDirectory = directory ?? options.scratch;
    await readAndCheck(
      fs,
      archive,
      databaseEntry,
      databaseChecksum,
      databaseDirectory,
      options.onBytes,
    );

    options.step?.('assets');
    const assets = new Map<string, { sha256: string; size: number }>();
    let totalBytes = databaseEntry.size;

    for (const [name, entry] of archive.entries) {
      if (name === DATABASE_ENTRY || name === CHECKSUMS_ENTRY) {
        continue;
      }

      const checksum = declared.get(name);

      if (!checksum) {
        throw new BackupError('INVALID_ARCHIVE', `Fichier non déclaré : ${name}`);
      }

      await readAndCheck(fs, archive, entry, checksum, directory, options.onBytes);
      totalBytes += entry.size;

      if (name.startsWith('assets/')) {
        assets.set(name, { sha256: checksum.sha256, size: checksum.size });
      }
    }

    if (directory) {
      // Le fichier d'empreintes est conservé pour la traçabilité.
      await fs.writeFileAtomic(
        join(directory, CHECKSUMS_ENTRY),
        await readEntry(archive, CHECKSUMS_ENTRY, MAX_JSON_BYTES),
      );
    }

    options.step?.('hashes');
    options.step?.('logic');
    checkDatabase(join(databaseDirectory, ...DATABASE_ENTRY.split('/')), assets);

    return { manifest, checksums, totalBytes };
  } finally {
    archive.close();
  }
}
