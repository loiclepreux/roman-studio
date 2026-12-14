import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

const MARKER = 'CONTENU-SECRET-FICTIF';
let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp();
});

afterAll(async () => {
  await launched.close();
});

describe('Scénario de réception du chapitre 13', () => {
  it('canal inconnu, chemin hors racine, message trop gros : trois refus journalisés sans contenu', async () => {
    const { page } = launched;

    const unknown = await page.evaluate(
      (marker) =>
        window.romanStudio.invoke('inconnu:commande', {
          requestId: crypto.randomUUID(),
          payload: { texte: marker },
        }),
      MARKER,
    );
    const outside = await page.evaluate(
      async () => (await fetch('app://roman-studio/..%2F..%2F..%2Fdata%2Froman-studio.db')).status,
    );
    const tooLarge = await page.evaluate(
      (marker) =>
        window.romanStudio.invoke('system:status', {
          requestId: crypto.randomUUID(),
          payload: { texte: marker.repeat(60_000) },
        }),
      MARKER,
    );

    expect(unknown).toMatchObject({
      ok: false,
      error: { code: 'INVALID', message: 'Commande inconnue.' },
    });
    expect(outside).toBe(404);
    expect(tooLarge).toMatchObject({
      ok: false,
      error: { code: 'INVALID', message: 'Message trop volumineux.' },
    });

    const journal = launched.journal();
    const refusals = journal.filter(
      (entry) => entry['outcome'] === 'INVALID' || entry['kind'] === 'path-outside-root',
    );

    expect(refusals).toHaveLength(3);
    expect(JSON.stringify(journal)).not.toContain(MARKER);
  });
});
