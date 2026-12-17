import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import type { BrowserWindow } from 'electron';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildDocx } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Rechercher dans tout le roman depuis l'atelier Écriture (L07.04 ;
 * REQ-FUN-033.01, CA-033.01). Roman fictif de trois chapitres, importé
 * d'un document Word fictif.
 */

const HEADINGS = [
  { id: 'Heading1', name: 'heading 1', type: 'paragraph' as const, outline: 0 },
  { id: 'Heading2', name: 'heading 2', type: 'paragraph' as const, outline: 1 },
];

const NOVEL = buildDocx({
  styles: HEADINGS,
  core: { title: 'Le Phare fictif' },
  blocks: [
    { runs: [{ t: 'Le phare' }], style: 'Heading1' },
    { runs: [{ t: 'Arrivée' }], style: 'Heading2' },
    { runs: [{ t: 'La gardienne monte au phare. Un PHARE, deux phares.' }] },
    { runs: [{ t: 'La tempête' }], style: 'Heading1' },
    { runs: [{ t: 'Nuit' }], style: 'Heading2' },
    { runs: [{ t: 'Aucune lumière' }, { note: 'foot', id: 1 }, { t: ' ce soir.' }] },
    { runs: [{ t: 'Plus loin, l’Île et son Phare.' }] },
    { runs: [{ t: 'Retour' }], style: 'Heading1' },
    { runs: [{ t: 'Matin' }], style: 'Heading2' },
    { runs: [{ t: 'Rien ici, sinon un pharmacien.' }] },
  ],
  footnotes: [{ id: 1, paras: [{ runs: [{ t: 'Le phare est éteint.' }] }] }],
});

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp();
  const file = join(launched.userData, 'phare-fictif.docx');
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
  await page().getByRole('button', { name: 'Ouvrir Le Phare fictif' }).click();
  await page().waitForSelector('[aria-label="Plan du roman"]');
  await text().waitFor();
});

afterAll(async () => {
  await launched.close();
});

const page = () => launched.page;
const text = () => page().locator('.rs-editor__text');
const panel = () => page().locator('[data-testid=find-panel]');
const field = () => panel().getByRole('searchbox', { name: 'Rechercher dans le roman' });
const summary = () => page().locator('[data-testid=find-summary]');
const results = () => panel().locator('[data-testid=find-result]');
const selected = () => page().evaluate(() => window.getSelection()?.toString() ?? '');

/** Raccourci envoyé comme une vraie frappe (touche physique F). */
const findShortcut = () =>
  launched.app.evaluate(({ BrowserWindow: windows }) => {
    const contents = (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents;
    contents?.sendInputEvent({ type: 'keyDown', keyCode: 'F', modifiers: ['control', 'shift'] });
    contents?.sendInputEvent({ type: 'keyUp', keyCode: 'F', modifiers: ['control', 'shift'] });
  });

async function search(query: string) {
  await field().fill(query);
  await field().press('Enter');
  await page().waitForFunction(
    () => {
      const summary = document.querySelector('[data-testid=find-summary]')?.textContent ?? '';
      return summary !== '' && summary !== 'Recherche…';
    },
    undefined,
    { timeout: 10_000 },
  );
}

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

describe('Rechercher dans le roman (L07.04 ; CA-033.01)', () => {
  it('Ctrl+Maj+F depuis le texte : le panneau s’ouvre, le champ a le focus', async () => {
    await text().click();
    await findShortcut();
    await panel().waitFor();
    expect(await field().evaluate((element) => element === document.activeElement)).toBe(true);
  });

  it('trois chapitres : occurrences exactes, par chapitre et par scène ; accessible', async () => {
    await search('phare');

    expect(await summary().textContent()).toBe('5 occurrences dans 2 scènes.');
    expect(await panel().locator('.find__place').allTextContents()).toEqual([
      'Le phare',
      'Le phare — Arrivée',
      'La tempête — Nuit',
    ]);
    expect(await results().allTextContents()).toEqual([
      'titre du chapitre : Le phare',
      'La gardienne monte au phare. Un PHARE, deux phares.',
      'La gardienne monte au phare. Un PHARE, deux phares.',
      'note : Le phare est éteint.',
      'Plus loin, l’Île et son Phare.',
    ]);
    expect(await panel().locator('mark').allTextContents()).toEqual([
      'phare',
      'phare',
      'PHARE',
      'phare',
      'Phare',
    ]);
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('un clic sur un résultat d’un autre chapitre : la scène s’ouvre, l’occurrence est sélectionnée', async () => {
    await results().nth(4).click();
    await page().waitForFunction(
      () => document.querySelector('[data-testid=scene-title]')?.textContent === 'Nuit',
    );
    await expect.poll(selected).toBe('Phare');

    // Deuxième occurrence d'un même paragraphe, au clavier.
    await results().nth(2).focus();
    await page().keyboard.press('Enter');
    await page().waitForFunction(
      () => document.querySelector('[data-testid=scene-title]')?.textContent === 'Arrivée',
    );
    await expect.poll(selected).toBe('PHARE');

    // Même scène : l'autre occurrence du paragraphe.
    await results().nth(1).click();
    await expect.poll(selected).toBe('phare');
  });

  it('« Respecter majuscules et accents » ; accents et apostrophes confondus par défaut', async () => {
    await panel().getByRole('checkbox', { name: 'Respecter majuscules et accents' }).check();
    await search('PHARE');
    expect(await summary().textContent()).toBe('1 occurrence dans 1 scène.');
    await panel().getByRole('checkbox', { name: 'Respecter majuscules et accents' }).uncheck();

    await search("l'ile");
    expect(await panel().locator('mark').allTextContents()).toEqual(['l’Île']);
    await search('pharmacie');
    expect(await summary().textContent()).toBe('Aucune occurrence.');
  });

  it('texte tout juste tapé : enregistré avant la recherche, donc trouvé', async () => {
    await page().getByRole('button', { name: 'Arrivée', exact: true }).click();
    await text().click();
    await page().keyboard.press('Control+End');
    await page().keyboard.type(' Une lanterne fictive.');
    // Panneau déjà ouvert : le raccourci ramène le focus dans le champ.
    await findShortcut();
    await expect
      .poll(() => field().evaluate((element) => element === document.activeElement))
      .toBe(true);
    await search('lanterne');
    expect(await summary().textContent()).toBe('1 occurrence dans 1 scène.');
  });

  it('à 200 % : panneau et résultats atteignables ; Échap ferme la recherche', async () => {
    await launched.app.evaluate(({ BrowserWindow: windows }) => {
      (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(2);
    });
    await search('phare');
    await results().first().scrollIntoViewIfNeeded();
    expect(await results().first().isVisible()).toBe(true);
    expect(await accessibilityViolations()).toEqual([]);
    await launched.app.evaluate(({ BrowserWindow: windows }) => {
      (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(1);
    });

    await field().press('Escape');
    await panel().waitFor({ state: 'detached' });
    expect(
      await page()
        .getByRole('button', { name: 'Rechercher dans le roman' })
        .getAttribute('aria-expanded'),
    ).toBe('false');
  });
});
