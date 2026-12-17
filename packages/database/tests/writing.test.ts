import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { describe, expect, it } from 'vitest';

import { CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import { blockPlainText } from '@roman-studio/shared';
import {
  applyChanges,
  EMPTY_MANUSCRIPT,
  manuscriptsModule,
  type ManuscriptSnapshot,
} from '@roman-studio/writing';

import { openDatabase } from '../src/connection.ts';
import { SqliteIdempotencyStore } from '../src/idempotency.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { migrations } from '../src/schema/index.ts';
import { SqliteUnitOfWork } from '../src/unitOfWork.ts';
import { SqliteManuscriptStore, toFtsQuery } from '../src/writing.ts';
import { withTempDirectory } from './helpers.ts';

const ids = (prefix: string, count: number) =>
  Array.from(
    { length: count },
    (_, index) => `${prefix}-${(index + 1).toString(16).padStart(12, '0')}`,
  );

const [CHAPTER = '', CHAPTER_2 = ''] = ids('aaaaaaaa-aaaa-4aaa-8aaa', 2);
const SCENES = ids('bbbbbbbb-bbbb-4bbb-8bbb', 3);
const BLOCKS = ids('cccccccc-cccc-4ccc-8ccc', 6);

const paragraph = (text: string) => ({
  type: 'paragraph' as const,
  content: [{ type: 'text' as const, text }],
});

let counter = 0;
const nextId = (prefix: string) => {
  counter += 1;
  return `${prefix}-${counter.toString(16).padStart(12, '0')}`;
};

async function withWorkspace(
  work: (context: {
    database: DatabaseSync;
    path: string;
    invoke: (
      command: string,
      payload: unknown,
      expectedRevision?: number,
      commandId?: string,
    ) => Promise<unknown>;
    data: <T>(promise: Promise<unknown>) => Promise<T>;
    count: (table: string) => number;
  }) => Promise<void>,
): Promise<void> {
  await withTempDirectory(async (directory) => {
    const path = join(directory, 'Roman Studio', 'roman-studio.db');
    const database = openDatabase(path);

    try {
      migrateDatabase(database, migrations);
      const registry = new ModuleRegistry();
      registry.register(manuscriptsModule(new SqliteManuscriptStore(database)));
      const bus = new CommandBus(registry, {
        idempotency: new SqliteIdempotencyStore(database),
        journal: new MemoryJournal(),
        unitOfWork: new SqliteUnitOfWork(database),
      });

      await work({
        database,
        path,
        invoke: (command, payload, expectedRevision, commandId) =>
          bus.dispatch(command, {
            requestId: nextId('11111111-1111-4111-8111'),
            commandId: commandId ?? nextId('22222222-2222-4222-8222'),
            ...(expectedRevision === undefined ? {} : { expectedRevision }),
            payload,
          }),
        data: async <T>(promise: Promise<unknown>) => {
          const response = (await promise) as { ok: boolean; data?: T; error?: unknown };

          if (!response.ok) {
            throw new Error(`échec inattendu : ${JSON.stringify(response.error)}`);
          }

          return response.data as T;
        },
        count: (table) =>
          Number(database.prepare(`SELECT count(*) AS n FROM ${table}`).get()?.['n']),
      });
    } finally {
      database.close();
    }
  });
}

/** Projet et manuscrit fictifs : 2 chapitres, 3 scènes, 6 blocs (révision 2). */
async function seed(context: Parameters<Parameters<typeof withWorkspace>[0]>[0]) {
  const { projectId } = await context.data<{ projectId: string }>(
    context.invoke('manuscripts:createProject', { title: 'Projet fictif' }),
  );
  const { manuscriptId } = await context.data<{ manuscriptId: string }>(
    context.invoke('manuscripts:createManuscript', { projectId, title: 'Roman fictif' }),
  );
  const texts = [
    'Il était une fois un été à Nîmes.',
    'La pluie tombait.',
    'Le train partit.',
    'Personne ne vint.',
    'La nuit fut longue.',
    'Le matin arriva.',
  ];
  const changes = [
    { op: 'addChapter', chapterId: CHAPTER, title: 'Chapitre 1' },
    { op: 'addChapter', chapterId: CHAPTER_2, title: 'Chapitre 2' },
    ...SCENES.map((sceneId, index) => ({
      op: 'addScene',
      chapterId: index < 2 ? CHAPTER : CHAPTER_2,
      sceneId,
      title: `Scène ${String(index + 1)}`,
    })),
    ...BLOCKS.map((blockId, index) => ({
      op: 'insertBlock',
      sceneId: SCENES[Math.floor(index / 2)],
      blockId,
      node: paragraph(texts[index] ?? ''),
    })),
  ];

  await context.data(context.invoke('manuscripts:change', { manuscriptId, changes }, 1));
  return { projectId, manuscriptId, changes };
}

const textOf = (snapshot: ManuscriptSnapshot) =>
  snapshot.state.chapters
    .flatMap((chapter) => chapter.scenes.flatMap((scene) => scene.blocks))
    .map((block) => blockPlainText(block.node));

describe('Stockage SQLite des manuscrits (L04.01b)', () => {
  it('la base du projet est un fichier local, créé sans réseau (CA-014.01)', async () => {
    await withWorkspace(async (context) => {
      await seed(context);

      expect(existsSync(context.path)).toBe(true);
      expect(context.count('projects')).toBe(1);
    });
  });

  it('relecture identique à l’arbre écrit', async () => {
    await withWorkspace(async (context) => {
      const { manuscriptId, changes } = await seed(context);
      let generated = 0;
      const expected = applyChanges(EMPTY_MANUSCRIPT, changes as never, () => {
        generated += 1;
        return String(generated);
      });
      const head = await context.data<ManuscriptSnapshot>(
        context.invoke('manuscripts:read', { manuscriptId }),
      );

      expect(head.revision.sequence).toBe(2);
      expect(head.state).toEqual(expected);
    });
  });

  it('deux sauvegardes sur la même révision : CONFLICT, rien n’est écrit (CA-014.04)', async () => {
    await withWorkspace(async (context) => {
      const { manuscriptId } = await seed(context);
      const save = (text: string) =>
        context.invoke(
          'manuscripts:change',
          {
            manuscriptId,
            changes: [{ op: 'setBlock', blockId: BLOCKS[0], node: paragraph(text) }],
          },
          2,
        );

      expect(await save('Première version.')).toMatchObject({ ok: true });
      const before = ['revisions', 'block_versions', 'scene_manifests'].map(context.count);

      expect(await save('Seconde version.')).toMatchObject({
        ok: false,
        error: { code: 'CONFLICT' },
      });
      expect(['revisions', 'block_versions', 'scene_manifests'].map(context.count)).toEqual(before);

      const head = await context.data<ManuscriptSnapshot>(
        context.invoke('manuscripts:read', { manuscriptId }),
      );
      expect(textOf(head)[0]).toBe('Première version.');
    });
  });

  it('le stockage refuse lui-même une révision périmée (deux sauvegardes simultanées)', async () => {
    await withWorkspace(async (context) => {
      const { manuscriptId } = await seed(context);
      const store = new SqliteManuscriptStore(context.database);
      const head = await store.head(manuscriptId);
      const commit = (text: string) =>
        store.commit({
          manuscriptId,
          expectedSequence: 2,
          kind: 'edit',
          commandId: undefined,
          message: '',
          state: applyChanges(
            head.state,
            [{ op: 'setBlock', blockId: BLOCKS[0] ?? '', node: paragraph(text) }],
            () => '',
          ),
          now: '2026-12-15T08:00:00.000Z',
        });

      await commit('Première.');
      await expect(commit('Seconde.')).rejects.toMatchObject({ code: 'CONFLICT' });
      expect(context.count('revisions')).toBe(3);
    });
  });

  it('une modification n’écrit que la scène et le bloc touchés (modèle D07)', async () => {
    await withWorkspace(async (context) => {
      const { manuscriptId } = await seed(context);
      const manifestsOf = (sequence: number) =>
        context.database
          .prepare(
            `SELECT rs.scene_id, rs.scene_manifest_id FROM revision_scenes AS rs
             JOIN revisions AS r ON r.id = rs.revision_id
             WHERE r.manuscript_id = ? AND r.sequence = ? ORDER BY rs.scene_id`,
          )
          .all(manuscriptId, sequence);
      const before = ['block_versions', 'scene_manifests'].map(context.count);

      await context.data(
        context.invoke(
          'manuscripts:change',
          {
            manuscriptId,
            changes: [{ op: 'setBlock', blockId: BLOCKS[3], node: paragraph('Quelqu’un vint.') }],
          },
          2,
        ),
      );

      expect(['block_versions', 'scene_manifests'].map(context.count)).toEqual(
        before.map((value) => value + 1),
      );

      const [old, current] = [manifestsOf(2), manifestsOf(3)];
      const changed = current.filter(
        (row, index) => row['scene_manifest_id'] !== old[index]?.['scene_manifest_id'],
      );
      expect(changed.map((row) => row['scene_id'])).toEqual([SCENES[1]]);
    });
  });

  it('réindexation ciblée : seul le bloc modifié est réindexé (CA-012.03)', async () => {
    await withWorkspace(async (context) => {
      const { projectId, manuscriptId } = await seed(context);
      const rows = () =>
        context.database.prepare('SELECT rowid, text FROM search_index ORDER BY rowid').all();
      const before = rows();

      const result = await context.data<{ reindexedBlocks: number }>(
        context.invoke(
          'manuscripts:change',
          {
            manuscriptId,
            changes: [
              { op: 'setBlock', blockId: BLOCKS[1], node: paragraph('Le soleil brillait.') },
            ],
          },
          2,
        ),
      );
      const after = rows();

      expect(result.reindexedBlocks).toBe(1);
      expect(after.filter((row, index) => row['text'] !== before[index]?.['text'])).toEqual([
        { rowid: before[1]?.['rowid'], text: 'Le soleil brillait.' },
      ]);

      const search = async (query: string) =>
        (
          await context.data<{ hits: { blockId: string }[] }>(
            context.invoke('manuscripts:search', { projectId, query }),
          )
        ).hits.map((hit) => hit.blockId);

      expect(await search('soleil')).toEqual([BLOCKS[1]]);
      expect(await search('pluie')).toEqual([]);

      // Bloc retiré : retiré de l'index, et seulement lui.
      const removal = await context.data<{ reindexedBlocks: number }>(
        context.invoke(
          'manuscripts:change',
          { manuscriptId, changes: [{ op: 'removeBlock', blockId: BLOCKS[5] }] },
          3,
        ),
      );
      expect(removal.reindexedBlocks).toBe(1);
      expect(await search('matin')).toEqual([]);
      expect(context.count('search_index')).toBe(5);
    });
  });

  it('annuler une correction : texte initial restauré, sans nouvelle version (CA-006.04)', async () => {
    await withWorkspace(async (context) => {
      const { manuscriptId } = await seed(context);

      await context.data(
        context.invoke(
          'manuscripts:change',
          {
            manuscriptId,
            changes: [{ op: 'setBlock', blockId: BLOCKS[0], node: paragraph('Texte corrigé.') }],
          },
          2,
        ),
      );
      const before = ['block_versions', 'scene_manifests'].map(context.count);

      await context.data(context.invoke('manuscripts:restore', { manuscriptId, sequence: 2 }, 3));

      const head = await context.data<ManuscriptSnapshot>(
        context.invoke('manuscripts:read', { manuscriptId }),
      );
      expect(head.revision).toMatchObject({ sequence: 4, kind: 'restore' });
      expect(textOf(head)[0]).toBe('Il était une fois un été à Nîmes.');
      expect(['block_versions', 'scene_manifests'].map(context.count)).toEqual(before);
    });
  });

  it('même commandId rejoué : une seule révision, enregistrée avec son commandId', async () => {
    await withWorkspace(async (context) => {
      const { manuscriptId } = await seed(context);
      const commandId = 'dddddddd-dddd-4ddd-8ddd-000000000001';
      const save = () =>
        context.invoke(
          'manuscripts:change',
          {
            manuscriptId,
            changes: [{ op: 'setBlock', blockId: BLOCKS[0], node: paragraph('Une fois.') }],
          },
          2,
          commandId,
        );

      expect(await save()).toEqual(await save());
      expect(context.count('revisions')).toBe(3);
      expect(
        context.database
          .prepare('SELECT sequence FROM revisions WHERE command_id = ?')
          .get(commandId),
      ).toEqual({ sequence: 3 });
    });
  });

  it('modification invalide en cours de route : tout est annulé', async () => {
    await withWorkspace(async (context) => {
      const { projectId, manuscriptId } = await seed(context);
      const { manuscriptId: other } = await context.data<{ manuscriptId: string }>(
        context.invoke('manuscripts:createManuscript', { projectId, title: 'Autre roman' }),
      );
      const before = ['revisions', 'block_versions', 'entities', 'search_index'].map(context.count);

      // Le bloc BLOCKS[0] appartient déjà au premier manuscrit.
      const response = await context.invoke(
        'manuscripts:change',
        {
          manuscriptId: other,
          changes: [
            { op: 'addChapter', title: 'Nouveau' },
            { op: 'addScene', chapterId: CHAPTER, title: 'x' },
          ],
        },
        1,
      );
      expect(response).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });

      const stolen = await context.invoke(
        'manuscripts:change',
        {
          manuscriptId: other,
          changes: [
            { op: 'addChapter', chapterId: 'eeeeeeee-eeee-4eee-8eee-000000000001', title: 'Volé' },
            {
              op: 'addScene',
              chapterId: 'eeeeeeee-eeee-4eee-8eee-000000000001',
              sceneId: 'eeeeeeee-eeee-4eee-8eee-000000000002',
              title: 'x',
            },
            {
              op: 'insertBlock',
              sceneId: 'eeeeeeee-eeee-4eee-8eee-000000000002',
              blockId: BLOCKS[0],
              node: paragraph('Bloc d’un autre manuscrit.'),
            },
          ],
        },
        1,
      );
      expect(stolen).toMatchObject({ ok: false, error: { code: 'INVALID' } });
      expect(
        ['revisions', 'block_versions', 'entities', 'search_index'].map(context.count),
      ).toEqual(before);

      const head = await context.data<ManuscriptSnapshot>(
        context.invoke('manuscripts:read', { manuscriptId }),
      );
      expect(head.revision.sequence).toBe(2);
    });
  });

  it('blocs RS-DOC v2 : tableau, image et note stockés, relus et trouvés par la recherche', async () => {
    await withWorkspace(async (context) => {
      const { projectId, manuscriptId } = await seed(context);
      const table = {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [{ type: 'tableCell', content: [paragraph('Inventaire du grenier')] }],
          },
        ],
      };
      const note = {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Il partit' },
          { type: 'note', attrs: { kind: 'footnote' }, content: [paragraph('À l’aube.')] },
        ],
      };
      const image = {
        type: 'image',
        attrs: { asset: 'a'.repeat(64), alt: 'Carte', caption: 'Carte du royaume' },
      };

      await context.data(
        context.invoke(
          'manuscripts:change',
          {
            manuscriptId,
            changes: [
              { op: 'insertBlock', sceneId: SCENES[0], node: table },
              { op: 'insertBlock', sceneId: SCENES[0], node: note },
              { op: 'insertBlock', sceneId: SCENES[0], node: image },
            ],
          },
          2,
        ),
      );

      const head = await context.data<ManuscriptSnapshot>(
        context.invoke('manuscripts:read', { manuscriptId }),
      );
      const blocks = head.state.chapters[0]?.scenes[0]?.blocks ?? [];
      expect(blocks.map((block) => [block.version, block.node.type])).toEqual([
        [1, 'paragraph'],
        [1, 'paragraph'],
        [2, 'table'],
        [2, 'paragraph'],
        [2, 'image'],
      ]);

      for (const query of ['grenier', 'aube', 'royaume']) {
        const { hits } = await context.data<{ hits: unknown[] }>(
          context.invoke('manuscripts:search', { projectId, query }),
        );
        expect(hits, query).toHaveLength(1);
      }
    });
  });

  it('annexe d’importation : stockée avec sa révision « import », relue, immuable (ARB-11)', async () => {
    await withWorkspace(async (context) => {
      const { manuscriptId } = await seed(context);
      const store = new SqliteManuscriptStore(context.database);
      const head = await store.head(manuscriptId);
      const annex = {
        schema: 'rs-annex' as const,
        version: 1 as const,
        source: { name: 'roman-fictif.docx', sha256: 'b'.repeat(64) },
        content: { comments: [{ id: '1', author: 'Relecteur fictif', text: 'À revoir.' }] },
      };
      const commit = (kind: 'edit' | 'import', expectedSequence: number) =>
        store.commit({
          manuscriptId,
          expectedSequence,
          kind,
          commandId: undefined,
          message: 'Importation fictive',
          state: head.state,
          now: '2026-12-15T08:00:00.000Z',
          annex,
        });

      await expect(commit('edit', 2)).rejects.toMatchObject({ code: 'INVALID' });
      expect(context.count('revisions')).toBe(2);

      await commit('import', 2);
      expect(await store.annex(manuscriptId, 3)).toEqual(annex);
      expect(await store.annex(manuscriptId, 2)).toBeUndefined();

      expect(() =>
        context.database.prepare("UPDATE revision_annexes SET content_json = '{}'").run(),
      ).toThrow(/RS_IMMUTABLE/u);
      expect(() => context.database.prepare('DELETE FROM revision_annexes').run()).toThrow(
        /RS_IMMUTABLE/u,
      );

      await expect(
        store.commit({
          manuscriptId,
          expectedSequence: 3,
          kind: 'import',
          commandId: undefined,
          message: '',
          state: head.state,
          now: '2026-12-15T08:00:00.000Z',
          annex: { ...annex, content: { inconnue: [] } } as never,
        }),
      ).rejects.toMatchObject({ code: 'INVALID' });
      expect(context.count('revisions')).toBe(3);
    });
  });

  it('recherche : insensible aux accents, limitée au projet, sans syntaxe injectable', async () => {
    await withWorkspace(async (context) => {
      const { projectId } = await seed(context);
      const { projectId: otherProject } = await context.data<{ projectId: string }>(
        context.invoke('manuscripts:createProject', { title: 'Autre projet' }),
      );
      const search = async (project: string, query: string) =>
        (
          await context.data<{ hits: { blockId: string; excerpt: string }[] }>(
            context.invoke('manuscripts:search', { projectId: project, query }),
          )
        ).hits;

      expect((await search(projectId, 'ete nimes')).map((hit) => hit.blockId)).toEqual([BLOCKS[0]]);
      expect((await search(projectId, 'nim*')).map((hit) => hit.blockId)).toEqual([BLOCKS[0]]);
      expect(await search(otherProject, 'nimes')).toEqual([]);
      expect(await search(projectId, 'nuit OR "; DROP TABLE projects')).toEqual([]);
      expect(context.count('projects')).toBe(2);
      expect(toFtsQuery('a "b c" d* "')).toBe('"a" "b c" "d"*');
    });
  });
});

