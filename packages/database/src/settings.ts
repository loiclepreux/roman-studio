import type { DatabaseSync } from 'node:sqlite';

/**
 * Réglages clé → valeur JSON (table settings, migration 9 ; L05.04). Une
 * valeur illisible est lue comme absente : l'application repart alors de
 * son comportement par défaut, sans erreur.
 */
export class SqliteSettingsStore {
  readonly #database: DatabaseSync;

  readonly #now: () => string;

  constructor(database: DatabaseSync, options: { now?: () => string } = {}) {
    this.#database = database;
    this.#now = options.now ?? (() => new Date().toISOString());
  }

  get(key: string): unknown {
    const row = this.#database.prepare('SELECT value_json FROM settings WHERE key = ?').get(key);

    if (row === undefined) {
      return undefined;
    }

    try {
      return JSON.parse(String(row['value_json'])) as unknown;
    } catch {
      return undefined;
    }
  }

  set(key: string, value: unknown): void {
    this.#database
      .prepare(
        `INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT (key) DO UPDATE SET value_json = excluded.value_json,
           updated_at = excluded.updated_at`,
      )
      .run(key, JSON.stringify(value), this.#now());
  }

  delete(key: string): void {
    this.#database.prepare('DELETE FROM settings WHERE key = ?').run(key);
  }
}
