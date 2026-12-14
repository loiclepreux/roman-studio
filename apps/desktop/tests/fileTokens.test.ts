import { describe, expect, it } from 'vitest';

import { isAppError } from '@roman-studio/core';

import {
  FILE_TOKEN_PATTERN,
  FILE_TOKEN_TTL_MS,
  FileTokenStore,
  type FilePurpose,
  type TokenRefusalReason,
} from '../src/main/fileTokens.ts';

const PATH = '/fictif/chapitre.txt';

function setup(ttlMs?: number) {
  const clock = { now: 1_000_000 };
  const refusals: TokenRefusalReason[] = [];
  const store = new FileTokenStore({
    now: () => clock.now,
    ...(ttlMs === undefined ? {} : { ttlMs }),
    onRefusal: (reason) => refusals.push(reason),
  });
  return { clock, refusals, store };
}

function refusalOf(action: () => unknown): string {
  try {
    action();
  } catch (error) {
    expect(isAppError(error, 'FORBIDDEN')).toBe(true);
    return (error as Error).message;
  }

  throw new Error('refus attendu');
}

describe('Jetons de fichiers choisis (REQ-FUN-013.03)', () => {
  it('un jeton opaque et unique donne le chemin, une seule fois', () => {
    const { store } = setup();
    const token = store.issue(PATH, 'import');

    expect(token).toMatch(FILE_TOKEN_PATTERN);
    expect(token).not.toContain('chapitre');
    expect(store.issue(PATH, 'import')).not.toBe(token);
    expect(store.consume(token, 'import')).toBe(PATH);
  });

  it('durée de vie par défaut : 5 minutes', () => {
    expect(FILE_TOKEN_TTL_MS).toBe(300_000);
    expect(new FileTokenStore().ttlMs).toBe(300_000);
  });

  it('jeton réutilisé : refusé', () => {
    const { refusals, store } = setup();
    const token = store.issue(PATH, 'import');
    store.consume(token, 'import');

    refusalOf(() => store.consume(token, 'import'));
    expect(refusals).toEqual(['used']);
  });

  it('jeton expiré : refusé, à la milliseconde près (CA-013.03)', () => {
    const { clock, refusals, store } = setup();
    const valid = store.issue(PATH, 'import');
    const expired = store.issue(PATH, 'import');

    clock.now += FILE_TOKEN_TTL_MS - 1;
    expect(store.consume(valid, 'import')).toBe(PATH);

    clock.now += 1;
    refusalOf(() => store.consume(expired, 'import'));
    expect(refusals).toEqual(['expired']);
  });

  it('jeton expiré puis réutilisé : toujours refusé', () => {
    const { clock, refusals, store } = setup();
    const token = store.issue(PATH, 'import');

    clock.now += FILE_TOKEN_TTL_MS;
    refusalOf(() => store.consume(token, 'import'));
    refusalOf(() => store.consume(token, 'import'));
    expect(refusals).toEqual(['expired', 'used']);
  });

  it('jeton présenté pour un autre usage : refusé et brûlé', () => {
    const { refusals, store } = setup();
    const token = store.issue(PATH, 'import');

    refusalOf(() => store.consume(token, 'export' as FilePurpose));
    refusalOf(() => store.consume(token, 'import'));
    expect(refusals).toEqual(['purpose', 'used']);
  });

  it('jeton inconnu : refusé', () => {
    const { refusals, store } = setup();

    refusalOf(() => store.consume('AAAAAAAAAAAAAAAAAAAAAA', 'import'));
    expect(refusals).toEqual(['unknown']);
  });

  it('même message pour tous les refus, sans chemin ni jeton', () => {
    const { clock, store } = setup();
    const used = store.issue(PATH, 'import');
    store.consume(used, 'import');
    const expired = store.issue(PATH, 'import');
    clock.now += FILE_TOKEN_TTL_MS;

    const messages = new Set([
      refusalOf(() => store.consume(used, 'import')),
      refusalOf(() => store.consume(expired, 'import')),
      refusalOf(() => store.consume('inconnu', 'import')),
    ]);

    expect([...messages]).toEqual(['Jeton de fichier invalide ou expiré.']);
  });

  it('mémoire bornée : jetons périmés oubliés, 64 jetons au plus', () => {
    const { clock, refusals, store } = setup();
    const old = store.issue(PATH, 'import');

    clock.now += 2 * FILE_TOKEN_TTL_MS;
    store.issue(PATH, 'import');
    expect(store.size).toBe(1);

    const first = store.issue(PATH, 'import');
    for (let index = 0; index < 70; index += 1) {
      store.issue(PATH, 'import');
    }

    expect(store.size).toBe(64);
    refusalOf(() => store.consume(old, 'import'));
    refusalOf(() => store.consume(first, 'import'));
    expect(refusals).toEqual(['unknown', 'unknown']);
  });
});
