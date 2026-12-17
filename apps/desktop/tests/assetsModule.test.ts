import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { CommandBus, MemoryJournal, ModuleRegistry } from '@roman-studio/core';
import {
  AssetStore,
  migrateDatabase,
  migrations,
  openDatabase,
  SqliteIdempotencyStore,
  SqliteManuscriptStore,
  SqliteUnitOfWork,
} from '@roman-studio/database';
import { manuscriptsModule } from '@roman-studio/writing';

import { assetsModule } from '../src/main/assetsModule.ts';
import { FileTokenStore } from '../src/main/fileTokens.ts';

/** Images fictives : signature PNG puis octets générés. */
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const fakeImage = (seed: number) => Buffer.concat([PNG, Buffer.alloc(2_000, seed)]);

let directory: string;
let database: DatabaseSync;
let chosen: string | undefined;
let invoke: (command: string, payload: unknown) => Promise<Record<string, unknown>>;
let store: AssetStore;
let sequence = 0;

beforeEach(() => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  directory = mkdtempSync(join(tmpdir(), 'rs-poc-l04-assets-'));
  database = openDatabase(join(directory, 'roman-studio.db'));
  migrateDatabase(database, migrations);
  store = new AssetStore(database, join(directory, 'ressources'));
  chosen = undefined;

  const registry = new ModuleRegistry();
  registry.register(manuscriptsModule(new SqliteManuscriptStore(database)));
  registry.register(
    assetsModule({
      store,
      tokens: new FileTokenStore(),
      chooseImage: () => Promise.resolve(chosen),
    }),
  );
  const bus = new CommandBus(registry, {
    idempotency: new SqliteIdempotencyStore(database),
    journal: new MemoryJournal(),
    unitOfWork: new SqliteUnitOfWork(database),
  });

  invoke = async (command, payload) => {
    sequence += 1;
    const suffix = sequence.toString(16).padStart(12, '0');
    return (await bus.dispatch(command, {
      requestId: `11111111-1111-4111-8111-${suffix}`,
      commandId: `22222222-2222-4222-8222-${suffix}`,
      payload,
    })) as Record<string, unknown>;
  };
});