describe('Verrou de chapitre stocké (L06.04 ; CA-028.02)', () => {
  it('verrou enregistré dans la révision, gardé à la relecture ; refus sans rien écrire ; réouverture', async () => {
    await withWorkspace(async (context) => {
      const { manuscriptId } = await seed(context);
      const read = () =>
        context.data<ManuscriptSnapshot>(context.invoke('manuscripts:read', { manuscriptId }));

      await context.data(
        context.invoke(
          'manuscripts:change',
          { manuscriptId, changes: [{ op: 'setChapterLock', chapterId: CHAPTER, locked: true }] },
          2,
        ),
      );
      const locked = await read();
      expect(locked.revision.sequence).toBe(3);
      expect(locked.state.chapters.map((chapter) => chapter.locked)).toEqual([true, undefined]);

      const rows = context.count('revisions');
      const refused = (await context.invoke(
        'manuscripts:change',
        {
          manuscriptId,
          changes: [{ op: 'setBlock', blockId: BLOCKS[0], node: paragraph('Interdit.') }],
        },
        3,
      )) as { ok: boolean; error?: { code: string } };
      expect(refused).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
      expect(context.count('revisions')).toBe(rows);
      expect(textOf(await read())[0]).toBe('Il était une fois un été à Nîmes.');

      await context.data(
        context.invoke(
          'manuscripts:change',
          {
            manuscriptId,
            changes: [
              { op: 'setChapterLock', chapterId: CHAPTER, locked: false },
              { op: 'setBlock', blockId: BLOCKS[0], node: paragraph('Permis.') },
            ],
          },
          3,
        ),
      );
      const reopened = await read();
      expect(reopened.state.chapters[0]).not.toHaveProperty('locked');
      expect(textOf(reopened)[0]).toBe('Permis.');

      // L'historique garde la révision verrouillée.
      expect(
        context.database
          .prepare('SELECT sum(locked) AS n FROM revision_chapters WHERE manuscript_id = ?')
          .get(manuscriptId)?.['n'],
      ).toBe(1);
    });
  });
});
