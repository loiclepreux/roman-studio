import { createHash } from 'node:crypto';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { describe, expect, it } from 'vitest';

import { CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import {
  annotationsModule,
  manuscriptsModule,
  type AnnotationEvent,
  type AnnotationRecord,
  type CommentRecord,
  type NoteRecord,
} from '@roman-studio/writing';

import { SqliteAnnotationStore } from '../src/annotations.ts';
import { openDatabase } from '../src/connection.ts';
import { SqliteIdempotencyStore } from '../src/idempotency.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { migrations } from '../src/schema/index.ts';
import { SqliteUnitOfWork } from '../src/unitOfWork.ts';
import { SqliteManuscriptStore } from '../src/writing.ts';
import { withTempDirectory } from './helpers.ts';

/**
 * Commandes des notes privées et commentaires sur la vraie base (L12.04 ;
 * REQ-FUN-032.01 à 032.04, 028.04 ; description L12, §§ 6.3, 7). Données
 * fictives.
 */

let counter = 0;
const nextId = (prefix: string) => {
  counter += 1;
  return `${prefix}-${counter.toString(16).padStart(12, '0')}`;
};

const TEXT = 'Le matin, Élodie ouvrit la porte. Le ciel était bleu.';
const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });
const sha256 = (value: string) => createHash('sha256').update(value, 'utf8').digest('hex');

interface Novel {
  manuscriptId: string;
  chapterId: string;
  sceneId: string;
  blockId: string;
  other: string;
  sequence: number;
}

interface Context {
  database: DatabaseSync;
  store: SqliteAnnotationStore;
  invoke: (command: string, payload: unknown, expectedRevision?: number) => Promise<unknown>;
  data: <T>(promise: Promise<unknown>) => Promise<T>;
  failure: (promise: Promise<unknown>) => Promise<{ code: string; message: string }>;
  novel: () => Promise<Novel>;
  comment: (novel: Novel, quote: string, body?: string) => Promise<CommentRecord>;
  list: (manuscriptId: string) => Promise<AnnotationRecord[]>;
  change: (novel: Novel, changes: unknown[], anchors?: unknown[]) => Promise<void>;
}

async function withCommands(work: (context: Context) => Promise<void>) {
  await withTempDirectory(async (directory) => {
    const database = openDatabase(join(directory, 'roman-studio.db'));

    try {
      migrateDatabase(database, migrations);
      const manuscripts = new SqliteManuscriptStore(database);
      const store = new SqliteAnnotationStore(database);
      const registry = new ModuleRegistry();
      registry.register(manuscriptsModule(manuscripts, { annotations: store }));
      registry.register(annotationsModule(store, manuscripts));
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
      const data = async <T>(promise: Promise<unknown>) => {
        const response = (await promise) as { ok: boolean; data?: T; error?: unknown };

        if (!response.ok) {
          throw new Error(`échec inattendu : ${JSON.stringify(response.error)}`);
        }

        return response.data as T;
      };
      const failure = async (promise: Promise<unknown>) => {
        const response = (await promise) as {
          ok: boolean;
          error?: { code: string; message: string };
        };

        if (response.ok || response.error === undefined) {
          throw new Error('réussite inattendue');
        }

        return response.error;
      };

      const change = async (novel: Novel, changes: unknown[], anchors?: unknown[]) => {
        await data(
          invoke(
            'manuscripts:change',
            {
              manuscriptId: novel.manuscriptId,
              changes,
              ...(anchors === undefined ? {} : { anchors }),
            },
            novel.sequence,
          ),
        );
        novel.sequence += 1;
      };

      await work({
        database,
        store,
        invoke,
        data,
        failure,
        async novel() {
          const { manuscriptId } = await data<{ manuscriptId: string }>(
            invoke('manuscripts:createNovel', { title: 'Le Phare fictif' }),
          );
          const novel: Novel = {
            manuscriptId,
            chapterId: nextId('aaaaaaaa-aaaa-4aaa-8aaa'),
            sceneId: nextId('bbbbbbbb-bbbb-4bbb-8bbb'),
            blockId: nextId('cccccccc-cccc-4ccc-8ccc'),
            other: nextId('cccccccc-cccc-4ccc-8ccc'),
            sequence: 1,
          };
          await change(novel, [
            { op: 'addChapter', chapterId: novel.chapterId, title: 'Chapitre 1' },
            {
              op: 'addScene',
              chapterId: novel.chapterId,
              sceneId: novel.sceneId,
              title: 'Scène 1',
            },
            {
              op: 'insertBlock',
              sceneId: novel.sceneId,
              blockId: novel.blockId,
              node: paragraph(TEXT),
            },
            {
              op: 'insertBlock',
              sceneId: novel.sceneId,
              blockId: novel.other,
              node: paragraph('Marc attendait près du puits. Le ciel était bleu.'),
            },
          ]);
          return novel;
        },
        async comment(novel, quote, body = 'Commentaire fictif.') {
          const from = TEXT.indexOf(quote);
          const { annotation } = await data<{ annotation: CommentRecord }>(
            invoke('annotations:createComment', {
              manuscriptId: novel.manuscriptId,
              blockId: novel.blockId,
              from,
              to: from + quote.length,
              quote,
              body,
            }),
          );
          return annotation;
        },
        async list(manuscriptId) {
          return (
            await data<{ annotations: AnnotationRecord[] }>(
              invoke('annotations:list', { manuscriptId }),
            )
          ).annotations;
        },
        change,
      });
    } finally {
      database.close();
    }
  });
}

