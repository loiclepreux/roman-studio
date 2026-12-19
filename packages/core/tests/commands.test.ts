import { beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';

import { MESSAGE_MAX_BYTES, NIL_UUID, type Response } from '@roman-studio/shared';

import { CommandBus } from '../src/commands.ts';
import { MemoryIdempotencyStore, MemoryJournal, MemoryRepository } from '../src/memory.ts';
import { defineCommand, ModuleRegistry } from '../src/modules.ts';
import { noteModule, UnavailableRepository, type Note } from './fixtures/noteModule.ts';

const REQUEST = '11111111-1111-4111-8111-111111111111';
const COMMAND = '22222222-2222-4222-8222-222222222222';
const OTHER = '33333333-3333-4333-8333-333333333333';

let repository: MemoryRepository<Note>;
let journal: MemoryJournal;
let bus: CommandBus;

function create(repo: MemoryRepository<Note> | UnavailableRepository = repository): CommandBus {
  const registry = new ModuleRegistry();
  registry.register(noteModule(repo));
  return new CommandBus(registry, { idempotency: new MemoryIdempotencyStore(), journal });
}

function errorOf(response: Response<unknown>) {
  if (response.ok) {
    throw new Error('Une erreur était attendue.');
  }
  return response.error;
}

beforeEach(() => {
  repository = new MemoryRepository<Note>();
  journal = new MemoryJournal();
  bus = create();
});

describe('Commandes typées (REQ-FUN-010.01)', () => {
  it('exécute une commande valide', async () => {
    const response = await bus.dispatch('note:create', {
      requestId: REQUEST,
      commandId: COMMAND,
      payload: { title: 'Note fictive' },
    });

    expect(response.ok).toBe(true);
    expect(repository.writes).toBe(1);
    expect(await bus.dispatch('note:list', { requestId: REQUEST, payload: {} })).toEqual({
      ok: true,
      data: ['Note fictive'],
    });
  });

  it.each([
    ['titre vide', { requestId: REQUEST, commandId: COMMAND, payload: { title: '  ' } }],
    ['champ inconnu', { requestId: REQUEST, commandId: COMMAND, payload: { title: 'a', x: 1 } }],
    ['requestId invalide', { requestId: 'abc', commandId: COMMAND, payload: { title: 'a' } }],
    ['commandId invalide', { requestId: REQUEST, commandId: 'abc', payload: { title: 'a' } }],
    ['sans commandId', { requestId: REQUEST, payload: { title: 'a' } }],
    ['enveloppe absente', null],
    ['propriété inconnue', { requestId: REQUEST, commandId: COMMAND, payload: {}, path: 'C:' }],
  ])('refuse sans aucune modification : %s', async (_label, raw) => {
    const error = errorOf(await bus.dispatch('note:create', raw));

    expect(error.code).toBe('INVALID');
    expect(error.retryable).toBe(false);
    expect(repository.writes).toBe(0);
  });

  it('refuse une commande inconnue', async () => {
    const error = errorOf(await bus.dispatch('note:delete', { requestId: REQUEST, payload: {} }));
    expect(error).toMatchObject({ code: 'INVALID', message: 'Commande inconnue.' });
  });

  it('refuse un message trop volumineux', async () => {
    const error = errorOf(
      await bus.dispatch('note:create', {
        requestId: REQUEST,
        commandId: COMMAND,
        payload: { title: 'x'.repeat(MESSAGE_MAX_BYTES) },
      }),
    );
    expect(error).toMatchObject({ code: 'INVALID', message: 'Message trop volumineux.' });
    expect(repository.writes).toBe(0);
  });

  it('renvoie le requestId reçu, ou NIL_UUID s’il est invalide', async () => {
    expect(errorOf(await bus.dispatch('note:x', { requestId: REQUEST })).requestId).toBe(REQUEST);
    expect(errorOf(await bus.dispatch('note:x', { requestId: 'abc' })).requestId).toBe(NIL_UUID);
  });
});

describe('Idempotence (scénario de réception du chapitre 10)', () => {
  const raw = { requestId: REQUEST, commandId: COMMAND, payload: { title: 'Une seule fois' } };

  it('un même commandId envoyé deux fois : une seule modification, même réponse', async () => {
    const first = await bus.dispatch('note:create', raw);
    const second = await bus.dispatch('note:create', { ...raw, requestId: OTHER });

    expect(second).toEqual(first);
    expect(repository.writes).toBe(1);
    expect(journal.entries.map((entry) => entry.outcome)).toEqual(['ok', 'replayed']);
  });

  it('deux envois simultanés du même commandId : une seule modification', async () => {
    const [one, two] = await Promise.all([
      bus.dispatch('note:create', raw),
      bus.dispatch('note:create', raw),
    ]);

    expect(two).toEqual(one);
    expect(repository.writes).toBe(1);
  });

  it('un commandId réutilisé avec un autre contenu est refusé (CONFLICT)', async () => {
    await bus.dispatch('note:create', raw);
    const error = errorOf(
      await bus.dispatch('note:create', { ...raw, payload: { title: 'Autre titre' } }),
    );

    expect(error.code).toBe('CONFLICT');
    expect(repository.writes).toBe(1);
  });

  it('un échec n’est pas mémorisé : la commande peut être retentée', async () => {
    await bus.dispatch('note:create', { ...raw, payload: { title: '' } });
    const retry = await bus.dispatch('note:create', raw);

    expect(retry.ok).toBe(true);
    expect(repository.writes).toBe(1);
  });
});

describe('Erreurs et journal (REQ-FUN-010.04, RM-010)', () => {
  it('ne renvoie ni chemin, ni trace, ni message interne', async () => {
    const app = errorOf(
      await bus.dispatch('note:fail', { requestId: REQUEST, payload: { kind: 'app' } }),
    );
    expect(app).toEqual({
      code: 'NOT_FOUND',
      message: 'Note introuvable dans [chemin]',
      requestId: REQUEST,
      retryable: false,
    });

    const internal = errorOf(
      await bus.dispatch('note:fail', { requestId: REQUEST, payload: { kind: 'internal' } }),
    );
    expect(internal).toEqual({
      code: 'IO_ERROR',
      message: "L'opération n'a pas pu aboutir.",
      requestId: REQUEST,
      retryable: true,
    });
    expect(JSON.stringify(internal)).not.toMatch(/manuscrit|sk-123|stack/u);
  });

  it('journalise chaque commande sans son contenu', async () => {
    await bus.dispatch('note:create', {
      requestId: REQUEST,
      commandId: COMMAND,
      payload: { title: 'Titre très secret' },
    });
    await bus.dispatch('note:create', { requestId: REQUEST, payload: { title: 'Autre secret' } });

    expect(journal.entries).toHaveLength(2);
    expect(journal.entries[0]).toMatchObject({
      requestId: REQUEST,
      commandId: COMMAND,
      command: 'note:create',
      outcome: 'ok',
    });
    expect(journal.entries[1]).toMatchObject({ outcome: 'INVALID', commandId: undefined });
    expect(JSON.stringify(journal.entries)).not.toMatch(/secret/u);
  });
});

describe('Ports et adaptateurs (REQ-FUN-011.01, 011.03)', () => {
  it('le service fonctionne avec un dépôt en mémoire, sans SQLite ni Electron', async () => {
    const response = await bus.dispatch('note:create', {
      requestId: REQUEST,
      commandId: COMMAND,
      payload: { title: 'Sans base' },
    });
    expect(response.ok).toBe(true);
    expect((await repository.list()).map((note) => note.title)).toEqual(['Sans base']);
  });

  it('un stockage indisponible renvoie une erreur contrôlée', async () => {
    const failing = create(new UnavailableRepository());
    const error = errorOf(
      await failing.dispatch('note:create', {
        requestId: REQUEST,
        commandId: COMMAND,
        payload: { title: 'Perdue ?' },
      }),
    );

    expect(error).toEqual({
      code: 'IO_ERROR',
      message: 'Stockage indisponible.',
      requestId: REQUEST,
      retryable: true,
    });
  });
});

describe('Commandes hors file (L09.02)', () => {
  /** File d'une transaction à la fois, comme SQLite. */
  const queue = () => {
    let tail: Promise<unknown> = Promise.resolve();
    let open = 0;
    return {
      get open() {
        return open;
      },
      unitOfWork: {
        run<T>(work: () => Promise<T>): Promise<T> {
          const result = tail.then(async () => {
            open += 1;
            try {
              return await work();
            } finally {
              open -= 1;
            }
          });
          tail = result.catch(() => undefined);
          return result;
        },
      },
    };
  };

  it('une longue commande hors file ne bloque pas les autres, ni la transaction', async () => {
    let release: () => void = () => undefined;
    const slow = new Promise<void>((resolve) => {
      release = resolve;
    });
    const files = queue();
    const registry = new ModuleRegistry();
    registry.register(noteModule(repository));
    registry.register({
      id: 'long',
      commands: [
        defineCommand({
          name: 'long:run',
          mutates: false,
          queued: false,
          payload: z.strictObject({}),
          async handle() {
            await slow;
            return { transactions: files.open };
          },
        }),
      ],
    });
    const local = new CommandBus(registry, {
      idempotency: new MemoryIdempotencyStore(),
      journal,
      unitOfWork: files.unitOfWork,
    });

    const running = local.dispatch('long:run', {
      requestId: REQUEST,
      commandId: OTHER,
      payload: {},
    });
    const created = await local.dispatch('note:create', {
      requestId: REQUEST,
      commandId: COMMAND,
      payload: { title: 'Écrite pendant l’export' },
    });

    expect(created.ok).toBe(true);
    release();
    expect(await running).toEqual({ ok: true, data: { transactions: 0 } });
  });

  it('une commande qui modifie des données reste dans la file', () => {
    expect(() =>
      defineCommand({
        name: 'note:hors',
        mutates: true,
        queued: false,
        payload: z.strictObject({}),
        handle: () => Promise.resolve(undefined),
      }),
    ).toThrow(/reste dans la file/u);
  });
});
