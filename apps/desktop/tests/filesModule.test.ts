import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import {
  CommandBus,
  MemoryIdempotencyStore,
  MemoryJournal,
  ModuleRegistry,
} from '@roman-studio/core';

import { FileTokenStore } from '../src/main/fileTokens.ts';
import { filesModule, INSPECT_MAX_BYTES } from '../src/main/filesModule.ts';
import { inspectText } from '../src/worker/inspect.ts';

let directory: string;

beforeAll(() => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  directory = mkdtempSync(join(tmpdir(), 'rs-poc-l03-files-'));
  writeFileSync(join(directory, 'chapitre.txt'), 'Il était une fois un roman fictif.');
  writeFileSync(join(directory, 'binaire.txt'), Buffer.from([0xff, 0xfe, 0x00, 0xc3]));
  writeFileSync(join(directory, 'gros.txt'), Buffer.alloc(INSPECT_MAX_BYTES + 1, 0x61));
});

afterAll(() => {
  rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

let sequence = 0;

function setup(options: { chosen?: string; inspect?: (text: string) => Promise<unknown> } = {}) {
  const registry = new ModuleRegistry();
  registry.register(
    filesModule({
      tokens: new FileTokenStore(),
      chooseFile: () => Promise.resolve(options.chosen),
      inspect: options.inspect ?? ((text) => Promise.resolve(inspectText(text))),
    }),
  );
  const bus = new CommandBus(registry, {
    idempotency: new MemoryIdempotencyStore(),
    journal: new MemoryJournal(),
  });

  return (command: string, payload: unknown) => {
    sequence += 1;
    const requestId = `11111111-1111-4111-8111-${sequence.toString(16).padStart(12, '0')}`;
    return bus.dispatch(command, { requestId, payload });
  };
}

async function tokenFor(invoke: ReturnType<typeof setup>): Promise<string> {
  const chosen = await invoke('files:choose', {});

  if (!chosen.ok) {
    throw new Error('choix attendu');
  }

  return (chosen.data as { token: string }).token;
}

describe('Choix et inspection par jeton (REQ-FUN-013.03, 007.04)', () => {
  it('la fenêtre reçoit un jeton et un nom, jamais le chemin', async () => {
    const path = join(directory, 'chapitre.txt');
    const invoke = setup({ chosen: path });

    const chosen = await invoke('files:choose', {});
    expect(chosen).toMatchObject({
      ok: true,
      data: { name: 'chapitre.txt', expiresInMs: 300_000 },
    });
    expect(JSON.stringify(chosen)).not.toContain(directory);

    const token = (chosen as { data: { token: string } }).data.token;
    const inspected = await invoke('files:inspect', { token });
    expect(inspected).toEqual({
      ok: true,
      data: { name: 'chapitre.txt', bytes: 35, characters: 34, words: 7 },
    });
    expect(JSON.stringify(inspected)).not.toContain(directory);
  });

  it('jeton réutilisé : FORBIDDEN', async () => {
    const invoke = setup({ chosen: join(directory, 'chapitre.txt') });
    const token = await tokenFor(invoke);
    await invoke('files:inspect', { token });

    expect(await invoke('files:inspect', { token })).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN', message: 'Jeton de fichier invalide ou expiré.' },
    });
  });

  it('chemin à la place d’un jeton : rejeté avant tout accès', async () => {
    const invoke = setup();

    expect(await invoke('files:inspect', { token: join(directory, 'chapitre.txt') })).toMatchObject(
      {
        ok: false,
        error: { code: 'INVALID' },
      },
    );
  });

  it('choix annulé : CANCELLED', async () => {
    expect(await setup()('files:choose', {})).toMatchObject({
      ok: false,
      error: { code: 'CANCELLED' },
    });
  });

  it.each([
    ['fichier non UTF-8', 'binaire.txt', 'INVALID'],
    ['fichier trop volumineux', 'gros.txt', 'INVALID'],
    ['fichier disparu', 'absent.txt', 'NOT_FOUND'],
  ])('%s : %s, sans chemin dans le message', async (_label, name, code) => {
    const invoke = setup({ chosen: join(directory, name) });
    const response = await invoke('files:inspect', { token: await tokenFor(invoke) });

    expect(response).toMatchObject({ ok: false, error: { code } });
    expect(JSON.stringify(response)).not.toContain(directory);
  });

  it('réponse invalide du worker : IO_ERROR', async () => {
    const invoke = setup({
      chosen: join(directory, 'chapitre.txt'),
      inspect: () => Promise.resolve({ characters: -1 }),
    });

    expect(await invoke('files:inspect', { token: await tokenFor(invoke) })).toMatchObject({
      ok: false,
      error: { code: 'IO_ERROR' },
    });
  });
});