const actions = (events: readonly AnnotationEvent[]) => events.map((event) => event.action);

describe('Créer (REQ-FUN-032.01, 032.02)', () => {
  it('note privée sur une scène ; scène inconnue refusée', async () => {
    await withCommands(async ({ data, invoke, failure, novel, list }) => {
      const n = await novel();
      const { annotation } = await data<{ annotation: NoteRecord }>(
        invoke('annotations:createNote', {
          manuscriptId: n.manuscriptId,
          sceneId: n.sceneId,
          body: 'Revoir la météo.',
        }),
      );

      expect(annotation).toMatchObject({ kind: 'note', sceneId: n.sceneId, author: 'Auteur' });
      expect(await list(n.manuscriptId)).toEqual([annotation]);
      expect(
        await failure(
          invoke('annotations:createNote', {
            manuscriptId: n.manuscriptId,
            sceneId: nextId('bbbbbbbb-bbbb-4bbb-8bbb'),
            body: 'x',
          }),
        ),
      ).toMatchObject({ code: 'NOT_FOUND' });
    });
  });

  it('commentaire : passage vérifié dans la révision publiée ; contexte et empreinte calculés', async () => {
    await withCommands(async ({ invoke, failure, novel, comment }) => {
      const n = await novel();
      const created = await comment(n, 'ouvrit la porte');

      expect(created).toMatchObject({
        kind: 'comment',
        status: 'open',
        anchor: {
          blockId: n.blockId,
          from: 17,
          to: 32,
          quote: 'ouvrit la porte',
          prefix: 'Le matin, Élodie ',
          suffix: '. Le ciel était bleu.',
          quoteHash: sha256('ouvrit la porte'),
          state: 'attached',
        },
      });

      for (const passage of [
        { blockId: n.blockId, from: 17, to: 32, quote: 'ferma la porte!' },
        { blockId: nextId('cccccccc-cccc-4ccc-8ccc'), from: 0, to: 2, quote: 'Le' },
      ]) {
        expect(
          await failure(
            invoke('annotations:createComment', {
              manuscriptId: n.manuscriptId,
              ...passage,
              body: '',
            }),
          ),
        ).toMatchObject({ code: 'CONFLICT' });
      }
    });
  });

  it('chapitre verrouillé : annoter reste possible (point E) ; corbeille : refusé', async () => {
    await withCommands(async ({ data, invoke, failure, novel, comment, change }) => {
      const n = await novel();
      await change(n, [{ op: 'setChapterLock', chapterId: n.chapterId, locked: true }]);
      expect((await comment(n, 'ouvrit la porte')).status).toBe('open');

      await data(invoke('manuscripts:trashNovel', { manuscriptId: n.manuscriptId, trashed: true }));
      expect(
        await failure(
          invoke('annotations:createNote', {
            manuscriptId: n.manuscriptId,
            sceneId: n.sceneId,
            body: 'x',
          }),
        ),
      ).toMatchObject({ code: 'CONFLICT' });
    });
  });
});

