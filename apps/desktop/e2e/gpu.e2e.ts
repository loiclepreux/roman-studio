import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Accélération graphique coupée (L09.05 ; constat L09-C2) : le processus
 * graphique de Chromium n'est plus utilisé ; l'écran s'affiche et le
 * texte se saisit comme avant.
 */

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp();
}, 60_000);

afterAll(async () => {
  await launched.close();
});

describe('Accélération graphique (L09-C2)', () => {
  it('accélération coupée ; composition et rendu en logiciel', async () => {
    const { enabled, status } = await launched.app.evaluate(({ app }) => ({
      enabled: app.isHardwareAccelerationEnabled(),
      status: app.getGPUFeatureStatus(),
    }));

    expect(enabled).toBe(false);
    expect(status.gpu_compositing).not.toBe('enabled');
    expect(status.rasterization).not.toBe('enabled');
  });

  it('l’écran reste utilisable : bibliothèque et nouveau roman', async () => {
    const page = launched.page;
    await page.click('button:has-text("Nouveau roman")');
    await page.fill('[role=dialog] input:not([type=radio])', 'Roman fictif');
    await page.keyboard.press('Enter');
    await page.waitForSelector('[data-testid=save-state][data-state=saved]');
    expect(await page.textContent('[data-testid=save-state]')).toBe('Enregistré');
  });
});
