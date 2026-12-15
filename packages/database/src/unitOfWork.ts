import { AsyncLocalStorage } from 'node:async_hooks';
import type { DatabaseSync } from 'node:sqlite';

import type { UnitOfWork } from '@roman-studio/core';

import { translateStorageError } from './sqliteErrors.ts';

/**
 * Unité de travail SQLite (REQ-FUN-010.02).
 *
 * - Une seule transaction à la fois par connexion : les travaux sont
 *   exécutés l'un après l'autre, jamais entrelacés.
 * - Un travail appelé depuis un travail en cours rejoint la transaction
 *   existante (pas de nouveau BEGIN).
 * - Une exception annule toute la transaction (ROLLBACK), y compris les
 *   écritures déjà faites.
 */
export class SqliteUnitOfWork implements UnitOfWork {
  readonly #database: DatabaseSync;

  readonly #context = new AsyncLocalStorage<SqliteUnitOfWork>();

  #queue: Promise<unknown> = Promise.resolve();

  constructor(database: DatabaseSync) {
    this.#database = database;
  }

  run<T>(work: () => Promise<T>): Promise<T> {
    if (this.#context.getStore() === this) {
      return work();
    }

    const result = this.#queue.then(() => this.#context.run(this, () => this.#transaction(work)));

    // La file continue même si ce travail échoue.
    this.#queue = result.catch(() => undefined);
    return result;
  }

  async #transaction<T>(work: () => Promise<T>): Promise<T> {
    this.#database.exec('BEGIN IMMEDIATE');

    try {
      const value = await work();
      this.#database.exec('COMMIT');
      return value;
    } catch (error) {
      // Certaines erreurs (disque plein, I/O) annulent déjà la transaction.
      if (this.#database.isTransaction) {
        this.#database.exec('ROLLBACK');
      }

      throw translateStorageError(error);
    }
  }
}
