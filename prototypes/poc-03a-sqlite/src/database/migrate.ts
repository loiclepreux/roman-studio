import type { DatabaseSync } from 'node:sqlite';
import { migrations, type Migration } from './migrations/index.ts';

export function migrateDatabase(
  database: DatabaseSync,
  registry: readonly Migration[] = migrations,
): number[] {
  const executed: number[] = [];

  for (const [index, migration] of registry.entries()) {
    if (migration.version !== index + 1) {
      throw new Error('Registre des migrations invalide.');
    }
  }

  database.exec('BEGIN IMMEDIATE');

  try {
    database.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY NOT NULL,
        applied_at TEXT NOT NULL
      ) STRICT;
    `);

    const history = database
      .prepare(
        `
      SELECT version
      FROM schema_migrations
      ORDER BY version
    `,
      )
      .all();

    for (const [index, row] of history.entries()) {
      if (
        row.version !== index + 1 ||
        !registry.some((migration) => migration.version === row.version)
      ) {
        throw new Error('Version de base incompatible ou historique invalide.');
      }
    }

    const applied = new Set(history.map((row) => Number(row.version)));

    const recordMigration = database.prepare(`
      INSERT INTO schema_migrations (
        version,
        applied_at
      ) VALUES (?, ?)
    `);

    for (const migration of registry) {
      if (applied.has(migration.version)) {
        continue;
      }

      database.exec(migration.sql);

      recordMigration.run(migration.version, new Date().toISOString());

      executed.push(migration.version);
    }

    const violations = database.prepare('PRAGMA foreign_key_check').all();

    if (violations.length > 0) {
      throw new Error('Violation des clés étrangères.');
    }

    database.exec('COMMIT');

    return executed;
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}
