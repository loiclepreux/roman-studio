import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { AppError, CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import { manuscriptsModule } from '@roman-studio/writing';

import { openDatabase } from '../src/connection.ts';
import { SqliteIdempotencyStore } from '../src/idempotency.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { migrations } from '../src/schema/index.ts';
import { SqliteUnitOfWork } from '../src/unitOfWork.ts';
import { SqliteManuscriptStore } from '../src/writing.ts';
import { withTempDirectory } from './helpers.ts';

/** Bibliothèque sur la vraie base (L05.03 ; REQ-FUN-001.01, 001.02). Titres fictifs. */

let counter = 0;
const nextId = (prefix: string) => {
  counter += 1;
  return `${prefix}-${counter.toString(16).padStart(12, '0')}`;
};

const CHAPTER = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001';

/** Stockage dont la création de manuscrit échoue (panne simulée). */
class FailingStore extends SqliteManuscriptStore {
  override createManuscript(): never {
    throw new AppError('IO_ERROR', 'Panne simulée.');
  }
}

async function withLibrary(
  work: (context: {
    invoke: (command: string, payload: unknown, expectedRevision?: number) => Promise<unknown>;
    data: <T>(promise: Promise<unknown>) => Promise<T>;
    exec: (sql: string) => void;
    count: (table: string) => number;
  }) => Promise<void>,
  failing = false,
) {
  await withTempDirectory(async (directory) => {
    const database = openDatabase(join(directory, 'roman-studio.db'));

    try {
      migrateDatabase(database, migrations);
      const registry = new ModuleRegistry();
      let tick = 0;
      registry.register(
        manuscriptsModule(
          failing ? new FailingStore(database) : new SqliteManuscriptStore(database),
          {
            // Horloge fictive : une minute de plus à chaque opération.
            now: () => new Date(Date.UTC(2026, 11, 16, 9, tick++)).toISOString(),
          },
        ),
      );
      const bus = new CommandBus(registry, {
        idempotency: new SqliteIdempotencyStore(database),
        journal: new MemoryJournal(),
        unitOfWork: new SqliteUnitOfWork(database),
      });

      await work({
        invoke: (command, payload, expectedRevision) =>
          bus.dispatch(command, {
            requestId: nextId('11111111-1111-4111-8111'),
            commandId: nextId('22222222-2222-4222-8222'),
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
        exec: (sql) => database.exec(sql),
        count: (table) =>
          Number(database.prepare(`SELECT count(*) AS n FROM ${table}`).get()?.['n']),
      });
    } finally {
      database.close();
    }
  });
}

type Library = {
  novels: { manuscriptId: string; projectId: string; title: string; updatedAt: string }[];
};

describe('Bibliothèque sur la base (L05.03)', () => {
  it('trois romans créés hors ligne : trois fiches, du plus récent au plus ancien (CA-001.01)', async () => {
    await withLibrary(async ({ invoke, data }) => {
      for (const title of ['L’Éclat des marées', 'Le Phare fictif', 'Neige d’essai']) {
        await data(invoke('manuscripts:createNovel', { title }));
      }

      const { novels } = await data<Library>(invoke('manuscripts:library', {}));
      expect(novels.map((novel) => novel.title)).toEqual([
        'Neige d’essai',
        'Le Phare fictif',
        'L’Éclat des marées',
      ]);
    });
  });

  it('un roman modifié remonte en tête ; un projet à la corbeille n’apparaît plus', async () => {
    await withLibrary(async ({ invoke, data, exec }) => {
      const first = await data<{ manuscriptId: string; projectId: string }>(
        invoke('manuscripts:createNovel', { title: 'Premier roman fictif' }),
      );
      const second = await data<{ projectId: string }>(
        invoke('manuscripts:createNovel', { title: 'Second roman fictif' }),
      );

      await data(
        invoke(
          'manuscripts:change',
          {
            manuscriptId: first.manuscriptId,
            changes: [{ op: 'addChapter', chapterId: CHAPTER, title: 'Chapitre 1' }],
          },
          1,
        ),
      );
      let { novels } = await data<Library>(invoke('manuscripts:library', {}));
      expect(novels.map((novel) => novel.title)).toEqual([
        'Premier roman fictif',
        'Second roman fictif',
      ]);

      exec(
        `UPDATE projects SET deleted_at = '2026-12-16T10:00:00.000Z' WHERE id = '${second.projectId}'`,
      );
      ({ novels } = await data<Library>(invoke('manuscripts:library', {})));
      expect(novels.map((novel) => novel.title)).toEqual(['Premier roman fictif']);
    });
  });

  it('panne pendant la création : ni projet ni manuscrit à moitié créés', async () => {
    await withLibrary(async ({ invoke, count }) => {
      expect(await invoke('manuscripts:createNovel', { title: 'Roman interrompu' })).toMatchObject({
        ok: false,
        error: { code: 'IO_ERROR' },
      });
      expect(count('projects')).toBe(0);
      expect(count('manuscripts')).toBe(0);
    }, true);
  });
});
