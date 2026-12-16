import { AxeBuilder } from '@axe-core/playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Bibliothèque depuis la fenêtre, sur un profil vierge (L05.03 ;
 * CA-001.01, CA-001.02, CA-019.01, CA-019.02). Titres fictifs.
 */

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp();
});

afterAll(async () => {
  await launched.close();
});

const page = () => launched.page;
const nav = (label: string) =>
  page().locator('nav[aria-label="Navigation principale"] button', { hasText: label });

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

const cards = () => page().locator('[data-testid=novel-card]');

async function createNovel(title: string) {
  await page().click('button:has-text("Nouveau roman")');
  await page().waitForSelector('[role=dialog]');
  await page().fill('[role=dialog] input:not([type=radio])', title);
  await page().keyboard.press('Enter');
  await page().waitForSelector('[role=dialog]', { state: 'detached' });
}

describe('Bibliothèque (L05.03)', () => {
  it('profil vierge : bibliothèque vide, création sans compte ni réseau (CA-001.02)', async () => {
    await page().waitForSelector('.library__empty');
    expect(await page().textContent('main h1')).toBe('Bibliothèque');

    await page().click('button:has-text("Nouveau roman")');
    await page().waitForSelector('[role=dialog]');
    // Un seul champ à remplir : le titre (plus le type, roman par défaut).
    // Ni compte, ni e-mail, ni mot de passe.
    expect(await page().locator('[role=dialog] input:not([type=radio])').count()).toBe(1);
    expect(
      await page().locator('[role=dialog] input[type=radio]:checked').getAttribute('value'),
    ).toBe('roman');
    expect(
      await page()
        .locator('[role=dialog] input[type=email], [role=dialog] input[type=password]')
        .count(),
    ).toBe(0);
    expect(await accessibilityViolations()).toEqual([]);

    // Titre vide : message, rien de créé.
    await page().click('[role=dialog] button:has-text("Créer le roman")');
    expect(await page().textContent('[role=dialog] [role=alert]')).toBe(
      'Le titre est obligatoire.',
    );
    await page().keyboard.press('Escape');
    await page().waitForSelector('[role=dialog]', { state: 'detached' });

    await createNovel('L’Éclat des marées');
    await page().waitForSelector('[data-testid=novel-card]');
    expect(await cards().count()).toBe(1);

    const status = await page().evaluate(() =>
      window.romanStudio.invoke('system:status', { requestId: crypto.randomUUID(), payload: {} }),
    );
    expect(status).toMatchObject({ ok: true, data: { blockedRequests: 0 } });
    expect(launched.journal().filter((entry) => entry['kind'] === 'request-blocked')).toEqual([]);
  });

  it('trois romans, une recherche : trois fiches et un résultat exact (CA-001.01, CA-019.01)', async () => {
    await createNovel('Le Phare fictif');
    await createNovel('Neige d’essai');
    await page().waitForFunction(
      () => document.querySelectorAll('[data-testid=novel-card]').length === 3,
    );

    expect(await cards().locator('h2').allTextContents()).toEqual([
      'Neige d’essai',
      'Le Phare fictif',
      'L’Éclat des marées',
    ]);
    for (const title of ['Neige d’essai', 'Le Phare fictif', 'L’Éclat des marées']) {
      expect(await page().locator(`button[aria-label="Ouvrir ${title}"]`).isVisible()).toBe(true);
    }

    await page().fill('input[type=search]', 'eclat');
    await page().waitForFunction(
      () => document.querySelectorAll('[data-testid=novel-card]').length === 1,
    );
    expect(await cards().locator('h2').allTextContents()).toEqual(['L’Éclat des marées']);
    expect(await page().textContent('[data-testid=library-count]')).toBe('1 ouvrage');
    expect(await accessibilityViolations()).toEqual([]);

    await page().fill('input[type=search]', '');
  });

  it('roman ouvert conservé d’un atelier à l’autre (CA-019.02)', async () => {
    await page().click('button[aria-label="Ouvrir Le Phare fictif"]');
    expect(await page().textContent('main h1')).toBe('Écriture');
    expect(await page().textContent('[data-testid=writing-title]')).toBe('Le Phare fictif');
    expect(await page().textContent('[data-testid=current-novel]')).toBe('Le Phare fictif');

    await nav('Réglages').click();
    expect(await page().textContent('main h1')).toBe('Réglages');
    expect(await page().textContent('[data-testid=current-novel]')).toBe('Le Phare fictif');

    await nav('Écriture').click();
    expect(await page().textContent('[data-testid=writing-title]')).toBe('Le Phare fictif');
  });

  it('fenêtre rechargée : les romans sont toujours dans la bibliothèque', async () => {
    await page().reload();
    await page().waitForFunction(
      () => document.querySelectorAll('[data-testid=novel-card]').length === 3,
    );
    expect(await cards().count()).toBe(3);
  });
});
