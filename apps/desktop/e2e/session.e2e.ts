import { AxeBuilder } from '@axe-core/playwright';
import { afterAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Assistant, sauvegarde, reprise après redémarrage et indépendance
 * interface / livre (L05.04 ; CA-005.01, CA-019.03, CA-019.04, CA-017.03).
 * Profil vierge, titres fictifs.
 */

let launched: LaunchedApp;
let userData = '';

afterAll(async () => {
  await launched.close();
});

const page = () => launched.page;
const nav = (label: string) =>
  page().locator('nav[aria-label="Navigation principale"] button', { hasText: label });
const text = (selector: string) => page().textContent(selector);

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

async function relaunch() {
  await launched.close({ keepData: true });
  launched = await launchApp({ userData });
}

describe('Premier lancement (L05.04 ; CA-005.01)', () => {
  it('étapes en français, retour possible, accessible ; terminé, il ne revient pas', async () => {
    launched = await launchApp();
    userData = launched.userData;
    await page().waitForSelector('[data-testid=onboarding]');

    expect(await text('.onboarding__step')).toBe('Étape 1 sur 5');
    expect(await text('#onboarding-titre')).toBe('Bienvenue dans Roman Studio');
    expect(await page().locator('button:has-text("Précédent")').isDisabled()).toBe(true);
    expect(await accessibilityViolations()).toEqual([]);

    await page().click('button:has-text("Suivant")');
    expect(await text('#onboarding-titre')).toBe('Vos romans restent sur cet ordinateur');
    await page().click('button:has-text("Précédent")');
    expect(await text('.onboarding__step')).toBe('Étape 1 sur 5');

    // Cinq étapes depuis L09.04 : dossier des romans et sauvegardes (REQ-FUN-076.03).
    for (let step = 0; step < 4; step += 1) {
      await page().click('button:has-text("Suivant")');
    }
    expect(await text('#onboarding-titre')).toBe('Confidentialité : local strict');
    await page().click('button:has-text("Terminer")');
    await page().waitForSelector('[data-testid=onboarding]', { state: 'detached' });
  });
});

describe('Sauvegarde et indépendance du livre (L05.04 ; CA-019.03, CA-017.03)', () => {
  it('création d’un roman : l’indicateur passe à « Enregistré »', async () => {
    expect(await text('[data-testid=save-state]')).toBe('Aucune modification');

    await page().click('button:has-text("Nouveau roman")');
    await page().fill('[role=dialog] input:not([type=radio])', 'Le Phare fictif');
    await page().keyboard.press('Enter');
    await page().waitForSelector('[data-testid=save-state][data-state=saved]');
    expect(await text('[data-testid=save-state]')).toBe('Enregistré');
  });

  it('changer le thème de l’interface ne modifie pas les données du roman', async () => {
    const read = () =>
      page().evaluate(async () => {
        const library = (await window.romanStudio.invoke('manuscripts:library', {
          requestId: crypto.randomUUID(),
          payload: {},
        })) as { data: { novels: { manuscriptId: string }[] } };
        const manuscriptId = library.data.novels[0]?.manuscriptId;
        return JSON.stringify(
          await window.romanStudio.invoke('manuscripts:read', {
            requestId: crypto.randomUUID(),
            payload: { manuscriptId },
          }),
        );
      });

    const before = await read();
    await page().evaluate(() => {
      document.documentElement.style.setProperty('--rs-color-accent', '#B08D57');
      document.documentElement.style.setProperty('--rs-font-interface', 'serif');
    });
    expect(await read()).toBe(before);
    expect(before).toContain('Le Phare fictif');
  });
});

describe('Reprise après redémarrage (L05.04 ; CA-019.04, scénario du chapitre 19)', () => {
  it('fermer après changement de panneau, relancer : reprise proposée, rien d’ouvert sans l’auteur', async () => {
    await page().click('button[aria-label="Ouvrir Le Phare fictif"]');
    await nav('Réglages').click();
    expect(await text('main h1')).toBe('Réglages');

    await relaunch();
    await page().waitForSelector('[data-testid=resume]');

    // Rien n'est rouvert d'office ; l'assistant ne revient pas.
    expect(await text('main h1')).toBe('Bibliothèque');
    expect(await text('[data-testid=current-novel]')).toBe('aucun');
    expect(await page().locator('[data-testid=onboarding]').count()).toBe(0);
    expect(await text('[data-testid=resume]')).toContain('« Le Phare fictif » (Réglages)');
    expect(await accessibilityViolations()).toEqual([]);

    await page().click('[data-testid=resume] button:has-text("Reprendre")');
    expect(await text('main h1')).toBe('Réglages');
    expect(await text('[data-testid=current-novel]')).toBe('Le Phare fictif');
  });

  it('« Ignorer » : la proposition disparaît, rien n’est ouvert', async () => {
    await relaunch();
    await page().waitForSelector('[data-testid=resume]');

    await page().click('[data-testid=resume] button:has-text("Ignorer")');
    expect(await page().locator('[data-testid=resume]').count()).toBe(0);
    expect(await text('[data-testid=current-novel]')).toBe('aucun');
    expect(await text('main h1')).toBe('Bibliothèque');
  });

  it('« Revoir la présentation » depuis les Réglages', async () => {
    await nav('Réglages').click();
    await page().click('button:has-text("Revoir la présentation")');
    await page().waitForSelector('[data-testid=onboarding]');
    expect(await text('main h1')).toBe('Bibliothèque');
  });
});