afterEach(() => {
  database.close();
  rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

async function data<T>(promise: Promise<Record<string, unknown>>): Promise<T> {
  const response = await promise;

  if (response['ok'] !== true) {
    throw new Error(`échec inattendu : ${JSON.stringify(response['error'])}`);
  }

  return response['data'] as T;
}

/** L'auteur choisit une image : la fenêtre ne reçoit qu'un jeton. */
async function chooseImage(name: string, bytes: Buffer): Promise<string> {
  chosen = join(directory, name);
  writeFileSync(chosen, bytes);
  const response = await invoke('assets:choose', {});

  expect(JSON.stringify(response)).not.toContain(directory);
  return (response as { data: { token: string } }).data.token;
}

describe('Module « assets » (L04.03b)', () => {
  it('choix par jeton, import, lien ; le chemin ne quitte jamais le processus principal', async () => {
    const token = await chooseImage('couverture.png', fakeImage(1));
    const imported = await invoke('assets:import', { token });

    expect(imported).toMatchObject({ ok: true, data: { mediaType: 'image/png' } });
    expect(JSON.stringify(imported)).not.toContain(directory);
    const { sha256 } = (imported as { data: { sha256: string } }).data;
    expect(existsSync(store.filePath(sha256))).toBe(true);

    const { projectId } = await data<{ projectId: string }>(
      invoke('manuscripts:createProject', { title: 'Projet fictif' }),
    );
    const { manuscriptId } = await data<{ manuscriptId: string }>(
      invoke('manuscripts:createManuscript', { projectId, title: 'Roman fictif' }),
    );

    expect(await data(invoke('assets:link', { manuscriptId, sha256 }))).toEqual({ linked: true });
    expect(await data(invoke('assets:list', { manuscriptId }))).toEqual({
      assets: [{ sha256, size: 2_008, mediaType: 'image/png' }],
    });

    // Jeton déjà utilisé : refusé.
    expect(await invoke('assets:import', { token })).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
  });

  it('choix annulé : CANCELLED, aucun jeton', async () => {
    expect(await invoke('assets:choose', {})).toMatchObject({
      ok: false,
      error: { code: 'CANCELLED' },
    });
  });

  it('image refusée (texte nommé .png) : INVALID, rien d’enregistré', async () => {
    const token = await chooseImage('faux.png', Buffer.from('texte fictif'));

    expect(await invoke('assets:import', { token })).toMatchObject({
      ok: false,
      error: { code: 'INVALID' },
    });
    expect(await data(invoke('assets:orphans', {}))).toEqual({ assets: [] });
  });

  it('effacement : jamais sans confirmation ; refusé si l’image est utilisée', async () => {
    const used = (
      await data<{ sha256: string }>(
        invoke('assets:import', { token: await chooseImage('a.png', fakeImage(2)) }),
      )
    ).sha256;
    const unused = (
      await data<{ sha256: string }>(
        invoke('assets:import', { token: await chooseImage('b.png', fakeImage(3)) }),
      )
    ).sha256;
    const { projectId } = await data<{ projectId: string }>(
      invoke('manuscripts:createProject', { title: 'Projet fictif' }),
    );
    const { manuscriptId } = await data<{ manuscriptId: string }>(
      invoke('manuscripts:createManuscript', { projectId, title: 'Roman fictif' }),
    );
    await data(invoke('assets:link', { manuscriptId, sha256: used }));

    const orphans = await data<{ assets: { sha256: string }[] }>(invoke('assets:orphans', {}));
    expect(orphans.assets.map((asset) => asset.sha256)).toEqual([unused]);

    for (const payload of [{ sha256: [unused] }, { sha256: [unused], confirm: false }]) {
      expect(await invoke('assets:collect', payload)).toMatchObject({
        ok: false,
        error: { code: 'INVALID' },
      });
    }

    expect(await invoke('assets:collect', { sha256: [used], confirm: true })).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT' },
    });
    expect(existsSync(store.filePath(used))).toBe(true);

    expect(await data(invoke('assets:collect', { sha256: [unused], confirm: true }))).toEqual({
      removed: 1,
    });
    expect(existsSync(store.filePath(unused))).toBe(false);
    expect(store.recover().purged).toBe(1);
  });

  it('assets:read : l’image d’un roman en data: URL, jamais un chemin, jamais celle d’un autre roman (L06.05)', async () => {
    const image = fakeImage(7);
    const imported = await data<{ sha256: string }>(
      invoke('assets:import', { token: await chooseImage('phare.png', image) }),
    );
    const { projectId } = await data<{ projectId: string }>(
      invoke('manuscripts:createProject', { title: 'Projet fictif' }),
    );
    const mine = await data<{ manuscriptId: string }>(
      invoke('manuscripts:createManuscript', { projectId, title: 'Roman fictif' }),
    );
    const other = await data<{ manuscriptId: string }>(
      invoke('manuscripts:createManuscript', { projectId, title: 'Autre roman fictif' }),
    );

    // Pas encore rattachée : introuvable.
    expect(
      await invoke('assets:read', { manuscriptId: mine.manuscriptId, sha256: imported.sha256 }),
    ).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });

    await data(invoke('assets:link', { manuscriptId: mine.manuscriptId, sha256: imported.sha256 }));
    const read = await invoke('assets:read', {
      manuscriptId: mine.manuscriptId,
      sha256: imported.sha256,
    });
    expect(read).toEqual({
      ok: true,
      data: {
        sha256: imported.sha256,
        mediaType: 'image/png',
        dataUrl: `data:image/png;base64,${image.toString('base64')}`,
      },
    });
    expect(JSON.stringify(read)).not.toContain(directory);

    expect(
      await invoke('assets:read', { manuscriptId: other.manuscriptId, sha256: imported.sha256 }),
    ).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
  });
});
