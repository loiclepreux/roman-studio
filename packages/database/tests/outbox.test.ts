import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { EventConsumer } from '@roman-studio/core';

import { count, openNoteApp, searchIndexConsumer, type NoteApp } from './fixtures/noteApp.ts';
import { request, withTempDirectory } from './helpers.ts';

async function create(app: NoteApp, title: string): Promise<string> {
  const response = await app.bus.dispatch('note:create', request({ title }));

  if (!response.ok) {
    throw new Error(response.error.message);
  }

  return (response.data as { id: string }).id;
}

function reindexCounts(app: NoteApp): Record<string, number> {
  return Object.fromEntries(
    app.database
      .prepare('SELECT note_id, reindex_count FROM search_state')
      .all()
      .map((row) => [String(row['note_id']), Number(row['reindex_count'])]),
  );
}

function search(app: NoteApp, query: string): number {
  return count(app.database, 'SELECT COUNT(*) FROM notes_search WHERE notes_search MATCH ?', query);
}

describe('Événements idempotents (REQ-FUN-012.02)', () => {
  it('rejouer le même eventId : effet consommateur unique', async () => {
    await withTempDirectory(async (directory) => {
      const app = openNoteApp(join(directory, 'notes.db'));
      try {
        const id = await create(app, 'Phare');
        const [event] = app.dispatcher.pending();
        const consumer = searchIndexConsumer(app.database);

        if (event === undefined) {
          throw new Error('Événement attendu.');
        }

        expect(await app.dispatcher.deliver(consumer, event)).toBe(true);
        expect(await app.dispatcher.deliver(consumer, event)).toBe(false);
        expect(await app.dispatcher.deliverPending()).toEqual({ delivered: 1 });
        expect(await app.dispatcher.deliverPending()).toEqual({ delivered: 0 });
        expect(reindexCounts(app)).toEqual({ [id]: 1 });
      } finally {
        app.close();
      }
    });
  });

  it('un consommateur en échec laisse l’événement en attente, repris ensuite', async () => {
    await withTempDirectory(async (directory) => {
      let failing = true;
      const app = openNoteApp(join(directory, 'notes.db'), (database) => {
        const index = searchIndexConsumer(database);
        const flaky: EventConsumer = {
          name: 'search-index',
          accepts: index.accepts,
          async handle(event) {
            await index.handle(event);
            if (failing) {
              throw new Error('panne fictive du consommateur');
            }
          },
        };
        return [flaky];
      });
      try {
        const id = await create(app, 'Marée');
        const [event] = app.dispatcher.pending();

        expect(await app.dispatcher.deliverPending()).toEqual({
          delivered: 0,
          failedEventId: event?.eventId,
        });
        // L'effet partiel du consommateur a été annulé avec sa transaction.
        expect(reindexCounts(app)).toEqual({});

        failing = false;
        expect(await app.dispatcher.deliverPending()).toEqual({ delivered: 1 });
        expect(reindexCounts(app)).toEqual({ [id]: 1 });
      } finally {
        app.close();
      }
    });
  });
});

describe('Réindexation ciblée (REQ-FUN-012.03)', () => {
  it('modifier une note : seul son index est invalidé et refait', async () => {
    await withTempDirectory(async (directory) => {
      const app = openNoteApp(join(directory, 'notes.db'));
      try {
        const ids = [
          await create(app, 'Lanterne'),
          await create(app, 'Brumes'),
          await create(app, 'Falaise'),
        ];
        await app.dispatcher.deliverPending();

        const [first, second, third] = ids;
        const renamed = await app.bus.dispatch(
          'note:rename',
          request({ id: second, title: 'Tempête' }),
        );
        expect(renamed.ok).toBe(true);
        expect(await app.dispatcher.deliverPending()).toEqual({ delivered: 1 });

        expect(reindexCounts(app)).toEqual({
          [String(first)]: 1,
          [String(second)]: 2,
          [String(third)]: 1,
        });
        expect(search(app, 'Tempête')).toBe(1);
        expect(search(app, 'Brumes')).toBe(0);
        expect(search(app, 'Lanterne')).toBe(1);
      } finally {
        app.close();
      }
    });
  });
});
