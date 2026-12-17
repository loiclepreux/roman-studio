import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { describe, expect, it } from 'vitest';

import { CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import { createRsBlock, type BlockNode } from '@roman-studio/shared';
import {
  findInManuscript,
  manuscriptsModule,
  type FindResult,
  type ManuscriptState,
} from '@roman-studio/writing';

import { openDatabase } from '../src/connection.ts';
import { SqliteIdempotencyStore } from '../src/idempotency.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { migrations } from '../src/schema/index.ts';
import { SqliteUnitOfWork } from '../src/unitOfWork.ts';
import { SqliteManuscriptStore } from '../src/writing.ts';
import { withTempDirectory } from './helpers.ts';

/**
 * Rechercher dans tout le roman sur la vraie base (L07.04 ;
 * REQ-FUN-033.01, CA-033.01) : index FTS5 puis vérification exacte.
 * Romans fictifs.
 */

const paragraph = (text: string): BlockNode => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
});

let counter = 0;
const nextId = (prefix: string) => {
  counter += 1;
  return `${prefix}-${counter.toString(16).padStart(12, '0')}`;
};

type Find = FindResult & { sequence: number };

async function withNovel(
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
function threeChapters() {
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

describe('Rechercher dans tout le roman (CA-033.01)', () => {
  it('trois chapitres indexés : la recherche exacte rend les occurrences attendues, dans l’ordre', async () => {
    await withNovel(async ({ publish, find }) => {
      const { ids, state } = threeChapters();
      await publish(state);

      const result = await find('phare');
      expect(
        result.occurrences.map((occurrence) => [
          occurrence.kind,
          occurrence.chapterId,
          occurrence.sceneId ?? null,
          occurrence.blockId ?? null,
          occurrence.nth,
          occurrence.match,
        ]),
      ).toEqual([
        ['chapterTitle', ids.c1, null, null, 0, 'Phare'],
        ['text', ids.c1, ids.s1, ids.b1, 0, 'phare'],
        ['text', ids.c1, ids.s1, ids.b1, 1, 'PHARE'],
        ['text', ids.c1, ids.s1, ids.b2, 0, 'phare'],
        ['sceneTitle', ids.c2, ids.s2, null, 0, 'phare'],
        ['note', ids.c2, ids.s2, ids.b3, 0, 'phare'],
        ['text', ids.c2, ids.s2, ids.b4, 0, 'Phare'],
        ['caption', ids.c3, ids.s4, ids.b5, 0, 'phare'],
      ]);
      expect(result).toMatchObject({ total: 8, scenes: 3, truncated: false, sequence: 2 });
      expect(result.occurrences[1]).toMatchObject({
        before: 'Le ',
        match: 'phare',
        // 40 caractères de contexte au plus, coupés entre deux mots.
        after: ' veille. Un PHARE, deux phares, le…',
      });
    });
  });

  it('accents, majuscules, apostrophes ; « Respecter majuscules et accents »', async () => {
    await withNovel(async ({ publish, find }) => {
      await publish(threeChapters().state);

      expect((await find('ile')).occurrences.map((occurrence) => occurrence.match)).toEqual([
        'Île',
      ]);
      expect((await find("phare a l'aube")).total).toBe(1);
      expect((await find('PHARE', true)).total).toBe(1);
      expect((await find('phare', true)).occurrences.map((o) => o.match)).toEqual([
        'phare',
        'phare',
        'phare',
        'phare',
        'phare',
      ]);
      expect((await find('pharaon phare')).total).toBe(0);
      expect((await find('introuvable')).total).toBe(0);
    });
  });

  it('l’index suit le texte : une modification est trouvée aussitôt, l’ancien texte ne l’est plus', async () => {
    await withNovel(async ({ publish, find }) => {
      const { ids, state } = threeChapters();
      await publish(state);
      const chapter = state.chapters[0];
      const scene = chapter?.scenes[0];

      if (chapter === undefined || scene === undefined) {
        throw new Error('fixture');
      }

      await publish({
        chapters: [
          {
            ...chapter,
            scenes: [
              {
                ...scene,
                blocks: [createRsBlock(ids.b1, paragraph('La lanterne fictive veille.'))],
              },
            ],
          },
        ],
      });

      expect((await find('lanterne')).total).toBe(1);
      expect((await find('veille')).occurrences.map((o) => o.blockId)).toEqual([ids.b1]);
      expect((await find('gardienne')).total).toBe(0);
    });
  });

  it('présélection par l’index = lecture complète, sur 300 recherches variées', async () => {
    await withNovel(async ({ publish, find, store, manuscriptId }) => {
      const words = [
        'île',
        'Île',
        'ile',
        'phare',
        'l’aube',
        "l'aube",
        'été',
        'ÉTÉ',
        'mer',
        'amer',
        'peut-être',
        'cœur',
        'Noël',
        '12',
        'à',
      ];
      const separators = [' ', ', ', '\u00a0', ' — ', '. ', '’', '-'];
      let seed = 7;
      const random = (n: number) => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed % n;
      };
      const sentence = () =>
        Array.from(
          { length: 12 },
          () => `${words[random(words.length)]}${separators[random(separators.length)]}`,
        ).join('');
      const state: ManuscriptState = {
        chapters: Array.from({ length: 3 }, (_, chapter) => ({
          id: randomUUID(),
          title: sentence().slice(0, 60),
          scenes: Array.from({ length: 3 }, (_unused, scene) => ({
            id: randomUUID(),
            title: `Scène ${String(chapter)}.${String(scene)}`,
            status: 'draft' as const,
            blocks: Array.from({ length: 20 }, () =>
              createRsBlock(randomUUID(), paragraph(sentence())),
            ),
          })),
        })),
      };
      await publish(state);
      const head = await store.head(manuscriptId);

      for (let index = 0; index < 300; index += 1) {
        const length = 1 + random(3);
        const query = Array.from({ length }, () => words[random(words.length)]).join(' ');
        const matchCase = random(2) === 0;
        const indexed = await find(query, matchCase);
        const full = findInManuscript(head.state, query, { matchCase });
        expect(indexed.total, query).toBe(full.total);
        expect(indexed.occurrences, query).toEqual(full.occurrences);
      }
    });
  }, 60_000);

  it('roman de 150 000 mots : réponse en moins d’une seconde', async () => {
    await withNovel(async ({ publish, find }) => {
      const vocabulary =
        'la mer le vent une île des falaises au loin brume gardienne lumière nuit'.split(' ');
      let word = 0;
      const sentence = (size: number) =>
        Array.from({ length: size }, () => vocabulary[(word += 5) % vocabulary.length]).join(' ');
      const state: ManuscriptState = {
        chapters: Array.from({ length: 30 }, (_, chapter) => ({
          id: randomUUID(),
          title: `Chapitre ${String(chapter + 1)}`,
          scenes: Array.from({ length: 5 }, (_unused, scene) => ({
            id: randomUUID(),
            title: `Scène ${String(scene + 1)}`,
            status: 'draft' as const,
            blocks: Array.from({ length: 50 }, (_block, index) =>
              createRsBlock(
                randomUUID(),
                paragraph(
                  `${sentence(19)}${chapter === 29 && scene === 4 && index === 49 ? ' phare' : ' fin'}.`,
                ),
              ),
            ),
          })),
        })),
      };
      await publish(state);

      const started = performance.now();
      const rare = await find('phare');
      const elapsed = performance.now() - started;
      expect(rare.total).toBe(1);
      expect(elapsed).toBeLessThan(1000);

      const startedCommon = performance.now();
      const common = await find('mer');
      const elapsedCommon = performance.now() - startedCommon;
      process.stderr.write(
        `Recherche : rare ${elapsed.toFixed(0)} ms, fréquente ${elapsedCommon.toFixed(0)} ms\n`,
      );
      expect(elapsedCommon).toBeLessThan(1000);
      expect(common.truncated).toBe(true);
      expect(common.occurrences).toHaveLength(1000);
      expect(common.total).toBeGreaterThan(1000);
    });
  }, 120_000);

  it('recherche sans lettre ni chiffre refusée ; roman à la corbeille refusé', async () => {
    await withNovel(async ({ invoke, manuscriptId }) => {
      expect(await invoke('manuscripts:find', { manuscriptId, query: '?!' })).toMatchObject({
        ok: false,
        error: { code: 'INVALID', message: 'Tapez au moins une lettre ou un chiffre.' },
      });
      expect(await invoke('manuscripts:find', { manuscriptId, query: '   ' })).toMatchObject({
        ok: false,
        error: { code: 'INVALID' },
      });
      await invoke('manuscripts:trashNovel', { manuscriptId, trashed: true });
      expect(await invoke('manuscripts:find', { manuscriptId, query: 'phare' })).toMatchObject({
        ok: false,
        error: { code: 'CONFLICT' },
      });
    });
  });
});
