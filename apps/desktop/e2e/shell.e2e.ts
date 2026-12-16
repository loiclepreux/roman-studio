import { AxeBuilder } from '@axe-core/playwright';
import type { BrowserWindow } from 'electron';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp();
});

afterAll(async () => {
  await launched.close();
});

const nav = (label: string) =>
  launched.page.locator('nav[aria-label="Navigation principale"] button', { hasText: label });

const heading = () => launched.page.textContent('main h1');

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: launched.page as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

const zoomFactor = () =>
  launched.app.evaluate(({ BrowserWindow: windows }) =>
    (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.getZoomFactor(),
  );

/** Touche envoyée comme une vraie frappe (passe par le gestionnaire de raccourcis). */
const press = (keyCode: string) =>
  launched.app.evaluate(({ BrowserWindow: windows }, key) => {
    const contents = (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents;
    contents?.sendInputEvent({ type: 'keyDown', keyCode: key, modifiers: ['control'] });
    contents?.sendInputEvent({ type: 'keyUp', keyCode: key, modifiers: ['control'] });
  }, keyCode);

const setZoom = (factor: number) =>
  launched.app.evaluate(({ BrowserWindow: windows }, value) => {
    (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(value);
  }, factor);

describe('Navigation des ateliers (L05.02 ; CA-001.03)', () => {
  it('ateliers présents : ouverts ; ateliers sans module : signalés, ne s’ouvrent pas', async () => {
    expect(await heading()).toBe('Bibliothèque');
    expect(await nav('Bibliothèque').getAttribute('aria-current')).toBe('page');

    for (const label of [
      'Correction',
      'Personnages et univers',
      'Chronologie',
      'Création graphique',
      'Publication',
    ]) {
      expect(await nav(label).getAttribute('aria-disabled')).toBe('true');
      expect(await nav(label).textContent()).toContain('bientôt disponible');
    }

    // Clic forcé sur une entrée indisponible : rien ne s'ouvre.
    await nav('Correction').click({ force: true });
    expect(await heading()).toBe('Bibliothèque');

    await nav('Écriture').click();
    expect(await heading()).toBe('Écriture');
    expect(await nav('Écriture').getAttribute('aria-current')).toBe('page');
    expect(await nav('Bibliothèque').getAttribute('aria-current')).toBeNull();

    await nav('Réglages').click();
    expect(await heading()).toBe('Réglages');
    await launched.page.waitForSelector('[data-testid=privacy-profile]');
    expect(await launched.page.textContent('[data-testid=privacy-profile]')).toBe('Local strict');

    // La barre d'état reste visible sur chaque page.
    expect(await launched.page.textContent('[data-testid=schema-version]')).toMatch(
      /^schéma \d+$/u,
    );
  });

  it('axe-core : aucune violation sur Bibliothèque, Écriture et Réglages', async () => {
    for (const label of ['Bibliothèque', 'Écriture', 'Réglages']) {
      await nav(label).click();
      expect(await accessibilityViolations(), label).toEqual([]);
    }

    await nav('Bibliothèque').click();
  });

  it('logo provisoire affiché, avec son nom', async () => {
    const logo = await launched.page.evaluate(() => {
      const image = document.querySelector<HTMLImageElement>('img[alt="Logo de Roman Studio"]');
      return image === null ? null : image.naturalWidth;
    });

    expect(logo).toBeGreaterThan(0);
  });
});

describe('Clavier (L05.02 ; CA-024.03)', () => {
  it('lien d’évitement, puis tout se parcourt avec Tab sans impasse', async () => {
    const { page } = launched;
    const active = () => page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
    const tabTo = async (label: string) => {
      for (let step = 0; step < 30 && (await active()) !== label; step += 1) {
        await page.keyboard.press('Tab');
      }
      expect(await active()).toBe(label);
    };

    await tabTo('Aller au contenu');
    expect(
      await page.evaluate(
        () => (document.activeElement as HTMLElement).getBoundingClientRect().top,
      ),
    ).toBeGreaterThanOrEqual(0);
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('contenu');

    await tabTo('Aller au contenu');
    const visited: string[] = [];

    // 60 pressions : deux tours complets de la page (vues de la bibliothèque
    // ajoutées en L06.01).
    for (let step = 0; step < 60; step += 1) {
      await page.keyboard.press('Tab');
      visited.push(await active());
    }

    for (const label of [
      'Aller au contenu',
      'Bibliothèque',
      'Écriture',
      'Correction',
      'Réglages',
      'À propos',
      'Nouveau roman',
      'En cours',
      'Archives',
      'Corbeille',
    ]) {
      expect(
        visited.some((text) => text.startsWith(label)),
        label,
      ).toBe(true);
    }

    // Le parcours revient au début : aucune impasse.
    expect(visited.filter((text) => text === 'Aller au contenu').length).toBeGreaterThanOrEqual(2);
  });
});

describe('Zoom (L05.02 ; CA-024.01)', () => {
  it('Ctrl + « + » agrandit, Ctrl + « 0 » rétablit', async () => {
    await press('=');
    await expect.poll(zoomFactor).toBe(1.1);
    await press('-');
    await press('-');
    await expect.poll(zoomFactor).toBe(0.9);
    await press('0');
    await expect.poll(zoomFactor).toBe(1);
  });

  it('à 200 % : navigation repliée en haut, actions essentielles visibles et accessibles', async () => {
    const { page } = launched;
    await setZoom(2);
    await expect.poll(zoomFactor).toBe(2);
    await page.waitForFunction(() => window.innerWidth <= 760);

    const layout = await page.evaluate(() => {
      const navigation = document.querySelector('nav')?.getBoundingClientRect();
      return {
        navTop: navigation?.top ?? -1,
        navWidth: navigation?.width ?? 0,
        viewport: document.documentElement.clientWidth,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      };
    });
    expect(layout.navTop).toBe(0);
    expect(Math.abs(layout.navWidth - layout.viewport)).toBeLessThanOrEqual(1);
    expect(layout.overflow).toBeLessThanOrEqual(0);

    for (const label of ['Bibliothèque', 'Écriture', 'Réglages', 'À propos', 'Nouveau roman']) {
      const button = page.locator('button', { hasText: label }).first();
      await button.scrollIntoViewIfNeeded();
      expect(await button.isVisible(), label).toBe(true);
      const box = await button.boundingBox();
      expect(box === null ? -1 : box.x + box.width, label).toBeLessThanOrEqual(layout.viewport + 1);
    }

    await nav('Réglages').click();
    expect(await heading()).toBe('Réglages');
    expect(await accessibilityViolations()).toEqual([]);

    await setZoom(1);
    await nav('Bibliothèque').click();
  });
});
