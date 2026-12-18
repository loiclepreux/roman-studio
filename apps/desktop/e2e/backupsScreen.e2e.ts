import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import type { BrowserWindow } from 'electron';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Écran « Sauvegardes » dans Réglages (L08.04 ; REQ-FUN-073.03) :
 * « Sauvegarder maintenant », second dossier (clé USB fictive dans le
 * dossier temporaire de l'essai), liste, ouverture des dossiers.
 * Données fictives uniquement.
 */

let launched: LaunchedApp;
let usbKey = '';

beforeAll(async () => {
  launched = await launchApp();
  usbKey = join(launched.userData, 'cle-usb', 'Sauvegardes Roman');
  mkdirSync(usbKey, { recursive: true });
  // Explorateur simulé : les dossiers ouverts sont notés, rien ne s'ouvre.
  await launched.app.evaluate(({ shell }) => {
    const opened: string[] = [];
    (globalThis as { rsOpened?: string[] }).rsOpened = opened;
    shell.openPath = (path: string) => {
      opened.push(path);
      return Promise.resolve('');
    };
  });
  await page().click('nav button:has-text("Réglages")');
  await panel().waitFor();
});

afterAll(async () => {
  await launched.close();
});

const page = () => launched.page;
const panel = () => page().locator('section.backups');
const localFolder = () => join(launched.workspace, 'Sauvegardes');
const archives = (folder: string) =>
  existsSync(folder) ? readdirSync(folder).filter((name) => name.endsWith('.rsbackup')) : [];

/** Fenêtre de choix de dossier du système, simulée : renvoie `folder`. */
const chooseInDialog = (folder: string) =>
  launched.app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, folder);

async function saveNow() {
  await panel().getByRole('button', { name: 'Sauvegarder maintenant' }).click();
  await panel().locator('[data-state=success], [data-state=error]').first().waitFor();
  return panel().locator('[data-state=success], [data-state=error]').first().textContent();
}

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

