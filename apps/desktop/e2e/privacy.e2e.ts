import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp();
});

afterAll(async () => {
  await launched.close();
});

const invoke = (command: string, payload: unknown) =>
  launched.page.evaluate(
    ([name, value]) =>
      window.romanStudio.invoke(name, { requestId: crypto.randomUUID(), payload: value }),
    [command, payload] as const,
  );

describe('Confidentialité dans l’application (L04.04a ; CA-071.01, CA-071.02)', () => {
  it('installation neuve : local strict, aucune autorisation, toute sortie refusée', async () => {
    expect(await invoke('privacy:get', {})).toEqual({
      ok: true,
      data: { profile: 'local-strict', permissions: [] },
    });

    for (const category of ['ia', 'cloud', 'mise-a-jour', 'sauvegarde-distante']) {
      expect(await invoke('privacy:check', { provider: 'fournisseur-fictif', category })).toEqual({
        ok: true,
        data: { allowed: false, reason: 'local-strict' },
      });
    }
  });
});
