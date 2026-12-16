import { describe, expect, it } from 'vitest';

import { saveLabel, SaveTracker, type SaveState } from '../src/renderer/saving.ts';

/** Promesse contrôlée : simule une sauvegarde lente. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const ok = { ok: true } as const;
const failed = { ok: false, error: { message: 'Espace disque insuffisant.' } } as const;

describe('État de sauvegarde (L05.04 ; CA-019.03)', () => {
  it('sauvegarde lente puis réussie : « en cours », puis « enregistré » (durable)', async () => {
    const tracker = new SaveTracker(() => '2026-12-16T10:00:00.000Z');
    const seen: SaveState['kind'][] = [];
    tracker.subscribe(() => seen.push(tracker.state.kind));
    const slow = deferred<typeof ok>();

    expect(saveLabel(tracker.state)).toBe('Aucune modification');
    const pending = tracker.track(() => slow.promise);
    expect(tracker.state.kind).toBe('saving');
    expect(saveLabel(tracker.state)).toBe('Enregistrement…');

    slow.resolve(ok);
    await pending;
    expect(tracker.state).toEqual({ kind: 'saved', at: '2026-12-16T10:00:00.000Z' });
    expect(saveLabel(tracker.state)).toBe('Enregistré');
    expect(seen).toEqual(['saving', 'saved']);
  });

  it('deux écritures en parallèle : « enregistré » seulement quand les deux sont finies', async () => {
    const tracker = new SaveTracker();
    const first = deferred<typeof ok>();
    const second = deferred<typeof ok>();
    const a = tracker.track(() => first.promise);
    const b = tracker.track(() => second.promise);

    first.resolve(ok);
    await a;
    expect(tracker.state.kind).toBe('saving');
    second.resolve(ok);
    await b;
    expect(tracker.state.kind).toBe('saved');
  });

  it('échec : état explicite ; « Réessayer » relance la même écriture', async () => {
    const tracker = new SaveTracker();
    let attempts = 0;
    const write = () => {
      attempts += 1;
      return Promise.resolve(attempts === 1 ? failed : ok);
    };

    const result = await tracker.track(write);
    expect(result).toEqual(failed);
    expect(tracker.state).toMatchObject({ kind: 'error', message: 'Espace disque insuffisant.' });
    expect(saveLabel(tracker.state)).toBe('Échec de l’enregistrement');

    const state = tracker.state;
    if (state.kind !== 'error') {
      throw new Error('état d’échec attendu');
    }
    state.retry();
    await Promise.resolve();
    await Promise.resolve();
    expect(attempts).toBe(2);
    expect(tracker.state.kind).toBe('saved');
  });

  it('exception pendant l’écriture : échec affiché, exception rendue à l’appelant', async () => {
    const tracker = new SaveTracker();

    await expect(tracker.track(() => Promise.reject(new Error('Panne simulée.')))).rejects.toThrow(
      'Panne simulée.',
    );
    expect(tracker.state).toMatchObject({ kind: 'error', message: 'Panne simulée.' });
  });

  it('« Réessayer » d’un texte de scène : lance la nouvelle écriture fournie, pas l’ancienne demande (L06.03)', async () => {
    const tracker = new SaveTracker();
    let replays = 0;
    let fresh = 0;

    await tracker.track(
      () => {
        replays += 1;
        return Promise.resolve({ ok: false as const, error: { message: 'Disque plein.' } });
      },
      () => {
        fresh += 1;
      },
    );

    const state = tracker.state;
    if (state.kind !== 'error') {
      throw new Error('état d’échec attendu');
    }
    state.retry();
    expect(fresh).toBe(1);
    expect(replays).toBe(1);
  });
});
