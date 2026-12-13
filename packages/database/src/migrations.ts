import { createHash } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

/**
 * Migrations versionnées (mécanisme réceptionné de POC-03A).
 *
 * - Toutes les migrations manquantes sont appliquées dans une seule
 *   transaction : en cas d'erreur, la base reste dans son état précédent.
 * - Une version enregistrée inconnue du registre est refusée (base plus
 *   récente que l'application).
 * - Une migration déjà appliquée dont l'empreinte diffère est refusée
 *   (migration modifiée après coup).
 */
export interface Migration {
  readonly version: number;
  readonly name: string;
  readonly sql: string;
}

export class MigrationError extends Error {
  override readonly name = 'MigrationError';
}

export function migrationChecksum(migration: Migration): string {
  return createHash('sha256')
    .update(`${String(migration.version)}\n${migration.name}\n${migration.sql}`)
    .digest('hex');
}

function validateRegistry(registry: readonly Migration[]): void {
  for (const [index, migration] of registry.entries()) {
    if (migration.version !== index + 1) {
      throw new MigrationError('Registre des migrations invalide.');
    }
  }
}

interface HistoryRow {
  readonly version: number;
  readonly checksum: string;
}

function readHistory(database: DatabaseSync): HistoryRow[] {
  return database
    .prepare('SELECT version, checksum FROM schema_migrations ORDER BY version')
    .all()
    .map((row) => ({ version: Number(row['version']), checksum: String(row['checksum']) }));
}

/** Applique les migrations manquantes ; renvoie les versions appliquées. */
export function migrateDatabase(database: DatabaseSync, registry: readonly Migration[]): number[] {
  validateRegistry(registry);

  const executed: number[] = [];

  database.exec('BEGIN IMMEDIATE');

  try {
    database.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY NOT NULL CHECK (version >= 1),
        name TEXT NOT NULL,
        checksum TEXT NOT NULL,
        applied_at TEXT NOT NULL
      ) STRICT;
    `);

    const history = readHistory(database);

    for (const [index, row] of history.entries()) {
      const migration = registry[index];

      if (row.version !== index + 1 || migration === undefined) {
        throw new MigrationError('Version de base incompatible ou historique invalide.');
      }

      if (migrationChecksum(migration) !== row.checksum) {
        throw new MigrationError(`Migration ${String(row.version)} modifiée après application.`);
      }
    }

    const record = database.prepare(
      'INSERT INTO schema_migrations (version, name, checksum, applied_at) VALUES (?, ?, ?, ?)',
    );

    for (const migration of registry.slice(history.length)) {
      database.exec(migration.sql);
      record.run(
        migration.version,
        migration.name,
        migrationChecksum(migration),
        new Date().toISOString(),
      );
      executed.push(migration.version);
    }

    if (database.prepare('PRAGMA foreign_key_check').all().length > 0) {
      throw new MigrationError('Violation des clés étrangères après migration.');
    }

    database.exec('COMMIT');
    return executed;
  } catch (error) {
    if (database.isTransaction) {
      database.exec('ROLLBACK');
    }

    throw error;
  }
}

export function currentSchemaVersion(database: DatabaseSync): number {
  const exists = database
    .prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'schema_migrations'")
    .get();

  if (!exists) {
    return 0;
  }

  const row = database.prepare('SELECT MAX(version) AS version FROM schema_migrations').get();
  return Number(row?.['version'] ?? 0);
}
