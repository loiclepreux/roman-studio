import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

const TEXT = 'Il était une fois un roman fictif.';
let launched: LaunchedApp | undefined;

afterEach(async () => {
  await launched?.close();
  launched = undefined;
});

/** Remplace la fenêtre de choix du système par un choix fictif. */
async function start(env?: Record<string, string>): Promise<{ app: LaunchedApp; file: string }> {
  const app = await launchApp(env === undefined ? {} : { env });
  launched = app;
  const file = join(app.userData, 'chapitre-fictif.txt');
  writeFileSync(file, TEXT);

  await app.app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, file);

  return { app, file };
}

const invoke = (app: LaunchedApp, command: string, payload: unknown) =>
  app.page.evaluate(
    ([name, value]) =>
      window.romanStudio.invoke(name, { requestId: crypto.randomUUID(), payload: value }),
    [command, payload] as const,
  );

async function choose(app: LaunchedApp): Promise<string> {
  const response = (await invoke(app, 'files:choose', {})) as { data: { token: string } };
  return response.data.token;
}

describe('Jetons de fichier et worker isolé (REQ-FUN-013.03, 007.04)', () => {
  it('depuis l’écran : choix, puis analyse par le worker isolé', async () => {
    const { app } = await start();

    // Analyse de démonstration : section Diagnostic des Réglages (L05.03).
    await app.page.click('nav button:has-text("Réglages")');
    await app.page.click('text=Analyser un fichier texte…');
    await app.page.waitForSelector('[data-testid=inspection]:has-text("mots")');

    expect(await app.page.textContent('[data-testid=inspection]')).toBe(
      'chapitre-fictif.txt : 7 mots, 34 caractères',
    );
  });

  it('la fenêtre ne reçoit jamais le chemin ; jeton réutilisé refusé et journalisé', async () => {
    const { app, file } = await start();
    const token = await choose(app);

    const first = await invoke(app, 'files:inspect', { token });
    const second = await invoke(app, 'files:inspect', { token });

    expect(first).toMatchObject({ ok: true, data: { words: 7 } });
    expect(second).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(JSON.stringify([first, second])).not.toContain(app.userData);
    expect(app.journal()).toContainEqual(
      expect.objectContaining({ kind: 'token-refused', reason: 'used' }),
    );
    expect(JSON.stringify(app.journal())).not.toContain(file);
    expect(JSON.stringify(app.journal())).not.toContain(token);
  });

  it('jeton expiré : import refusé (CA-013.03)', async () => {
    const { app } = await start({ ROMAN_STUDIO_TEST_TOKEN_TTL_MS: '500' });
    const token = await choose(app);
    await new Promise((resolve) => setTimeout(resolve, 800));

    expect(await invoke(app, 'files:inspect', { token })).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN', message: 'Jeton de fichier invalide ou expiré.' },
    });
    expect(app.journal()).toContainEqual(
      expect.objectContaining({ kind: 'token-refused', reason: 'expired' }),
    );
  });

  it('choix annulé : message affiché, aucun jeton', async () => {
    const { app } = await start();
    await app.app.evaluate(({ dialog }) => {
      dialog.showOpenDialog = () => Promise.resolve({ canceled: true, filePaths: [] });
    });

    // Analyse de démonstration : section Diagnostic des Réglages (L05.03).
    await app.page.click('nav button:has-text("Réglages")');
    await app.page.click('text=Analyser un fichier texte…');
    await app.page.waitForSelector('[data-testid=inspection]:has-text("annulé")');

    expect(await app.page.textContent('[data-testid=inspection]')).toBe('Choix de fichier annulé.');
  });
});