describe('Statuts, texte, suppression (REQ-FUN-032.03)', () => {
  it('résoudre puis rouvrir ; modifier ; supprimer définitivement', async () => {
    await withCommands(async ({ data, invoke, failure, novel, comment, list }) => {
      const n = await novel();
      const created = await comment(n, 'ouvrit la porte');
      const annotationId = created.id;

      await data(invoke('annotations:setStatus', { annotationId, status: 'resolved' }));
      expect(
        await failure(invoke('annotations:setStatus', { annotationId, status: 'resolved' })),
      ).toMatchObject({ code: 'CONFLICT' });
      await data(invoke('annotations:setStatus', { annotationId, status: 'open' }));
      await data(invoke('annotations:edit', { annotationId, body: 'Trop rapide ?' }));

      const { events } = await data<{ events: AnnotationEvent[] }>(
        invoke('annotations:events', { annotationId }),
      );
      expect(actions(events)).toEqual(['created', 'resolved', 'reopened', 'edited']);

      await data(invoke('annotations:delete', { annotationId }));
      expect(await list(n.manuscriptId)).toEqual([]);
    });
  });
});

describe('Positions enregistrées avec le texte (REQ-FUN-028.04 ; § 7.2)', () => {
  it('l’éditeur publie le nouveau passage : même révision que le texte', async () => {
    await withCommands(async ({ database, store, novel, comment, change }) => {
      const n = await novel();
      const created = await comment(n, 'ouvrit la porte');
      const moved = `Hier. ${TEXT}`;

      await change(
        n,
        [{ op: 'setBlock', blockId: n.blockId, node: paragraph(moved) }],
        [
          {
            id: created.id,
            blockId: n.blockId,
            from: 23,
            to: 38,
            quote: 'ouvrit la porte',
            state: 'attached',
          },
        ],
      );

      const head = database
        .prepare('SELECT id FROM revisions WHERE manuscript_id = ? ORDER BY sequence DESC LIMIT 1')
        .get(n.manuscriptId);
      expect(store.get(created.id)).toMatchObject({
        anchor: { from: 23, to: 38, state: 'attached', revisionId: head?.['id'] },
      });
    });
  });

  it('« attachée » publiée sans la citation à cette place : enregistrée « texte modifié »', async () => {
    await withCommands(async ({ store, novel, comment, change }) => {
      const n = await novel();
      const created = await comment(n, 'ouvrit la porte');

      await change(
        n,
        [{ op: 'setBlock', blockId: n.blockId, node: paragraph(TEXT.replace('porte', 'fenêtre')) }],
        [
          {
            id: created.id,
            blockId: n.blockId,
            from: 17,
            to: 34,
            quote: 'ouvrit la porte',
            state: 'attached',
          },
        ],
      );
      expect(store.get(created.id)).toMatchObject({ anchor: { state: 'stale', from: 17, to: 34 } });
      expect(actions(store.events(created.id))).toEqual(['created', 'anchor']);
    });
  });

  it('enregistrement refusé (révision périmée) : ancres inchangées', async () => {
    await withCommands(async ({ invoke, failure, store, novel, comment }) => {
      const n = await novel();
      const created = await comment(n, 'ouvrit la porte');

      expect(
        await failure(
          invoke(
            'manuscripts:change',
            {
              manuscriptId: n.manuscriptId,
              changes: [{ op: 'setBlock', blockId: n.blockId, node: paragraph(`Hier. ${TEXT}`) }],
              anchors: [
                {
                  id: created.id,
                  blockId: n.blockId,
                  from: 23,
                  to: 38,
                  quote: 'ouvrit la porte',
                  state: 'attached',
                },
              ],
            },
            n.sequence - 1,
          ),
        ),
      ).toMatchObject({ code: 'CONFLICT' });
      expect(store.get(created.id)).toEqual(created);
    });
  });

  it('ancre d’un commentaire supprimé entre-temps : ignorée, le texte est enregistré', async () => {
    await withCommands(async ({ data, invoke, novel, comment, change, database }) => {
      const n = await novel();
      const created = await comment(n, 'ouvrit la porte');
      await data(invoke('annotations:delete', { annotationId: created.id }));

      await change(
        n,
        [{ op: 'setBlock', blockId: n.blockId, node: paragraph(`Hier. ${TEXT}`) }],
        [
          {
            id: created.id,
            blockId: n.blockId,
            from: 23,
            to: 38,
            quote: 'ouvrit la porte',
            state: 'attached',
          },
        ],
      );
      expect(
        database
          .prepare('SELECT COUNT(*) AS n FROM revisions WHERE manuscript_id = ?')
          .get(n.manuscriptId),
      ).toEqual({ n: 3 });
    });
  });
});

