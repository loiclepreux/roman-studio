import type { DatabaseSync } from 'node:sqlite';

import { migrationChecksum, migrations, type Migration } from './migrations/index.ts';

export class MigrationError extends Error {
  override readonly name = 'MigrationError';
}

interface HistoryRow {
  version: number;
  checksum: string;
}

function validateRegistry(registry: readonly Migration[]): void {
  for (const [index, migration] of registry.entries()) {
    if (migration.version !== index + 1) {
      throw new MigrationError('Registre des migrations invalide.');
    }
  }
}

function readHistory(database: DatabaseSync): HistoryRow[] {
  return database
    .prepare('SELECT version, checksum FROM schema_migrations ORDER BY version')
    .all()
    .map((row) => ({
      version: Number(row['version']),
      checksum: String(row['checksum']),
    }));
}

/**
 * Applique les migrations manquantes dans une transaction unique.
 *
 * - Une version enregistrée inconnue du registre est refusée (base plus récente).
 * - Une migration déjà appliquée dont l'empreinte diffère est refusée
 *   (migration modifiée après coup).
 * - En cas d'erreur, la base reste dans son état précédent.
 *
 * @param stopAfter Version maximale à appliquer (essais S1 → S4).
 */
export function migrateDatabase(
  database: DatabaseSync,
  registry: readonly Migration[] = migrations,
  stopAfter: number = Number.POSITIVE_INFINITY,
): number[] {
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
      if (migration.version > stopAfter) {
        break;
      }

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
