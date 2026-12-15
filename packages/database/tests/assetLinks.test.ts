import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { describe, expect, it } from 'vitest';

import { AppError, CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import { manuscriptsModule } from '@roman-studio/writing';

import { AssetStore } from '../src/assets.ts';
import { openDatabase } from '../src/connection.ts';
import { SqliteIdempotencyStore } from '../src/idempotency.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { migrations } from '../src/schema/index.ts';
import { SqliteUnitOfWork } from '../src/unitOfWork.ts';
import { SqliteManuscriptStore } from '../src/writing.ts';
import { withTempDirectory } from './helpers.ts';

/**
 * Liens indépendants et effacement prudent (L04.03b ; CA-015.03,
 * CA-015.04). Images et manuscrits fictifs.
 */

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const CHAPTER = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001';
const SCENE = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000001';
const BLOCK = 'cccccccc-cccc-4ccc-8ccc-000000000001';

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

function fakeImage(seed: number): Buffer {
  const bytes = Buffer.alloc(4_000);
  PNG.copy(bytes);

  for (let index = PNG.length; index < bytes.length; index += 1) {
    bytes[index] = (index * 17 + seed) & 0xff;
  }

  return bytes;
}

let counter = 0;
const nextId = (prefix: string) => {
  counter += 1;
  return `${prefix}-${counter.toString(16).padStart(12, '0')}`;
};

interface Context {
  database: DatabaseSync;
  root: string;
  store: AssetStore;
  importImage: (seed: number) => Promise<string>;
  manuscript: (title: string) => Promise<string>;
  change: (manuscriptId: string, changes: unknown[], expectedRevision: number) => Promise<void>;
}

async function withAssets(work: (context: Context) => Promise<void>): Promise<void> {
  await withTempDirectory(async (directory) => {
    const database = openDatabase(join(directory, 'roman-studio.db'));
    const root = join(directory, 'ressources');

    try {
      migrateDatabase(database, migrations);
      const registry = new ModuleRegistry();
      registry.register(manuscriptsModule(new SqliteManuscriptStore(database)));
      const bus = new CommandBus(registry, {
        idempotency: new SqliteIdempotencyStore(database),
        journal: new MemoryJournal(),
        unitOfWork: new SqliteUnitOfWork(database),
      });
      const invoke = async <T>(command: string, payload: unknown, expectedRevision?: number) => {
        const response = (await bus.dispatch(command, {
          requestId: nextId('11111111-1111-4111-8111'),
          commandId: nextId('22222222-2222-4222-8222'),
          ...(expectedRevision === undefined ? {} : { expectedRevision }),
          payload,
        })) as { ok: boolean; data?: T; error?: unknown };

        if (!response.ok) {
          throw new Error(`échec inattendu : ${JSON.stringify(response.error)}`);
        }

        return response.data as T;
      };
      const store = new AssetStore(database, root);
      const sources = join(directory, 'sources');
      mkdirSync(sources);

      await work({
        database,
        root,
        store,
        async importImage(seed) {
          const path = join(sources, `image-${String(seed)}.png`);
          writeFileSync(path, fakeImage(seed));
          return (await store.importFile(path)).sha256;
        },
        async manuscript(title) {
          const { projectId } = await invoke<{ projectId: string }>('manuscripts:createProject', {
            title: `Projet ${title}`,
          });
          const { manuscriptId } = await invoke<{ manuscriptId: string }>(
            'manuscripts:createManuscript',
            { projectId, title },
          );
          return manuscriptId;
        },
        async change(manuscriptId, changes, expectedRevision) {
          await invoke('manuscripts:change', { manuscriptId, changes }, expectedRevision);
        },
      });
    } finally {
      database.close();
    }
  });
}

const imageNode = (asset: string) => ({
  type: 'image',
  attrs: { asset, alt: 'Illustration fictive' },
});

function errorOf(work: () => unknown): AppError {
  try {
    work();
  } catch (error) {
    if (error instanceof AppError) {
      return error;
    }

    throw error;
  }

  throw new Error('opération acceptée à tort');
}

const retired = (root: string) =>
  existsSync(join(root, '.retires')) ? readdirSync(join(root, '.retires')) : [];

describe('Liens indépendants (L04.03b, CA-015.03)', () => {
  it('une image liée à deux livres : retirer un lien conserve l’autre et le fichier', async () => {
    await withAssets(async ({ store, importImage, manuscript }) => {
      const image = await importImage(1);
      const first = await manuscript('Livre un');
      const second = await manuscript('Livre deux');

      expect(store.link(first, image)).toBe(true);
      expect(store.link(second, image)).toBe(true);
      expect(store.link(second, image)).toBe(false);

      expect(store.unlink(first, image)).toBe(true);

      expect(store.links(first)).toEqual([]);
      expect(store.links(second).map((asset) => asset.sha256)).toEqual([image]);
      expect(store.orphans()).toEqual([]);
      expect(existsSync(store.filePath(image))).toBe(true);
    });
  });

  it('lien vers un manuscrit ou une ressource inconnus : NOT_FOUND', async () => {
    await withAssets(async ({ store, importImage, manuscript }) => {
      const image = await importImage(2);
      const book = await manuscript('Livre');

      expect(errorOf(() => store.link('dddddddd-dddd-4ddd-8ddd-000000000001', image)).code).toBe(
        'NOT_FOUND',
      );
      expect(errorOf(() => store.link(book, 'e'.repeat(64))).code).toBe('NOT_FOUND');
    });
  });
});

describe('Effacement prudent (L04.03b, CA-015.04)', () => {
  it('dernier lien retiré mais image citée par une révision : conservée, effacement refusé', async () => {
    await withAssets(async ({ database, store, importImage, manuscript, change }) => {
      const image = await importImage(3);
      const book = await manuscript('Livre illustré');
      store.link(book, image);

      // Révision 2 : l'image est dans le texte ; révision 3 : elle en est retirée.
      await change(
        book,
        [
          { op: 'addChapter', chapterId: CHAPTER, title: 'Chapitre 1' },
          { op: 'addScene', chapterId: CHAPTER, sceneId: SCENE, title: 'Scène 1' },
          { op: 'insertBlock', sceneId: SCENE, blockId: BLOCK, node: imageNode(image) },
        ],
        1,
      );
      await change(book, [{ op: 'removeBlock', blockId: BLOCK }], 2);
      store.unlink(book, image);

      // L'ancienne révision reste restaurable : l'image est encore utilisée.
      expect(store.orphans()).toEqual([]);
      database.exec('BEGIN IMMEDIATE');

      try {
        expect(errorOf(() => store.collect([image])).code).toBe('CONFLICT');
      } finally {
        database.exec('ROLLBACK');
      }

      expect(existsSync(store.filePath(image))).toBe(true);
      expect(() => database.prepare('DELETE FROM assets WHERE sha256 = ?').run(image)).toThrow(
        /RS_ASSET_IN_USE/u,
      );
    });
  });

  it('la base refuse d’effacer une ressource liée, même directement', async () => {
    await withAssets(async ({ database, store, importImage, manuscript }) => {
      const image = await importImage(4);
      store.link(await manuscript('Livre'), image);

      expect(() => database.prepare('DELETE FROM assets WHERE sha256 = ?').run(image)).toThrow(
        /RS_ASSET_IN_USE/u,
      );
    });
  });

  it('image inutilisée : listée, jamais effacée seule ; effacée après confirmation', async () => {
    await withAssets(async ({ database, root, store, importImage, manuscript }) => {
      const unused = await importImage(5);
      const used = await importImage(6);
      store.link(await manuscript('Livre'), used);

      expect(store.orphans().map((asset) => asset.sha256)).toEqual([unused]);
      // Lister n'efface rien.
      expect(existsSync(store.filePath(unused))).toBe(true);

      database.exec('BEGIN IMMEDIATE');
      expect(store.collect([unused])).toBe(1);
      database.exec('COMMIT');

      expect(store.get(unused)).toBeUndefined();
      expect(existsSync(store.filePath(unused))).toBe(false);
      expect(retired(root)).toEqual([unused]);

      // Effacement validé : le fichier mis de côté part au démarrage suivant.
      expect(store.recover()).toEqual({ partials: 0, restored: 0, purged: 1 });
      expect(retired(root)).toEqual([]);
      expect(store.get(used)).toBeDefined();
      expect(existsSync(store.filePath(used))).toBe(true);
    });
  });

  it('demande mêlant une image utilisée : rien n’est effacé', async () => {
    await withAssets(async ({ database, store, importImage, manuscript }) => {
      const unused = await importImage(7);
      const used = await importImage(8);
      store.link(await manuscript('Livre'), used);

      database.exec('BEGIN IMMEDIATE');

      try {
        expect(errorOf(() => store.collect([unused, used])).code).toBe('CONFLICT');
      } finally {
        database.exec('ROLLBACK');
      }

      expect(store.get(unused)).toBeDefined();
      expect(existsSync(store.filePath(unused))).toBe(true);
    });
  });

  it('effacement annulé (transaction défaite) : fichier remis en place, intact', async () => {
    await withAssets(async ({ database, root, store, importImage }) => {
      const image = await importImage(9);
      const bytes = readFileSync(store.filePath(image));

      database.exec('BEGIN IMMEDIATE');
      store.collect([image]);
      database.exec('ROLLBACK');

      // La ligne est revenue ; le fichier, mis de côté, est restauré.
      expect(store.get(image)).toBeDefined();
      expect(retired(root)).toEqual([image]);
      expect(store.recover()).toEqual({ partials: 0, restored: 1, purged: 0 });
      expect(sha(readFileSync(store.filePath(image)))).toBe(sha(bytes));
    });
  });
});