describe('Modifications hors de l’éditeur (§ 7.3)', () => {
  it('texte changé à cette place : texte modifié ; bloc supprimé : orphelin ; jamais rattaché ailleurs', async () => {
    await withCommands(async ({ store, novel, comment, change }) => {
      const n = await novel();
      const sky = await comment(n, 'Le ciel était bleu');
      const door = await comment(n, 'ouvrit la porte');

      await change(n, [{ op: 'setBlock', blockId: n.blockId, node: paragraph(`Puis. ${TEXT}`) }]);
      expect(store.get(sky.id)).toMatchObject({ anchor: { state: 'stale' } });

      await change(n, [{ op: 'removeBlock', blockId: n.blockId }]);
      expect(store.get(door.id)).toMatchObject({
        anchor: { state: 'orphaned', blockId: n.blockId },
      });
      expect(store.get(sky.id)).toMatchObject({ anchor: { state: 'orphaned' } });
    });
  });

  it('« Remplacer » dans le passage : texte modifié ; restaurer la version : attaché de nouveau', async () => {
    await withCommands(async ({ data, invoke, store, novel, comment }) => {
      const n = await novel();
      const created = await comment(n, 'Le ciel était bleu');
      const before = n.sequence;
      const { occurrences } = await data<{ occurrences: { id: string; blockId: string }[] }>(
        invoke('manuscripts:find', { manuscriptId: n.manuscriptId, query: 'bleu' }),
      );
      const mine = occurrences.filter((occurrence) => occurrence.blockId === n.blockId);

      await data(
        invoke(
          'manuscripts:replace',
          {
            manuscriptId: n.manuscriptId,
            query: 'bleu',
            replacement: 'gris',
            occurrenceIds: mine.map((occurrence) => occurrence.id),
          },
          n.sequence,
        ),
      );
      n.sequence += 1;
      expect(store.get(created.id)).toMatchObject({ anchor: { state: 'stale' } });

      await data(
        invoke(
          'manuscripts:restore',
          { manuscriptId: n.manuscriptId, sequence: before },
          n.sequence,
        ),
      );
      expect(store.get(created.id)).toMatchObject({ anchor: { state: 'attached' } });
      expect(actions(store.events(created.id))).toEqual(['created', 'anchor', 'anchor']);
    });
  });

  it('orphelin : un texte identique revenu à sa place ne le rattache pas seul', async () => {
    await withCommands(async ({ store, novel, comment, change }) => {
      const n = await novel();
      const created = await comment(n, 'ouvrit la porte');
      await change(
        n,
        [{ op: 'setBlock', blockId: n.blockId, node: paragraph('Le matin.') }],
        [
          {
            id: created.id,
            blockId: n.blockId,
            from: 17,
            to: 32,
            quote: 'ouvrit la porte',
            state: 'orphaned',
          },
        ],
      );
      await change(n, [{ op: 'setBlock', blockId: n.blockId, node: paragraph(TEXT) }]);
      expect(store.get(created.id)).toMatchObject({ anchor: { state: 'orphaned' } });
    });
  });
});

