import type { DatabaseSync } from 'node:sqlite';

import type { IdempotencyStore, StoredCommandResult } from '@roman-studio/core';
import type { Response } from '@roman-studio/shared';

/**
 * Mémoire SQLite des commandes déjà exécutées. Écrite par le bus dans la
 * même unité de travail que la modification : elle survit à un
 * redémarrage et ne peut pas en être séparée par une panne.
 */
export class SqliteIdempotencyStore implements IdempotencyStore {
  readonly #database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.#database = database;
  }

  async get(commandId: string): Promise<StoredCommandResult | undefined> {
    const row = this.#database
      .prepare(
        'SELECT command, payload_hash, response_json FROM command_results WHERE command_id = ?',
      )
      .get(commandId);

    if (row === undefined) {
      return undefined;
    }

    return {
      command: String(row['command']),
      payloadHash: String(row['payload_hash']),
      response: JSON.parse(String(row['response_json'])) as Response<unknown>,
    };
  }

  async put(commandId: string, result: StoredCommandResult): Promise<void> {
    this.#database
      .prepare(
        `INSERT INTO command_results (command_id, command, payload_hash, response_json, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(
        commandId,
        result.command,
        result.payloadHash,
        JSON.stringify(result.response),
        new Date().toISOString(),
      );
  }
}
