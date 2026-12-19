import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import { afterEach, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Restauration complète dans l'application (L08.05 ; REQ-FUN-073.04) :
 * confirmation, sauvegarde « avant restauration », redémarrage, bascule au
 * démarrage, message ; sauvegarde abîmée refusée. Données fictives
 * uniquement. L'application s'arrête d'elle-même ; l'essai la relance.
 */

const NO_RELAUNCH = { ROMAN_STUDIO_TEST_NO_RELAUNCH: '1' };
let launched: LaunchedApp | undefined;

afterEach(async () => {
  await launched?.close();
  launched = undefined;
});

const page = () => {
  if (launched === undefined) {
    throw new Error('Application non lancée.');
  }
  return launched.page;
};

const panel = () => page().locator('section.backups');
const titles = () => page().locator('[data-testid=novel-card] h2').allTextContents();
const folder = (app: LaunchedApp) => join(app.workspace, 'Sauvegardes');
const archives = (app: LaunchedApp) =>
  readdirSync(folder(app)).filter((name) => name.endsWith('.rsbackup'));

async function createNovel(title: string) {
  await page().click('nav button:has-text("Bibliothèque")');
  await page().click('button:has-text("Nouveau roman")');
  await page().waitForSelector('[role=dialog]');
  await page().fill('[role=dialog] input:not([type=radio])', title);
  await page().keyboard.press('Enter');
  await page().waitForSelector('[role=dialog]', { state: 'detached' });
}

async function openSettings() {
  await page().click('nav button:has-text("Réglages")');
  await panel().waitFor();
}

async function saveNow() {
  await panel().getByRole('button', { name: 'Sauvegarder maintenant' }).click();
  await panel().locator('[data-state=success]').waitFor();
}

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

describe('Restauration complète (L08.05)', () => {
  it('confirmer : sauvegarde « avant restauration », redémarrage, espace revenu, message', async () => {
    launched = await launchApp({ env: NO_RELAUNCH });
    const first = launched;
    await createNovel('Le Roman sauvegardé');
    await openSettings();
    await saveNow();
    await createNovel('Le Roman écrit après');
    expect(await titles()).toHaveLength(2);

    await openSettings();
    const restoreButton = panel().getByRole('button', { name: /^Restaurer la sauvegarde du / });
    await restoreButton.focus();
    await page().keyboard.press('Enter');
    const dialog = page().locator('[role=dialog]');
    await dialog.waitFor();
    expect(await dialog.textContent()).toContain(
      'Tout l’espace (romans, images, documents importés) reviendra à cet état. L’état actuel sera d’abord sauvegardé : rien ne sera perdu. L’application redémarrera.',
    );
    expect(await accessibilityViolations()).toEqual([]);

    const exited = new Promise((resolve) => first.app.process().once('exit', resolve));
    await dialog.getByRole('button', { name: 'Restaurer et redémarrer' }).click();
    await exited;
    // Sauvegarde d'avant + sauvegarde « avant restauration » (la plus récente gardée).
    expect(archives(first).length).toBeGreaterThanOrEqual(1);

    launched = await launchApp({ userData: first.userData });
    await page().waitForSelector('[data-testid=novel-card]');
    expect(await titles()).toEqual(['Le Roman sauvegardé']);

    const notice = page().locator('[data-testid=restore-notice]');
    await notice.waitFor();
    expect(await notice.locator('[role=status]').textContent()).toMatch(
      /^Espace restauré à l’état du \d{2}\/\d{2}\/\d{4} à \d{2}:\d{2}\. L’état précédent est gardé dans la sauvegarde du \d{2}\/\d{2}\/\d{4} à \d{2}:\d{2}\./u,
    );
    expect(await accessibilityViolations()).toEqual([]);
    await notice.getByRole('button', { name: 'Compris' }).click();
    await notice.waitFor({ state: 'detached' });

    const zone = join(launched.workspace, '.restauration');
    expect(existsSync(zone) ? readdirSync(zone) : []).toEqual([]);
    const events = launched.journal().filter((entry) => entry['type'] === 'backup');
    expect(events).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ trigger: 'restore', outcome: 'published' }),
        expect.objectContaining({ trigger: 'startup', outcome: 'restored' }),
      ]),
    );
    const journal = JSON.stringify(launched.journal());
    expect(journal).not.toContain('Le Roman');
    expect(journal).not.toContain(launched.workspace);

    // L'état d'avant la restauration est dans la liste, restaurable à son tour.
    // La liste se charge après l'ouverture des Réglages : on attend sa première ligne
    // (constat L09.02 : compter tout de suite échouait parfois).
    await openSettings();
    await panel().locator('[data-testid=backup-list] tbody tr').first().waitFor();
    expect(await panel().locator('[data-testid=backup-list] tbody tr').count()).toBeGreaterThan(0);
  });

  it('CA-073.04 — sauvegarde abîmée : refusée avec un message clair, espace actuel intact', async () => {
    launched = await launchApp({ env: NO_RELAUNCH });
    const app = launched;
    await createNovel('Le Roman intact');
    await openSettings();
    await saveNow();

    const [name] = archives(app);
    const path = join(folder(app), name ?? '');
    const bytes = readFileSync(path);
    const middle = Math.floor(bytes.length / 2);
    bytes[middle] = (bytes[middle] ?? 0) ^ 0xff;
    writeFileSync(path, bytes);

    await panel()
      .getByRole('button', { name: /^Restaurer la sauvegarde du / })
      .click();
    const dialog = page().locator('[role=dialog]');
    await dialog.getByRole('button', { name: 'Restaurer et redémarrer' }).click();
    await dialog.locator('[role=alert]').waitFor();
    expect(await dialog.locator('[role=alert]').textContent()).toBe(
      'Cette sauvegarde est abîmée : restauration refusée. Votre espace actuel est intact.',
    );

    // Échap ferme la fenêtre ; l'application tourne, rien n'a changé.
    await page().keyboard.press('Escape');
    await dialog.waitFor({ state: 'detached' });
    await page().click('nav button:has-text("Bibliothèque")');
    await page().waitForSelector('[data-testid=novel-card]');
    expect(await titles()).toEqual(['Le Roman intact']);
    expect(existsSync(join(app.userData, 'sauvegarde', 'restauration.json'))).toBe(false);
    const zone = join(app.workspace, '.restauration');
    expect(existsSync(zone) ? readdirSync(zone) : []).toEqual([]);
  });
});
