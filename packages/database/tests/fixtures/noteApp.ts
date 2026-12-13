import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

import { z } from 'zod';

import {
  AppError,
  CommandBus,
  defineCommand,
  MemoryJournal,
  ModuleRegistry,
  type DomainEvent,
  type EventConsumer,
  type Outbox,
} from '@roman-studio/core';

import { openDatabase } from '../../src/connection.ts';
import { migrateDatabase, type Migration } from '../../src/migrations.ts';
import { SqliteIdempotencyStore } from '../../src/idempotency.ts';
import { OutboxDispatcher, SqliteOutbox } from '../../src/outbox.ts';
import { socleMigration } from '../../src/socle.ts';
import { SqliteUnitOfWork } from '../../src/unitOfWork.ts';

/**
 * Application d'essai fictive « note » stockée dans SQLite (décision 5 du
 * 2026-12-13, L03.03). Elle ne sert qu'aux preuves du socle.
 */
export const noteMigration: Migration = {
  version: 2,
  name: 'essai-notes',
  sql: `
    CREATE TABLE notes (
      id TEXT PRIMARY KEY NOT NULL,
      title TEXT NOT NULL CHECK (length(title) BETWEEN 1 AND 200),
      revision INTEGER NOT NULL CHECK (revision >= 1)
    ) STRICT;

    CREATE VIRTUAL TABLE notes_search USING fts5(note_id UNINDEXED, title);

    CREATE TABLE search_state (
      note_id TEXT PRIMARY KEY NOT NULL REFERENCES notes (id),
      indexed_revision INTEGER NOT NULL,
      reindex_count INTEGER NOT NULL
    ) STRICT;
  `,
};

export const REGISTRY = [socleMigration, noteMigration] as const;

function insertNote(database: DatabaseSync, id: string, title: string): void {
  database.prepare('INSERT INTO notes (id, title, revision) VALUES (?, ?, 1)').run(id, title);
}

export function noteModule(database: DatabaseSync, outbox: Outbox) {
  const event = (type: string, subjectId: string, revision: number): DomainEvent => ({
    eventId: randomUUID(),
    type,
    subjectId,
    data: { revision },
  });

  return {
    id: 'note',
    commands: [
      defineCommand({
        name: 'note:create',
        mutates: true,
        payload: z.strictObject({ title: z.string().trim().min(1).max(200) }),
        async handle({ title }) {
          const id = randomUUID();
          insertNote(database, id, title);
          await outbox.append(event('note:created', id, 1));
          return { id };
        },
      }),
      defineCommand({
        name: 'note:rename',
        mutates: true,
        payload: z.strictObject({ id: z.uuid(), title: z.string().trim().min(1).max(200) }),
        async handle({ id, title }) {
          const changed = database
            .prepare('UPDATE notes SET title = ?, revision = revision + 1 WHERE id = ?')
            .run(title, id);

          if (Number(changed.changes) !== 1) {
            throw new AppError('NOT_FOUND', 'Note introuvable.');
          }

          const row = database.prepare('SELECT revision FROM notes WHERE id = ?').get(id);
          await outbox.append(event('note:renamed', id, Number(row?.['revision'])));
          return { id };
        },
      }),
      defineCommand({
        name: 'note:createPair',
        mutates: true,
        payload: z.strictObject({ first: z.string().min(1), second: z.string() }),
        async handle({ first, second }) {
          // Première écriture, puis échec : tout doit être annulé (CA-010.02).
          const id = randomUUID();
          insertNote(database, id, first);
          await outbox.append(event('note:created', id, 1));
          insertNote(database, randomUUID(), second);
          return { id };
        },
      }),
    ],
  };
}

/** Index de recherche : seule la note concernée est réindexée (CA-012.03). */
export function searchIndexConsumer(database: DatabaseSync): EventConsumer {
  return {
    name: 'search-index',
    accepts: (event) => event.type === 'note:created' || event.type === 'note:renamed',
    async handle(event) {
      const note = database
        .prepare('SELECT title, revision FROM notes WHERE id = ?')
        .get(event.subjectId);

      if (note === undefined) {
        return;
      }

      database.prepare('DELETE FROM notes_search WHERE note_id = ?').run(event.subjectId);
      database
        .prepare('INSERT INTO notes_search (note_id, title) VALUES (?, ?)')
        .run(event.subjectId, String(note['title']));
      database
        .prepare(
          `INSERT INTO search_state (note_id, indexed_revision, reindex_count) VALUES (?, ?, 1)
           ON CONFLICT (note_id) DO UPDATE SET
             indexed_revision = excluded.indexed_revision,
             reindex_count = reindex_count + 1`,
        )
        .run(event.subjectId, Number(note['revision']));
    },
  };
}

export interface NoteApp {
  readonly database: DatabaseSync;
  readonly bus: CommandBus;
  readonly dispatcher: OutboxDispatcher;
  readonly journal: MemoryJournal;
  close(): void;
}

/** Ouvre (ou rouvre) l'application d'essai sur une base fichier. */
export function openNoteApp(
  path: string,
  consumers?: (database: DatabaseSync) => EventConsumer[],
): NoteApp {
  const database = openDatabase(path);
  migrateDatabase(database, REGISTRY);

  const unitOfWork = new SqliteUnitOfWork(database);
  const outbox = new SqliteOutbox(database);
  const registry = new ModuleRegistry();
  registry.register(noteModule(database, outbox));

  const journal = new MemoryJournal();
  const bus = new CommandBus(registry, {
    idempotency: new SqliteIdempotencyStore(database),
    journal,
    unitOfWork,
  });
  const dispatcher = new OutboxDispatcher(
    database,
    unitOfWork,
    consumers ? consumers(database) : [searchIndexConsumer(database)],
  );

  return { database, bus, dispatcher, journal, close: () => database.close() };
}

export function count(database: DatabaseSync, sql: string, ...values: string[]): number {
  return Number(Object.values(database.prepare(sql).get(...values) ?? { n: 0 })[0]);
}
