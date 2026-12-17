import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import type { BrowserWindow } from 'electron';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildDocx } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Remplacement prévisualisé depuis l'atelier Écriture (L07.05 ;
 * REQ-FUN-033.04, CA-033.04, CA-033). Roman fictif importé d'un document
 * Word fictif ; le chapitre 2 est verrouillé depuis le plan.
 */

const HEADINGS = [
  { id: 'Heading1', name: 'heading 1', type: 'paragraph' as const, outline: 0 },
  { id: 'Heading2', name: 'heading 2', type: 'paragraph' as const, outline: 1 },
];

const NOVEL = buildDocx({
  styles: HEADINGS,
  core: { title: 'Le Phare fictif' },
  blocks: [
    { runs: [{ t: 'Arrivée' }], style: 'Heading1' },
    { runs: [{ t: 'Première' }], style: 'Heading2' },
    { runs: [{ t: 'Le phare, le phare et encore le phare.' }] },
    { runs: [{ t: 'Tempête' }], style: 'Heading1' },
    { runs: [{ t: 'Nuit' }], style: 'Heading2' },
    { runs: [{ t: 'Le phare reste éteint.' }] },
  ],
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
  await page().getByRole('button', { name: 'Verrouiller le chapitre Tempête' }).click();
  await page().locator('[data-testid=chapter-locked]').waitFor();
});

afterAll(async () => {
  await launched.close();
});

const page = () => launched.page;
const text = () => page().locator('.rs-editor__text');
const panel = () => page().locator('[data-testid=find-panel]');
const choices = () => panel().locator('[data-testid=replace-choice]');
const boxes = () => choices().locator('input[type=checkbox]');
const summary = () => page().locator('[data-testid=find-summary]');
const notice = () => page().locator('[data-testid=replace-notice]');
const confirm = () => panel().getByRole('button', { name: /^(Remplacer|Supprimer) (l’|les )/u });

/** État publié du roman, lu par le contrat public. */
const published = () =>
  page().evaluate(async () => {
    const library = (await window.romanStudio.invoke('manuscripts:library', {
      requestId: crypto.randomUUID(),
      payload: {},
    })) as { data: { novels: { manuscriptId: string }[] } };
    const read = (await window.romanStudio.invoke('manuscripts:read', {
      requestId: crypto.randomUUID(),
      payload: { manuscriptId: library.data.novels[0]?.manuscriptId },
    })) as { data: { revision: { sequence: number }; state: unknown } };
    return { sequence: read.data.revision.sequence, state: JSON.stringify(read.data.state) };
  });

async function preview(query: string, replacement: string) {
  await panel().getByRole('searchbox', { name: 'Rechercher dans le roman' }).fill(query);
  await panel().getByRole('textbox', { name: 'Remplacer par' }).fill(replacement);
  await panel().getByRole('button', { name: 'Prévisualiser le remplacement' }).click();
  await page().waitForFunction(() => {
    const value = document.querySelector('[data-testid=find-summary]')?.textContent ?? '';
    return value !== '' && value !== 'Recherche…';
  });
}

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

describe('Remplacement prévisualisé (L07.05 ; CA-033.04)', () => {
  it('aperçu : ancien et nouveau texte, rien de coché, chapitre verrouillé non cochable ; accessible', async () => {
    await page().getByRole('button', { name: 'Rechercher dans le roman' }).click();
    await panel().waitFor();
    await preview('phare', 'fanal');

    expect(await summary().textContent()).toBe(
      '4 occurrences dans 2 scènes. Cochez celles à remplacer : rien ne change avant de confirmer.',
    );
    expect(await choices().count()).toBe(4);
    expect(await panel().locator('del').allTextContents()).toEqual([
      'phare',
      'phare',
      'phare',
      'phare',
    ]);
    expect(await panel().locator('ins').allTextContents()).toEqual([
      'fanal',
      'fanal',
      'fanal',
      'fanal',
    ]);
    expect(
      await boxes().evaluateAll((list) => list.map((box) => (box as HTMLInputElement).checked)),
    ).toEqual([false, false, false, false]);
    expect(await boxes().nth(3).isDisabled()).toBe(true);
    expect(await choices().nth(3).textContent()).toContain('(chapitre verrouillé)');
    expect(await confirm().isDisabled()).toBe(true);
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('« Annuler le remplacement » ou « Tout décocher » : texte et historique intacts (CA-033)', async () => {
    const before = await published();
    await panel().getByRole('button', { name: 'Tout cocher' }).click();
    expect(await confirm().textContent()).toBe('Remplacer les 3 occurrences cochées');
    await panel().getByRole('button', { name: 'Tout décocher' }).click();
    expect(await confirm().isDisabled()).toBe(true);
    await panel().getByRole('button', { name: 'Annuler le remplacement' }).click();
    expect(await choices().count()).toBe(0);
    expect(await published()).toEqual(before);
  });

  it('trois occurrences prévisualisées, une seule cochée : une seule change ; le chapitre verrouillé reste intact', async () => {
    const before = await published();
    await preview('phare', 'fanal');
    await boxes().nth(1).check();
    expect(await confirm().textContent()).toBe('Remplacer l’occurrence cochée');
    await confirm().click();
    await notice().waitFor();

    expect(await notice().textContent()).toContain('1 occurrence remplacée.');
    await expect.poll(() => text().textContent()).toBe('Le phare, le fanal et encore le phare.');
    const after = await published();
    expect(after.sequence).toBe(before.sequence + 1);
    expect(after.state).toContain('Le phare reste éteint.');
    expect(after.state).not.toContain('Le phare, le phare et encore le phare.');
  });

  it('« Annuler ce remplacement » : le texte d’avant revient', async () => {
    await panel().getByRole('button', { name: 'Annuler ce remplacement' }).click();
    await expect.poll(() => notice().textContent()).toContain('Remplacement annulé');
    await expect.poll(() => text().textContent()).toBe('Le phare, le phare et encore le phare.');
  });

  it('texte modifié après l’aperçu : remplacement refusé, aucune perte', async () => {
    await preview('phare', 'fanal');
    await boxes().first().check();
    await text().click();
    await page().keyboard.press('Control+End');
    await page().keyboard.type(' Ajout fictif.');
    await confirm().click();

    await expect
      .poll(() => panel().locator('.rs-status[data-state=error]').textContent())
      .toContain('Le texte a changé : relancez la prévisualisation.');
    expect((await published()).state).toContain(
      'Le phare, le phare et encore le phare. Ajout fictif.',
    );
  });

  it('« Remplacer par » vide : le bouton dit « Supprimer » ; à 200 %, tout reste atteignable', async () => {
    await launched.app.evaluate(({ BrowserWindow: windows }) => {
      (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(2);
    });
    await preview('fictif', '');
    await boxes().first().check();
    expect(await confirm().textContent()).toBe('Supprimer l’occurrence cochée');
    await confirm().scrollIntoViewIfNeeded();
    expect(await confirm().isVisible()).toBe(true);
    await confirm().click();
    await notice().waitFor();
    await expect
      .poll(() => text().textContent())
      .toBe('Le phare, le phare et encore le phare. Ajout .');
    await launched.app.evaluate(({ BrowserWindow: windows }) => {
      (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(1);
    });
  });
});
