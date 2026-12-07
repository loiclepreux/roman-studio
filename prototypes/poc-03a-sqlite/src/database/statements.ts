import type { DatabaseSync, StatementSync } from 'node:sqlite';

/** Cache de requêtes préparées (toutes les requêtes sont paramétrées). */
export class StatementCache {
  private readonly database: DatabaseSync;

  private readonly cache = new Map<string, StatementSync>();

  constructor(database: DatabaseSync) {
    this.database = database;
  }

  get(sql: string): StatementSync {
    let statement = this.cache.get(sql);

    if (statement === undefined) {
      statement = this.database.prepare(sql);
      this.cache.set(sql, statement);
    }

    return statement;
  }
}