describe('Écran « Sauvegardes » (L08.04)', () => {
  it('au départ : aucune sauvegarde, dossier local affiché, aucun second dossier ; accessible', async () => {
    expect(await panel().locator('[data-testid=backup-last]').textContent()).toBe(
      'Aucune sauvegarde pour l’instant.',
    );
    expect(await panel().locator('[data-testid=backup-local]').textContent()).toBe(localFolder());
    expect(await panel().locator('[data-testid=backup-secondary]').textContent()).toBe('aucun');
    expect(await panel().textContent()).toContain(
      'Gardées : une par jour sur 7 jours, une par semaine sur 4 semaines, une par mois sur 6 mois ; la plus récente toujours.',
    );
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('« Sauvegarder maintenant » au clavier : terminée, listée, date affichée', async () => {
    const button = panel().getByRole('button', { name: 'Sauvegarder maintenant' });
    await button.focus();
    await page().keyboard.press('Enter');
    await panel().locator('[data-state=success]').waitFor();

    expect(await panel().locator('[data-state=success]').textContent()).toBe(
      'Sauvegarde terminée.',
    );
    expect(archives(localFolder())).toHaveLength(1);
    expect(await panel().locator('[data-testid=backup-last]').textContent()).toMatch(
      /^Dernière sauvegarde le \d{2}\/\d{2}\/\d{4} à \d{2}:\d{2}\.$/u,
    );
    const rows = panel().locator('[data-testid=backup-list] tbody tr');
    expect(await rows.count()).toBe(1);
    expect(await rows.first().locator('td').nth(2).textContent()).toBe('local');
  });

  it('dossier refusé : le dossier local lui-même ; message clair, rien de retenu', async () => {
    await chooseInDialog(localFolder());
    await panel().getByRole('button', { name: 'Choisir un second dossier…' }).click();

    await panel().locator('[role=alert]').waitFor();
    expect(await panel().locator('[role=alert]').textContent()).toBe(
      'Le second dossier doit être différent du dossier local.',
    );
    expect(await panel().locator('[data-testid=backup-secondary]').textContent()).toBe('aucun');
  });

  it('second dossier choisi : chaque sauvegarde y est copiée, la liste le montre', async () => {
    await chooseInDialog(usbKey);
    await panel().getByRole('button', { name: 'Choisir un second dossier…' }).click();
    await expect
      .poll(() => panel().locator('[data-testid=backup-secondary]').textContent())
      .toBe(usbKey);
    expect(await panel().locator('[role=alert]').count()).toBe(0);

    expect(await saveNow()).toBe('Sauvegarde terminée.');
    expect(archives(usbKey)).toEqual(archives(localFolder()));
    expect(
      await panel()
        .locator('[data-testid=backup-list] tbody tr')
        .first()
        .locator('td')
        .nth(2)
        .textContent(),
    ).toBe('local et second dossier');
  });

  it('CA-073.03 — clé débranchée : sauvegarde locale faite, indisponibilité signalée ; rebranchée : copie reprise', async () => {
    rmSync(join(launched.userData, 'cle-usb'), { recursive: true, force: true });

    expect(await saveNow()).toBe('Sauvegarde terminée.');
    expect(archives(localFolder())).toHaveLength(1);
    const notice = panel().locator('[data-testid=secondary-unavailable]');
    await notice.waitFor();
    expect(await notice.textContent()).toMatch(
      /^Second dossier indisponible lors de la dernière sauvegarde \(le .+\)\. La sauvegarde locale est faite ; la copie se fera à la prochaine sauvegarde\.$/u,
    );
    expect(
      await panel()
        .locator('[data-testid=backup-list] tbody tr')
        .first()
        .locator('td')
        .nth(2)
        .textContent(),
    ).toBe('local');

    mkdirSync(usbKey, { recursive: true });
    expect(await saveNow()).toBe('Sauvegarde terminée.');
    await notice.waitFor({ state: 'detached' });
    expect(archives(usbKey)).toEqual(archives(localFolder()));
  });

  it('ouvrir les dossiers dans l’explorateur', async () => {
    await panel().getByRole('button', { name: 'Ouvrir le dossier local' }).click();
    await panel().getByRole('button', { name: 'Ouvrir le second dossier' }).click();
    await expect
      .poll(() =>
        launched.app.evaluate(() => (globalThis as { rsOpened?: string[] }).rsOpened ?? []),
      )
      .toEqual([localFolder(), usbKey]);
  });

  it('retirer le second dossier : plus de copie, rien d’effacé ; journal sans chemin', async () => {
    const before = archives(usbKey);
    await panel().getByRole('button', { name: 'Retirer le second dossier' }).click();
    await expect
      .poll(() => panel().locator('[data-testid=backup-secondary]').textContent())
      .toBe('aucun');

    expect(await saveNow()).toBe('Sauvegarde terminée.');
    expect(archives(usbKey)).toEqual(before);

    const journal = JSON.stringify(launched.journal());
    expect(journal).not.toContain('cle-usb');
    expect(journal).not.toContain(launched.workspace);
    expect(launched.journal().filter((entry) => entry['secondary'] === 'copied')).toHaveLength(2);
  });

  it('à 200 % : section atteignable, sans débordement ; accessible', async () => {
    const setZoom = (factor: number) =>
      launched.app.evaluate(({ BrowserWindow: windows }, value) => {
        (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(value);
      }, factor);
    await setZoom(2);
    await page().waitForFunction(() => window.innerWidth <= 760);

    for (const label of [
      'Sauvegarder maintenant',
      'Choisir un second dossier…',
      'Ouvrir le dossier local',
    ]) {
      const button = panel().getByRole('button', { name: label });
      await button.scrollIntoViewIfNeeded();
      expect(await button.isVisible(), label).toBe(true);
    }
    // Restauration (L08.05) : atteignable aussi à 200 %.
    const restore = panel()
      .getByRole('button', { name: /^Restaurer la sauvegarde du / })
      .first();
    await restore.scrollIntoViewIfNeeded();
    expect(await restore.isVisible()).toBe(true);
    expect(
      await page().evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
    expect(await accessibilityViolations()).toEqual([]);
    await setZoom(1);
  });
});
