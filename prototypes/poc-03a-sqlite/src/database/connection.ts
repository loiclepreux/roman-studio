import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const CONNECTION_PRAGMAS = {
  foreign_keys: 1,
  journal_mode: 'wal',
  synchronous: 2,
  busy_timeout: 5000,
  trusted_schema: 0,
  temp_store: 2,
} as const;

export interface OpenDatabaseOptions {
  /** Ouverture en lecture seule (contrôles, lectures concurrentes). */
  readOnly?: boolean;
  busyTimeoutMs?: number;
}

/**
 * Ouvre une connexion SQLite configurée selon le protocole POC-03A.
 *
 * - Clés étrangères actives et vérifiées sur chaque connexion.
 * - WAL et synchronous FULL pour les bases sur fichier.
 * - trusted_schema OFF, fichiers temporaires en mémoire.
 * - Chargement d'extensions désactivé (valeur par défaut de node:sqlite,
 *   rappelée explicitement).
 */
export function openDatabase(path: string, options: OpenDatabaseOptions = {}): DatabaseSync {
  const readOnly = options.readOnly ?? false;

  if (path !== ':memory:' && !readOnly) {
    mkdirSync(dirname(path), { recursive: true });
  }

  const database = new DatabaseSync(path, {
    readOnly,
    allowExtension: false,
    enableForeignKeyConstraints: true,
  });

  try {
    const busyTimeout = options.busyTimeoutMs ?? CONNECTION_PRAGMAS.busy_timeout;

    database.exec(`
      PRAGMA foreign_keys = ON;
      PRAGMA busy_timeout = ${String(Math.max(0, Math.trunc(busyTimeout)))};
      PRAGMA trusted_schema = OFF;
      PRAGMA temp_store = MEMORY;
    `);

    if (!readOnly) {
      database.exec(`
        PRAGMA journal_mode = WAL;
        PRAGMA synchronous = FULL;
      `);
    }

    const foreignKeys = database.prepare('PRAGMA foreign_keys').get();

    if (Number(foreignKeys?.['foreign_keys']) !== 1) {
      throw new Error('Les clés étrangères ne peuvent pas être activées.');
    }

    return database;
  } catch (error) {
    database.close();
    throw error;
  }
}

export function readPragma(database: DatabaseSync, name: keyof typeof CONNECTION_PRAGMAS): unknown {
  const row = database.prepare(`PRAGMA ${name}`).get();

  // Le nom de colonne diffère parfois du pragma (busy_timeout → timeout).
  return row === undefined ? undefined : Object.values(row)[0];
}
