import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { describe, expect, it } from 'vitest';

import { CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import { manuscriptsModule, type ManuscriptSnapshot } from '@roman-studio/writing';

import { openDatabase } from '../src/connection.ts';
import { SqliteIdempotencyStore } from '../src/idempotency.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { migrations } from '../src/schema/index.ts';
import { SqliteUnitOfWork } from '../src/unitOfWork.ts';
import { SqliteManuscriptStore } from '../src/writing.ts';
import { withTempDirectory } from './helpers.ts';

/** Vie des ouvrages sur la vraie base (L06.01 ; REQ-FUN-025.01 à 025.04). Données fictives. */

let counter = 0;
const nextId = (prefix: string) => {
  counter += 1;
  return `${prefix}-${counter.toString(16).padStart(12, '0')}`;
};

/** Tables du roman et de son historique, comptées par projet. */
const COUNTED = [
  'entities',
  'manuscripts',
  'chapters',
  'scenes',
  'blocks',
  'revisions',
  'block_versions',
  'scene_manifests',
];

async function withWorks(
  work: (context: {
    database: DatabaseSync;
    invoke: (command: string, payload: unknown, expectedRevision?: number) => Promise<unknown>;
    data: <T>(promise: Promise<unknown>) => Promise<T>;
    novelWithText: (title: string) => Promise<{ manuscriptId: string; projectId: string }>;
    rows: (projectId: string) => number[];
  }) => Promise<void>,
) {
  await withTempDirectory(async (directory) => {
    const database = openDatabase(join(directory, 'roman-studio.db'));

    try {
      migrateDatabase(database, migrations);
      const registry = new ModuleRegistry();
      registry.register(manuscriptsModule(new SqliteManuscriptStore(database)));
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

      await work({
        database,
        invoke,
        data,
        async novelWithText(title) {
          const created = await data<{ manuscriptId: string; projectId: string }>(
            invoke('manuscripts:createNovel', { title }),
          );
          const chapterId = nextId('aaaaaaaa-aaaa-4aaa-8aaa');
          const sceneId = nextId('bbbbbbbb-bbbb-4bbb-8bbb');
          await data(
            invoke(
              'manuscripts:change',
              {
                manuscriptId: created.manuscriptId,
                changes: [
                  { op: 'addChapter', chapterId, title: 'Chapitre 1' },
                  { op: 'addScene', chapterId, sceneId, title: 'Scène 1' },
                  {
                    op: 'insertBlock',
                    sceneId,
                    blockId: nextId('cccccccc-cccc-4ccc-8ccc'),
                    node: {
                      type: 'paragraph',
                      content: [{ type: 'text', text: `Texte de ${title}.` }],
                    },
                  },
                ],
              },
              1,
            ),
          );
          return created;
        },
        rows: (projectId) =>
          COUNTED.map((table) =>
            Number(
              database
                .prepare(`SELECT count(*) AS n FROM ${table} WHERE project_id = ?`)
                .get(projectId)?.['n'],
            ),
          ),
      });
    } finally {
      database.close();
    }
  });
}

describe('Vie des ouvrages sur la base (L06.01)', () => {
  it('migration 10 : base de L05 migrée, ouvrages existants en « roman », synopsis vide', async () => {
    await withTempDirectory((directory) => {
      const database = openDatabase(join(directory, 'roman-studio.db'));

      try {
        migrateDatabase(database, migrations.slice(0, 9));
        database
          .prepare('INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)')
          .run(
            'eeeeeeee-eeee-4eee-8eee-000000000001',
            'Ancien fictif',
            '2026-12-15T10:00:00.000Z',
            '2026-12-15T10:00:00.000Z',
          );
        migrateDatabase(database, migrations);
        expect(database.prepare('SELECT archived_at FROM projects').get()).toEqual({
          archived_at: null,
        });
      } finally {
        database.close();
      }

      return Promise.resolve();
    });
  });

  it('dupliquer puis archiver : identifiants distincts, original intact', async () => {
    await withWorks(async ({ invoke, data, novelWithText, rows }) => {
      const original = await novelWithText('Original fictif');
      const copy = await data<{ manuscriptId: string; projectId: string }>(
        invoke('manuscripts:duplicateNovel', { manuscriptId: original.manuscriptId }),
      );
      const read = (manuscriptId: string) =>
        data<ManuscriptSnapshot>(invoke('manuscripts:read', { manuscriptId }));
      const [a, b] = [await read(original.manuscriptId), await read(copy.manuscriptId)];

      expect(b.state.chapters[0]?.scenes[0]?.blocks[0]?.node).toEqual(
        a.state.chapters[0]?.scenes[0]?.blocks[0]?.node,
      );
      expect(b.state.chapters[0]?.scenes[0]?.blocks[0]?.id).not.toBe(
        a.state.chapters[0]?.scenes[0]?.blocks[0]?.id,
      );
      expect(rows(copy.projectId)).toEqual([4, 1, 1, 1, 1, 2, 1, 1]);

      await data(
        invoke('manuscripts:archiveNovel', { manuscriptId: original.manuscriptId, archived: true }),
      );
      expect(
        (
          await data<{ novels: { title: string }[] }>(
            invoke('manuscripts:library', { view: 'archives' }),
          )
        ).novels.map((novel) => novel.title),
      ).toEqual(['Original fictif']);
      expect(await read(original.manuscriptId)).toEqual(a);
    });
  });

  it('suppression définitive : tout le projet effacé, rien des autres ; base cohérente', async () => {
    await withWorks(async ({ database, invoke, data, novelWithText, rows }) => {
      const kept = await novelWithText('Roman gardé');
      const doomed = await novelWithText('Roman supprimé');
      const keptBefore = rows(kept.projectId);

      await data(
        invoke('manuscripts:trashNovel', { manuscriptId: doomed.manuscriptId, trashed: true }),
      );

      // Annulée (titre inexact) : rien n'est effacé.
      expect(
        await invoke('manuscripts:purgeNovel', {
          manuscriptId: doomed.manuscriptId,
          confirmTitle: 'Roman',
        }),
      ).toMatchObject({ ok: false, error: { code: 'INVALID' } });
      expect(rows(doomed.projectId).every((count) => count > 0)).toBe(true);

      await data(
        invoke('manuscripts:purgeNovel', {
          manuscriptId: doomed.manuscriptId,
          confirmTitle: 'Roman supprimé',
        }),
      );

      expect(rows(doomed.projectId)).toEqual(COUNTED.map(() => 0));
      expect(
        database.prepare('SELECT count(*) AS n FROM projects WHERE id = ?').get(doomed.projectId),
      ).toEqual({ n: 0 });
      expect(
        database
          .prepare('SELECT count(*) AS n FROM search_index WHERE project_id = ?')
          .get(doomed.projectId),
      ).toEqual({ n: 0 });
      expect(database.prepare('SELECT count(*) AS n FROM project_purges').get()).toEqual({ n: 0 });
      expect(rows(kept.projectId)).toEqual(keptBefore);
      expect(database.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
      expect(database.prepare('PRAGMA integrity_check').get()).toEqual({ integrity_check: 'ok' });
    });
  });

  it('hors suppression confirmée, la base refuse toujours d’effacer l’historique', async () => {
    await withWorks(async ({ database, invoke, data, novelWithText }) => {
      const novel = await novelWithText('Roman protégé');
      await data(
        invoke('manuscripts:trashNovel', { manuscriptId: novel.manuscriptId, trashed: true }),
      );

      for (const table of ['revisions', 'block_versions', 'scene_manifests', 'revision_chapters']) {
        expect(() =>
          database.prepare(`DELETE FROM ${table} WHERE manuscript_id = ?`).run(novel.manuscriptId),
        ).toThrow(/RS_IMMUTABLE/u);
      }
    });
  });
});