describe('Réattachement par l’auteur (REQ-FUN-032.04)', () => {
  it('orphelin, puis « Rattacher à la sélection » ; texte modifié, puis « Garder le nouveau texte »', async () => {
    await withCommands(async ({ data, invoke, store, novel, comment, change }) => {
      const n = await novel();
      const created = await comment(n, 'ouvrit la porte');
      await change(n, [
        { op: 'setBlock', blockId: n.blockId, node: paragraph('Le matin, Élodie sortit.') },
      ]);
      expect(store.get(created.id).kind === 'comment' && store.get(created.id)).toMatchObject({
        anchor: { state: 'stale' },
      });

      const { annotation } = await data<{ annotation: CommentRecord }>(
        invoke('annotations:reattach', {
          annotationId: created.id,
          blockId: n.blockId,
          from: 17,
          to: 23,
          quote: 'sortit',
          reason: 'quote_accepted',
        }),
      );
      expect(annotation.anchor).toMatchObject({
        quote: 'sortit',
        state: 'attached',
        prefix: 'Le matin, Élodie ',
      });

      await data(
        invoke('annotations:reattach', {
          annotationId: created.id,
          blockId: n.other,
          from: 0,
          to: 4,
          quote: 'Marc',
          reason: 'reattached',
        }),
      );
      expect(actions(store.events(created.id))).toEqual([
        'created',
        'anchor',
        'quote_accepted',
        'reattached',
      ]);
    });
  });

  it('note d’une scène supprimée rattachée à une autre scène (point F)', async () => {
    await withCommands(async ({ data, invoke, novel, change, store }) => {
      const n = await novel();
      const { annotation } = await data<{ annotation: NoteRecord }>(
        invoke('annotations:createNote', {
          manuscriptId: n.manuscriptId,
          sceneId: n.sceneId,
          body: 'Idée',
        }),
      );
      const second = nextId('bbbbbbbb-bbbb-4bbb-8bbb');
      await change(n, [
        { op: 'addScene', chapterId: n.chapterId, sceneId: second, title: 'Scène 2' },
        { op: 'removeScene', sceneId: n.sceneId },
      ]);
      expect(store.get(annotation.id)).toMatchObject({ sceneId: n.sceneId });

      await data(invoke('annotations:moveNote', { annotationId: annotation.id, sceneId: second }));
      expect(store.get(annotation.id)).toMatchObject({ sceneId: second });
    });
  });
});

describe('Roman dupliqué (§ 7.4)', () => {
  it('notes et commentaires copiés sur les nouveaux identifiants, statut gardé ; original intact', async () => {
    await withCommands(async ({ data, invoke, novel, comment, list }) => {
      const n = await novel();
      await data(
        invoke('annotations:createNote', {
          manuscriptId: n.manuscriptId,
          sceneId: n.sceneId,
          body: 'Idée',
        }),
      );
      const created = await comment(n, 'ouvrit la porte', 'À revoir');
      await data(invoke('annotations:setStatus', { annotationId: created.id, status: 'resolved' }));
      const original = await list(n.manuscriptId);

      const { manuscriptId } = await data<{ manuscriptId: string }>(
        invoke('manuscripts:duplicateNovel', { manuscriptId: n.manuscriptId }),
      );
      const { state } = await data<{
        state: { chapters: { scenes: { id: string; blocks: { id: string }[] }[] }[] };
      }>(invoke('manuscripts:read', { manuscriptId }));
      const scene = state.chapters[0]?.scenes[0];
      const copies = await list(manuscriptId);

      expect(copies).toEqual([
        expect.objectContaining({ kind: 'note', body: 'Idée', sceneId: scene?.id }),
        expect.objectContaining({
          kind: 'comment',
          body: 'À revoir',
          status: 'resolved',
          anchor: expect.objectContaining({ blockId: scene?.blocks[0]?.id, from: 17, to: 32 }),
        }),
      ]);
      expect(await list(n.manuscriptId)).toEqual(original);
    });
  });
});
