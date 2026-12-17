import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import type { BrowserWindow } from 'electron';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildDocx } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Historique et instantanés depuis l'atelier Écriture (L08.01 ;
 * REQ-FUN-069.01, 069.02, CA-069). Roman fictif importé d'un document
 * Word fictif.
 */

const NOVEL = buildDocx({
  styles: [{ id: 'Heading1', name: 'heading 1', type: 'paragraph', outline: 0 }],
  core: { title: 'Le Phare fictif' },
  blocks: [{ runs: [{ t: 'Arrivée' }], style: 'Heading1' }, { runs: [{ t: 'Le phare veille.' }] }],
});

let launched: LaunchedApp;
let userData = '';

async function openNovel() {
  await page().getByRole('button', { name: 'Ouvrir Le Phare fictif' }).click();
  await page().waitForSelector('[aria-label="Plan du roman"]');
  await text().waitFor();
}

beforeAll(async () => {
  launched = await launchApp();
  userData = launched.userData;
  const file = join(userData, 'phare-fictif.docx');
  writeFileSync(file, NOVEL);
  await launched.app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, file);

  await page().waitForSelector('.library__empty');
  await page().getByRole('button', { name: 'Importer un document Word' }).click();
  await page().locator('[role=dialog] [data-testid=import-report]').waitFor();
  await page()
    .locator('[role=dialog]')
    .getByRole('button', { name: 'Importer', exact: true })
    .click();
  await openNovel();
});

afterAll(async () => {
  await launched.close();
});

const page = () => launched.page;
const text = () => page().locator('.rs-editor__text');
const panel = () => page().locator('[data-testid=history-panel]');
const dialog = () => page().locator('[role=dialog]');
const versions = () => panel().locator('[data-testid=version]');
const snapshots = () => panel().locator('[data-testid=snapshot-list] li');

async function openHistory() {
  await page().getByRole('button', { name: 'Historique', exact: true }).click();
  await panel().waitFor();
  await expect.poll(() => versions().count()).toBeGreaterThan(0);
}

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

describe('Historique et instantanés (L08.01 ; CA-069.01, CA-069.02, CA-069)', () => {
  it('versions de la plus récente à la plus ancienne, nature et auteur visibles ; instantané d’import ; accessible', async () => {
    await openHistory();

    expect(await versions().first().textContent()).toContain(
      'Importation (version actuelle) — par Vous',
    );
    expect(await versions().last().textContent()).toContain('Création');
    // La version actuelle ne se restaure pas : elle l'est déjà.
    expect(await panel().getByRole('button', { name: 'Restaurer la version 2' }).count()).toBe(0);
    expect(await panel().getByRole('button', { name: 'Restaurer la version 1' }).count()).toBe(1);
    expect(await snapshots().first().textContent()).toContain(
      'Importation de « phare-fictif.docx » — version 2, automatique',
    );
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('créer un instantané nommé, puis modifier : l’instantané rend l’ancien texte (CA-069.01)', async () => {
    await panel().getByRole('button', { name: 'Créer un instantané' }).click();
    await dialog().getByLabel('Nom de l’instantané').fill('Avant relecture');
    await dialog().getByRole('button', { name: 'Enregistrer' }).click();
    await dialog().waitFor({ state: 'detached' });
    await expect
      .poll(() => snapshots().allTextContents())
      .toContainEqual(expect.stringContaining('Avant relecture — version 2, par Vous'));

    await text().click();
    await page().keyboard.press('Control+End');
    await page().keyboard.type(' Ajout fictif.');
    await panel().getByRole('button', { name: 'Actualiser' }).click();
    await expect
      .poll(() => versions().first().textContent())
      .toContain('Enregistrement (version actuelle)');

    await panel().getByRole('button', { name: 'Consulter la version 2' }).click();
    await dialog().locator('[data-testid=version-text]').waitFor();
    const old = (await dialog().locator('[data-testid=version-text]').textContent()) ?? '';
    expect(old).toContain('Le phare veille.');
    expect(old).not.toContain('Ajout fictif.');
    expect(await accessibilityViolations()).toEqual([]);
    await page().keyboard.press('Escape');
    await dialog().waitFor({ state: 'detached' });
  });

  it('restaurer : nouvelle version, rien n’est effacé, instantané de la version remplacée (CA-069)', async () => {
    const before = await versions().count();
    await panel().getByRole('button', { name: 'Restaurer la version 2' }).click();
    expect(await dialog().textContent()).toContain('Le texte actuel n’est pas perdu');
    await dialog().getByRole('button', { name: 'Restaurer', exact: true }).click();
    await dialog().waitFor({ state: 'detached' });

    await expect.poll(() => text().textContent()).toBe('Le phare veille.');
    await expect.poll(() => versions().count()).toBe(before + 1);
    expect(await versions().first().textContent()).toContain('Restauration (version actuelle)');
    expect(await snapshots().allTextContents()).toContainEqual(
      expect.stringContaining('Avant la restauration de la version 2'),
    );
    // L'ancienne version modifiée reste consultable.
    await panel()
      .getByRole('button', { name: `Consulter la version ${String(before)}` })
      .click();
    await dialog().locator('[data-testid=version-text]').waitFor();
    expect(await dialog().locator('[data-testid=version-text]').textContent()).toContain(
      'Ajout fictif.',
    );
    await page().keyboard.press('Escape');
    await dialog().waitFor({ state: 'detached' });
  });

  it('renommer un instantané ; à 200 %, tout reste atteignable', async () => {
    await panel().getByRole('button', { name: 'Renommer l’instantané Avant relecture' }).click();
    await dialog().getByLabel('Nouveau nom').fill('Premier jet');
    await dialog().getByRole('button', { name: 'Enregistrer' }).click();
    await dialog().waitFor({ state: 'detached' });
    await expect
      .poll(() => snapshots().allTextContents())
      .toContainEqual(expect.stringContaining('Premier jet — version 2'));

    await launched.app.evaluate(({ BrowserWindow: windows }) => {
      (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(2);
    });
    const restore = panel().getByRole('button', { name: 'Restaurer la version 2' });
    await restore.scrollIntoViewIfNeeded();
    expect(await restore.isVisible()).toBe(true);
    expect(await accessibilityViolations()).toEqual([]);
    await launched.app.evaluate(({ BrowserWindow: windows }) => {
      (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(1);
    });
  });

  it('après relance : historique et instantanés retrouvés', async () => {
    await launched.close({ keepData: true });
    launched = await launchApp({ userData });
    await openNovel();
    await openHistory();

    expect(await versions().first().textContent()).toContain('Restauration (version actuelle)');
    expect(await snapshots().allTextContents()).toEqual([
      expect.stringContaining('Avant la restauration de la version 2'),
      expect.stringContaining('Premier jet'),
      expect.stringContaining('Importation de « phare-fictif.docx »'),
    ]);
  });
});
