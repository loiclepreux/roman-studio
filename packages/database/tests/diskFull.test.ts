import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { describe, expect, it } from 'vitest';

import { AppError, CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import { blockPlainText } from '@roman-studio/shared';
import { applyChanges, manuscriptsModule, type ManuscriptSnapshot } from '@roman-studio/writing';

import { openDatabase } from '../src/connection.ts';
import { SqliteIdempotencyStore } from '../src/idempotency.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { migrations } from '../src/schema/index.ts';
import { DISK_FULL_MESSAGE, isDiskFull, translateStorageError } from '../src/sqliteErrors.ts';
import { SqliteUnitOfWork } from '../src/unitOfWork.ts';
import { SqliteManuscriptStore } from '../src/writing.ts';
import { withTempDirectory } from './helpers.ts';

/**
 * Disque plein (L04.02a, CA-010.04, CA-075.02).
 *
 * La base fictive est bornée à sa taille actuelle (PRAGMA max_page_count) :
 * SQLite renvoie alors une vraie erreur SQLITE_FULL dès qu'il lui faut une
 * page de plus, sans remplir le disque de la machine.
 */

const uuid = (prefix: string, n: number) => `${prefix}-${n.toString(16).padStart(12, '0')}`;
const CHAPTER = uuid('aaaaaaaa-aaaa-4aaa-8aaa', 1);
const SCENE = uuid('bbbbbbbb-bbbb-4bbb-8bbb', 1);
const FIRST_BLOCK = uuid('cccccccc-cccc-4ccc-8ccc', 1);

let counter = 0;
const nextId = (prefix: string) => {
  counter += 1;
  return uuid(prefix, counter);
};

const paragraph = (text: string) => ({
  type: 'paragraph' as const,
  content: [{ type: 'text' as const, text }],
});

/** Assez de texte fictif pour exiger de nouvelles pages (≈ 120 Kio). */
const bigChanges = () =>
  Array.from({ length: 40 }, (_, index) => ({
    op: 'insertBlock',
    sceneId: SCENE,
    blockId: uuid('dddddddd-dddd-4ddd-8ddd', index + 1),
    node: paragraph(`Paragraphe fictif ${String(index)} `.repeat(150)),
  }));

const count = (database: DatabaseSync, table: string) =>
  Number(database.prepare(`SELECT count(*) AS n FROM ${table}`).get()?.['n']);

const TABLES = [
  'revisions',
  'block_versions',
  'scene_manifests',
  'search_index',
  'command_results',
];

/** Fige la taille de la base : toute page supplémentaire provoque SQLITE_FULL. */
function fillDisk(database: DatabaseSync): void {
  const pages = Number(database.prepare('PRAGMA page_count').get()?.['page_count']);
  database.prepare(`PRAGMA max_page_count = ${String(pages)}`).get();
}

function freeDisk(database: DatabaseSync): void {
  database.prepare('PRAGMA max_page_count = 1073741823').get();
}

function open(path: string) {
  const database = openDatabase(path);
  migrateDatabase(database, migrations);
  const registry = new ModuleRegistry();
  const store = new SqliteManuscriptStore(database);
  registry.register(manuscriptsModule(store));
  const bus = new CommandBus(registry, {
    idempotency: new SqliteIdempotencyStore(database),
    journal: new MemoryJournal(),
    unitOfWork: new SqliteUnitOfWork(database),
  });
  const invoke = (
    command: string,
    payload: unknown,
    options: { expectedRevision?: number; commandId?: string } = {},
  ) =>
    bus.dispatch(command, {
      requestId: nextId('11111111-1111-4111-8111'),
      commandId: options.commandId ?? nextId('22222222-2222-4222-8222'),
      ...(options.expectedRevision === undefined
        ? {}
        : { expectedRevision: options.expectedRevision }),
      payload,
    }) as Promise<{ ok: boolean; data?: unknown; error?: Record<string, unknown> }>;

  return { database, store, invoke };
}

async function data<T>(promise: Promise<{ ok: boolean; data?: unknown; error?: unknown }>) {
  const response = await promise;

  if (!response.ok) {
    throw new Error(`échec inattendu : ${JSON.stringify(response.error)}`);
  }

  return response.data as T;
}

/** Projet fictif : 1 chapitre, 1 scène, 1 bloc (révision 2). */
async function seed(invoke: ReturnType<typeof open>['invoke']) {
  const { projectId } = await data<{ projectId: string }>(
    invoke('manuscripts:createProject', { title: 'Projet fictif' }),
  );
  const { manuscriptId } = await data<{ manuscriptId: string }>(
    invoke('manuscripts:createManuscript', { projectId, title: 'Roman fictif' }),
  );
  await data(
    invoke(
      'manuscripts:change',
      {
        manuscriptId,
        changes: [
          { op: 'addChapter', chapterId: CHAPTER, title: 'Chapitre 1' },
          { op: 'addScene', chapterId: CHAPTER, sceneId: SCENE, title: 'Scène 1' },
          {
            op: 'insertBlock',
            sceneId: SCENE,
            blockId: FIRST_BLOCK,
            node: paragraph('La version enregistrée.'),
          },
        ],
      },
      { expectedRevision: 1 },
    ),
  );
  return { projectId, manuscriptId };
}

const texts = (snapshot: ManuscriptSnapshot) =>
  snapshot.state.chapters
    .flatMap((chapter) => chapter.scenes.flatMap((scene) => scene.blocks))
    .map((block) => blockPlainText(block.node));

describe('Disque plein (L04.02a, CA-010.04, CA-075.02)', () => {
  it('enregistrement refusé : message explicite, rien d’écrit, dernière révision intacte', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'Roman Studio', 'roman-studio.db');
      const { database, invoke } = open(path);

      try {
        const { manuscriptId } = await seed(invoke);
        const before = TABLES.map((table) => count(database, table));
        fillDisk(database);

        const response = await invoke(
          'manuscripts:change',
          { manuscriptId, changes: bigChanges() },
          { expectedRevision: 2 },
        );

        expect(response).toMatchObject({
          ok: false,
          error: { code: 'IO_ERROR', message: DISK_FULL_MESSAGE, retryable: true },
        });
        expect(database.isTransaction).toBe(false);
        expect(TABLES.map((table) => count(database, table))).toEqual(before);

        const head = await data<ManuscriptSnapshot>(invoke('manuscripts:read', { manuscriptId }));
        expect(head.revision.sequence).toBe(2);
        expect(texts(head)).toEqual(['La version enregistrée.']);
      } finally {
        database.close();
      }

      // Réouverture : base saine, dernier état durable conservé.
      const reopened = open(path);

      try {
        expect(reopened.database.prepare('PRAGMA integrity_check').get()).toEqual({
          integrity_check: 'ok',
        });
        const [manuscript] = reopened.database.prepare('SELECT id FROM manuscripts').all() as {
          id: string;
        }[];
        const head = await data<ManuscriptSnapshot>(
          reopened.invoke('manuscripts:read', { manuscriptId: manuscript?.id }),
        );
        expect(head.revision.sequence).toBe(2);
        expect(texts(head)).toEqual(['La version enregistrée.']);
      } finally {
        reopened.database.close();
      }
    });
  });

  it('une fois de la place libérée, la même commande réussit (échec non mémorisé)', async () => {
    await withTempDirectory(async (directory) => {
      const { database, invoke } = open(join(directory, 'roman-studio.db'));

      try {
        const { manuscriptId } = await seed(invoke);
        const commandId = nextId('33333333-3333-4333-8333');
        const save = () =>
          invoke(
            'manuscripts:change',
            { manuscriptId, changes: bigChanges() },
            { expectedRevision: 2, commandId },
          );

        fillDisk(database);
        expect(await save()).toMatchObject({ ok: false, error: { code: 'IO_ERROR' } });

        freeDisk(database);
        expect(await save()).toMatchObject({ ok: true });

        const head = await data<ManuscriptSnapshot>(invoke('manuscripts:read', { manuscriptId }));
        expect(head.revision.sequence).toBe(3);
        expect(texts(head)).toHaveLength(41);
      } finally {
        database.close();
      }
    });
  });

  it('création de projet sur disque plein : même message, aucun projet créé', async () => {
    await withTempDirectory(async (directory) => {
      const { database, invoke } = open(join(directory, 'roman-studio.db'));

      try {
        await seed(invoke);
        fillDisk(database);
        // Remplit les pages libres restantes avec des projets fictifs.
        let response;

        for (let index = 0; index < 500; index += 1) {
          response = await invoke('manuscripts:createProject', {
            title: `Projet fictif ${String(index)} ${'x'.repeat(150)}`,
          });

          if (!response.ok) {
            break;
          }
        }

        expect(response).toMatchObject({
          ok: false,
          error: { code: 'IO_ERROR', message: DISK_FULL_MESSAGE },
        });
        expect(database.prepare('PRAGMA integrity_check').get()).toEqual({
          integrity_check: 'ok',
        });
      } finally {
        database.close();
      }
    });
  });

  it('stockage appelé seul (hors bus) : l’erreur de disque plein n’est pas masquée', async () => {
    await withTempDirectory(async (directory) => {
      const { database, store, invoke } = open(join(directory, 'roman-studio.db'));

      try {
        const { manuscriptId } = await seed(invoke);
        const head = await store.head(manuscriptId);
        fillDisk(database);

        // SQLite annule toute la transaction : le point de sauvegarde
        // n'existe plus, et l'erreur d'origine doit rester visible.
        let generated = 0;
        const state = applyChanges(head.state, bigChanges() as never, () => {
          generated += 1;
          return String(generated);
        });
        const failure = await store
          .commit({
            manuscriptId,
            expectedSequence: head.revision.sequence,
            kind: 'edit',
            commandId: undefined,
            message: '',
            now: new Date().toISOString(),
            state,
          })
          .catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(AppError);
        expect(failure).toMatchObject({ code: 'IO_ERROR', message: DISK_FULL_MESSAGE });
        expect(database.isTransaction).toBe(false);
      } finally {
        database.close();
      }
    });
  });

  it('traduction : SQLITE_FULL et ENOSPC seulement ; les autres erreurs sont inchangées', () => {
    const full = Object.assign(new Error('database or disk is full'), { errcode: 13 });
    const enospc = Object.assign(new Error('no space'), { code: 'ENOSPC' });
    const constraint = Object.assign(new Error('UNIQUE constraint failed'), { errcode: 2067 });
    const typed = new AppError('INVALID', 'Refus.');

    expect(isDiskFull(full)).toBe(true);
    expect(isDiskFull(enospc)).toBe(true);
    expect(isDiskFull(constraint)).toBe(false);
    expect(translateStorageError(full)).toMatchObject({ code: 'IO_ERROR' });
    expect(translateStorageError(enospc)).toMatchObject({ code: 'IO_ERROR' });
    expect(translateStorageError(constraint)).toBe(constraint);
    expect(translateStorageError(typed)).toBe(typed);
    expect(DISK_FULL_MESSAGE).not.toMatch(/[\\/]/u);
  });
});
