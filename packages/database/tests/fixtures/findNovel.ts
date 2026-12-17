import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import { createRsBlock, type BlockNode } from '@roman-studio/shared';
import { manuscriptsModule, type FindResult, type ManuscriptState } from '@roman-studio/writing';

import { openDatabase } from '../../src/connection.ts';
import { SqliteIdempotencyStore } from '../../src/idempotency.ts';
import { migrateDatabase } from '../../src/migrations.ts';
import { migrations } from '../../src/schema/index.ts';
import { SqliteUnitOfWork } from '../../src/unitOfWork.ts';
import { SqliteManuscriptStore } from '../../src/writing.ts';
import { withTempDirectory } from '../helpers.ts';

/**
 * Roman fictif sur une vraie base, pour la recherche (L07.04) et le
 * remplacement (L07.05) : bus de commandes, publication directe d'un état.
 */

export const paragraph = (text: string): BlockNode => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
});

let counter = 0;
const nextId = (prefix: string) => {
  counter += 1;
  return `${prefix}-${counter.toString(16).padStart(12, '0')}`;
};

export type Find = FindResult & { sequence: number };

export async function withNovel(
  work: (context: {
    database: DatabaseSync;
    store: SqliteManuscriptStore;
    manuscriptId: string;
    publish: (state: ManuscriptState) => Promise<void>;
    find: (query: string, matchCase?: boolean) => Promise<Find>;
    invoke: (command: string, payload: unknown, expectedRevision?: number) => Promise<unknown>;
  }) => Promise<void>,
) {
  await withTempDirectory(async (directory) => {
    const database = openDatabase(join(directory, 'roman-studio.db'));

    try {
      migrateDatabase(database, migrations);
      const store = new SqliteManuscriptStore(database);
      const registry = new ModuleRegistry();
      registry.register(manuscriptsModule(store));
      const bus = new CommandBus(registry, {
        idempotency: new SqliteIdempotencyStore(database),
        journal: new MemoryJournal(),
        unitOfWork: new SqliteUnitOfWork(database),
      });
      const invoke = (command: string, payload: unknown, expectedRevision?: number) =>
        bus.dispatch(command, {
          requestId: nextId('11111111-1111-4111-8111'),
          commandId: nextId('22222222-2222-4222-8222'),
          ...(expectedRevision === undefined ? {} : { expectedRevision }),
          payload,
        });
      const created = (await invoke('manuscripts:createNovel', { title: 'Roman fictif' })) as {
        data: { manuscriptId: string };
      };
      const { manuscriptId } = created.data;
      let sequence = 1;

      await work({
        database,
        store,
        manuscriptId,
        invoke,
        async publish(state) {
          // Révision publiée lue à chaque fois : un remplacement a pu en créer une.
          sequence = (await store.head(manuscriptId)).revision.sequence;
          database.exec('BEGIN');
          const { revision } = await store.commit({
            manuscriptId,
            expectedSequence: sequence,
            kind: 'edit',
            commandId: undefined,
            message: 'Essai',
            state,
            now: '2026-12-17T10:00:00.000Z',
          });
          database.exec('COMMIT');
          sequence = revision.sequence;
        },
        async find(query, matchCase) {
          const response = (await invoke('manuscripts:find', {
            manuscriptId,
            query,
            ...(matchCase === undefined ? {} : { matchCase }),
          })) as { ok: boolean; data: Find; error?: unknown };

          if (!response.ok) {
            throw new Error(JSON.stringify(response.error));
          }

          return response.data;
        },
      });
    } finally {
      database.close();
    }
  });
}

/** Trois chapitres fictifs : « phare » à des endroits connus, et des pièges. */
export function threeChapters() {
  const ids = {
    c1: randomUUID(),
    c2: randomUUID(),
    c3: randomUUID(),
    s1: randomUUID(),
    s2: randomUUID(),
    s3: randomUUID(),
    s4: randomUUID(),
    b1: randomUUID(),
    b2: randomUUID(),
    b3: randomUUID(),
    b4: randomUUID(),
    b5: randomUUID(),
    b6: randomUUID(),
    b7: randomUUID(),
  };
  const state: ManuscriptState = {
    chapters: [
      {
        id: ids.c1,
        title: 'Le Phare',
        scenes: [
          {
            id: ids.s1,
            title: 'Arrivée',
            status: 'draft',
            blocks: [
              createRsBlock(
                ids.b1,
                paragraph('Le phare veille. Un PHARE, deux phares, le pharaon.'),
              ),
              createRsBlock(ids.b2, paragraph('La gardienne monte au phare à l’aube.')),
            ],
          },
        ],
      },
      {
        id: ids.c2,
        title: 'La tempête',
        locked: true,
        scenes: [
          {
            id: ids.s2,
            title: 'Nuit au phare',
            status: 'draft',
            blocks: [
              createRsBlock(ids.b3, {
                type: 'paragraph',
                content: [
                  { type: 'text', text: 'Aucune lumière' },
                  {
                    type: 'note',
                    attrs: { kind: 'footnote' },
                    content: [paragraph('Le phare est éteint.') as never],
                  },
                  { type: 'text', text: ' ce soir.' },
                ],
              } as BlockNode),
              createRsBlock(ids.b4, {
                type: 'table',
                content: [
                  {
                    type: 'tableRow',
                    content: [
                      { type: 'tableCell', content: [paragraph('Phare')] },
                      { type: 'tableCell', content: [paragraph('Île')] },
                    ],
                  },
                ],
              } as BlockNode),
            ],
          },
          { id: ids.s3, title: 'Calme', status: 'draft', blocks: [] },
        ],
      },
      {
        id: ids.c3,
        title: 'Retour',
        scenes: [
          {
            id: ids.s4,
            title: 'Matin',
            status: 'draft',
            blocks: [
              createRsBlock(ids.b5, {
                type: 'image',
                attrs: {
                  asset: 'a'.repeat(64),
                  alt: 'Image fictive',
                  caption: 'Le phare au matin',
                },
              }),
              createRsBlock(ids.b6, { type: 'sceneBreak' }),
              createRsBlock(ids.b7, paragraph('Rien ici, sinon un pharmacien.')),
            ],
          },
        ],
      },
    ],
  };
  return { ids, state };
}
