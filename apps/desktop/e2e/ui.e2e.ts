import { AxeBuilder } from '@axe-core/playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp();
  // Relevé des violations de la politique de sécurité du contenu.
  await launched.page.evaluate(() => {
    const store = globalThis as unknown as { rsViolations: string[] };
    store.rsViolations = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      store.rsViolations.push(event.violatedDirective);
    });
  });
});

afterAll(async () => {
  await launched.close();
});

/** Contrôle axe-core : règles WCAG 2.1 niveaux A et AA. */
async function accessibilityViolations() {
  // Mode sans nouvel onglet : Electron n'en ouvre pas pour l'outil.
  const results = await new AxeBuilder({ page: launched.page as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

const focused = () =>
  launched.page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    const style = element === null ? null : getComputedStyle(element);
    return {
      text: element?.textContent ?? '',
      inDialog: element?.closest('[role=dialog]') !== null,
      outline: style === null ? '' : `${style.outlineStyle} ${style.outlineColor}`,
    };
  });

describe('Royal Midnight au premier démarrage (L05.01 ; CA-017.01)', () => {
  it('palette appliquée : fond nuit, texte ivoire doré', async () => {
    const colors = await launched.page.evaluate(() => {
      const style = getComputedStyle(document.documentElement);
      return [style.backgroundColor, style.color];
    });

    expect(colors).toEqual(['rgb(16, 22, 34)', 'rgb(233, 214, 173)']);
  });
});

describe('Accessibilité de l’écran (L05.01 ; REQ-FUN-018.02, 024.02)', () => {
  it('axe-core : aucune violation WCAG 2.1 A et AA', async () => {
    expect(await accessibilityViolations()).toEqual([]);
  });
});

describe('Dialogue parcouru au clavier (L05.01 ; CA-018.02, CA-024.03)', () => {
  it('focus visible, fenêtre libellée, focus enfermé, Échap rend le focus', async () => {
    const { page } = launched;
    await page.evaluate(() => {
      (document.activeElement as HTMLElement | null)?.blur();
    });

    // Tab jusqu'au bouton « À propos » (après le lien d'évitement et la navigation).
    for (let step = 0; step < 20 && (await focused()).text !== 'À propos'; step += 1) {
      await page.keyboard.press('Tab');
    }
    expect(await focused()).toMatchObject({
      text: 'À propos',
      outline: 'solid rgb(201, 166, 107)',
    });

    await page.keyboard.press('Enter');
    await page.waitForSelector('[role=dialog]');
    expect(await page.getAttribute('[role=dialog]', 'aria-labelledby')).not.toBeNull();
    expect(await page.textContent('[role=dialog] h2')).toBe('À propos de Roman Studio');
    expect((await focused()).inDialog).toBe(true);

    // Fenêtre ouverte : toujours accessible.
    expect(await accessibilityViolations()).toEqual([]);

    for (let step = 0; step < 5; step += 1) {
      await page.keyboard.press('Tab');
      expect((await focused()).inDialog).toBe(true);
    }

    await page.keyboard.press('Escape');
    await page.waitForSelector('[role=dialog]', { state: 'detached' });
    expect((await focused()).text).toBe('À propos');
  });

  it('ouvrir la fenêtre ne provoque aucune violation de la politique de sécurité', async () => {
    expect(
      await launched.page.evaluate(
        () => (globalThis as unknown as { rsViolations: string[] }).rsViolations,
      ),
    ).toEqual([]);
  });
});

describe('Politique de sécurité toujours stricte (L05.01 ; REQ-FUN-013.04)', () => {
  it('une feuille de style sans le code du chargement reste bloquée', async () => {
    const applied = await launched.page.evaluate(() => {
      const style = document.createElement('style');
      style.textContent = 'body { background: rgb(255, 0, 0) !important; }';
      document.head.append(style);
      return getComputedStyle(document.body).backgroundColor;
    });

    expect(applied).not.toBe('rgb(255, 0, 0)');
    await launched.page.waitForFunction(() =>
      (globalThis as unknown as { rsViolations: string[] }).rsViolations.includes('style-src-elem'),
    );
  });

  it('un code neuf à chaque chargement de la fenêtre', async () => {
    const { page } = launched;
    const code = () => page.getAttribute('meta[name="rs-style-nonce"]', 'content');
    const first = await code();

    await page.reload();
    await page.waitForSelector('[data-testid=offline]');
    const second = await code();

    expect(first).toMatch(/^[A-Za-z0-9+/]{24}$/u);
    expect(second).toMatch(/^[A-Za-z0-9+/]{24}$/u);
    expect(second).not.toBe(first);
  });
});

describe('Jetons (L05.01 ; CA-018.01)', () => {
  it('modifier le jeton or met à jour les boutons qui s’y rattachent', async () => {
    const { page } = launched;
    const border = () =>
      page.evaluate(() => {
        const button = [...document.querySelectorAll('button')].find((element) =>
          element.textContent?.includes('Nouveau roman'),
        );
        // Bouton principal : fond or.
        return button === undefined ? '' : getComputedStyle(button).backgroundColor;
      });

    expect(await border()).toBe('rgb(201, 166, 107)');
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--rs-color-accent', '#B08D57');
    });
    expect(await border()).toBe('rgb(176, 141, 87)');
  });
});
