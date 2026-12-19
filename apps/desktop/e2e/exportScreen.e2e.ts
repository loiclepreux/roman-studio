import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildDocx } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { pdfTextSizes } from '../../../packages/export/tests/fixtures/pdfSizes.ts';
import { unzip } from '../../../packages/export/tests/fixtures/zip.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Écran « Exporter » et styles d'exportation (L09.03 ; REQ-FUN-056.01,
 * 064.01, 064.03, 064.04). Roman fictif de deux chapitres importé d'un
 * document Word fictif ; la fenêtre « Enregistrer sous » est remplacée par
 * un choix fictif ; l'export PDF est ralenti par un crochet d'essai.
 */

const NOVEL = buildDocx({
  styles: [
    { id: 'Heading1', name: 'heading 1', type: 'paragraph', outline: 0 },
    { id: 'Heading2', name: 'heading 2', type: 'paragraph', outline: 1 },
  ],
  core: { title: 'Le Phare fictif' },
  blocks: [
    { runs: [{ t: 'Chapitre premier' }], style: 'Heading1' },
    { runs: [{ t: 'Arrivée' }], style: 'Heading2' },
    { runs: [{ t: 'La gardienne fictive allume la lampe.' }] },
    { runs: [{ t: 'Chapitre deux' }], style: 'Heading1' },
    { runs: [{ t: 'Le navire approche.' }] },
  ],
});

let launched: LaunchedApp;
let exports = '';

const page = () => launched.page;
const dialog = () => page().locator('[role=dialog]');
const text = () => page().locator('.rs-editor__text');

async function start(env: Record<string, string>) {
  launched = await launchApp({ env });
  exports = join(launched.userData, 'Exports');
  mkdirSync(exports, { recursive: true });
}

/** Prochain fichier « choisi » dans la fenêtre « Enregistrer sous ». */
async function chooseFile(name: string) {
  await launched.app.evaluate(
    ({ dialog: system }, chosen) => {
      system.showSaveDialog = () => Promise.resolve({ canceled: false, filePath: chosen });
    },
    join(exports, name),
  );
}

async function openNovel() {
  await page().getByRole('button', { name: 'Ouvrir Le Phare fictif' }).click();
  await page().waitForSelector('[aria-label="Plan du roman"]');
  await text().waitFor();
}

async function openExport() {
  await page().getByRole('button', { name: 'Exporter…' }).click();
  await dialog().locator('[data-testid=export-report]').waitFor();
}

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

beforeAll(async () => {
  await start({ ROMAN_STUDIO_TEST_EXPORT_DELAY_MS: '1500' });
  const file = join(launched.userData, 'phare-fictif.docx');
  writeFileSync(file, NOVEL);
  await launched.app.evaluate(({ dialog: system }, chosen) => {
    system.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, file);

  await page().waitForSelector('.library__empty');
  await page().getByRole('button', { name: 'Importer un document Word' }).click();
  await dialog().locator('[data-testid=import-report]').waitFor();
  await dialog().getByRole('button', { name: 'Importer', exact: true }).click();
  await openNovel();
}, 120_000);

afterAll(async () => {
  await launched.close();
});

describe('Écran « Exporter » (L09.03)', () => {
  it('rapport lisible, nom du fichier seulement, export Word ; accessible', async () => {
    await openExport();

    const report = await dialog().locator('[data-testid=export-report]').textContent();
    expect(report).toContain('2 chapitres');
    expect(await dialog().getByRole('button', { name: 'Exporter', exact: true }).isDisabled()).toBe(
      true,
    );
    expect(await accessibilityViolations()).toEqual([]);

    await chooseFile('Le Phare fictif.docx');
    await dialog().getByRole('button', { name: 'Choisir le fichier…' }).click();
    const destination = dialog().locator('[data-testid=export-destination]');
    await destination.waitFor();
    expect(await destination.textContent()).toBe('Fichier : Le Phare fictif.docx');
    expect(await dialog().textContent()).not.toContain(exports);

    await dialog().getByRole('button', { name: 'Exporter', exact: true }).click();
    await dialog()
      .getByText(/^Exporté : Le Phare fictif\.docx \(\d+ Ko\)$/u)
      .waitFor();
    expect(readdirSync(exports)).toEqual(['Le Phare fictif.docx']);
    await page().keyboard.press('Escape');
  });

  it('fichier existant : « Exporter » attend la case « Remplacer »', async () => {
    const before = readFileSync(join(exports, 'Le Phare fictif.docx'));
    await openExport();
    await dialog().getByRole('button', { name: 'Choisir le fichier…' }).click();
    await dialog().getByText('Fichier : Le Phare fictif.docx (existe déjà)').waitFor();

    const exportButton = dialog().getByRole('button', { name: 'Exporter', exact: true });
    expect(await exportButton.isDisabled()).toBe(true);

    await dialog().getByLabel('Remplacer le fichier existant').check();
    expect(await exportButton.isDisabled()).toBe(false);
    await exportButton.click();
    await dialog()
      .getByText(/^Exporté : Le Phare fictif\.docx/u)
      .waitFor();
    expect(readFileSync(join(exports, 'Le Phare fictif.docx')).equals(before)).toBe(false);
    expect(readdirSync(exports)).toEqual(['Le Phare fictif.docx']);
    await page().keyboard.press('Escape');
  });

  it('PDF : « Annuler » pendant l’export, rien n’est écrit ; puis export complet', async () => {
    await openExport();
    await dialog().getByLabel('PDF').check();
    await dialog().locator('[data-testid=export-report]').waitFor();
    await chooseFile('Le Phare fictif.pdf');
    await dialog().getByRole('button', { name: 'Choisir le fichier…' }).click();
    await dialog().getByText('Fichier : Le Phare fictif.pdf').waitFor();

    await dialog().getByRole('button', { name: 'Exporter', exact: true }).click();
    await dialog()
      .getByText(/^Export en cours…/u)
      .waitFor();
    // Pendant l'export, l'application répond toujours.
    expect(
      await page().evaluate(() =>
        window.romanStudio
          .invoke('exports:style', { requestId: crypto.randomUUID(), payload: {} })
          .then((response) => (response as { ok: boolean }).ok),
      ),
    ).toBe(true);
    await dialog().getByRole('button', { name: 'Annuler' }).click();
    await dialog()
      .getByText(/aucun fichier n’a été écrit ni remplacé/u)
      .waitFor();
    await page().waitForTimeout(2500);
    expect(readdirSync(exports)).toEqual(['Le Phare fictif.docx']);
    expect(readdirSync(join(launched.userData, 'exportation'))).toEqual([]);

    await dialog().getByLabel('Word (.docx)').check();
    await dialog().getByLabel('PDF').check();
    await dialog().locator('[data-testid=export-report]').waitFor();
    await dialog().getByRole('button', { name: 'Choisir le fichier…' }).click();
    await dialog().getByText('Fichier : Le Phare fictif.pdf').waitFor();
    await dialog().getByRole('button', { name: 'Exporter', exact: true }).click();
    await dialog()
      .getByText(/^Exporté : Le Phare fictif\.pdf/u)
      .waitFor({ timeout: 30_000 });
    expect(readdirSync(exports).sort()).toEqual(['Le Phare fictif.docx', 'Le Phare fictif.pdf']);
    await page().keyboard.press('Escape');
  });

  it('caractère que le PDF ne sait pas afficher : expliqué, « Exporter » désactivé', async () => {
    await text().click();
    await page().keyboard.press('Control+End');
    await page().keyboard.type(' Un phare 🗼.');
    await openExport();
    await dialog().getByLabel('PDF').check();
    const blocking = dialog().locator('[data-testid=export-blocking]');
    await blocking.waitFor();

    expect(await blocking.textContent()).toMatch(/police du PDF.*chapitre \d/u);
    expect(await dialog().getByRole('button', { name: 'Choisir le fichier…' }).count()).toBe(0);
    expect(await dialog().getByRole('button', { name: 'Exporter', exact: true }).isDisabled()).toBe(
      true,
    );
    expect(await accessibilityViolations()).toEqual([]);

    // Le Word, lui, reste possible.
    await dialog().getByLabel('Word (.docx)').check();
    await dialog().locator('[data-testid=export-report]').waitFor();
    expect(await blocking.count()).toBe(0);
    await page().keyboard.press('Escape');
    await text().click();
    await page().keyboard.press('Control+End');
    // Un émoji s'efface d'un seul coup : on compte les caractères, pas les unités UTF-16.
    for (let index = 0; index < [...' Un phare 🗼.'].length; index += 1) {
      await page().keyboard.press('Backspace');
    }
  });
});

describe('Styles d’exportation (L09.03 ; CA-056.01)', () => {
  async function openSettings() {
    await page().click('nav button:has-text("Réglages")');
    await page().locator('[data-testid=export-styles] form').waitFor();
  }

  const styles = () => page().locator('[data-testid=export-styles]');

  it('titre de chapitre à 24 pt : les deux chapitres changent, en Word et en PDF', async () => {
    await openSettings();
    expect(await accessibilityViolations()).toEqual([]);
    await styles().getByLabel('Titre de chapitre').selectOption('24');
    await styles().getByLabel('#', { exact: true }).check();
    await styles().getByRole('button', { name: 'Enregistrer' }).click();
    await styles().getByText('Réglages d’exportation enregistrés.').waitFor();

    await page().click('nav button:has-text("Écriture")');
    await text().waitFor();

    for (const [format, name] of [
      ['Word (.docx)', 'Styles.docx'],
      ['PDF', 'Styles.pdf'],
    ] as const) {
      await openExport();
      await dialog().getByLabel(format).check();
      await dialog().locator('[data-testid=export-report]').waitFor();
      await chooseFile(name);
      await dialog().getByRole('button', { name: 'Choisir le fichier…' }).click();
      await dialog().getByText(`Fichier : ${name}`).waitFor();
      await dialog().getByRole('button', { name: 'Exporter', exact: true }).click();
      await dialog()
        .getByText(new RegExp(`^Exporté : ${name.replace('.', '\\.')}`, 'u'))
        .waitFor({ timeout: 30_000 });
      await page().keyboard.press('Escape');
    }

    // Word : le style Titre 1 (les deux chapitres) passe à 24 pt.
    const word = await unzip(readFileSync(join(exports, 'Styles.docx')));
    const stylesXml = word.get('word/styles.xml')?.toString('utf8') ?? '';
    expect(stylesXml).toMatch(/w:styleId="Heading1"[\s\S]*?<w:sz w:val="48"\/>/u);
    expect(
      (word.get('word/document.xml')?.toString('utf8') ?? '').match(/w:val="Heading1"/gu),
    ).toHaveLength(2);

    // PDF : les deux titres de chapitre relus à 24 pt ; le texte reste à 12 pt.
    const sizes = await pdfTextSizes(readFileSync(join(exports, 'Styles.pdf')));
    expect(sizes.get('Chapitre premier')).toBe(24);
    expect(sizes.get('Chapitre deux')).toBe(24);
    expect(sizes.get('Le navire approche.')).toBe(12);
  });

  it('réglages gardés après relance ; « Valeurs par défaut » revient au manuscrit A4', async () => {
    const userData = launched.userData;
    await launched.close({ keepData: true });
    launched = await launchApp({ userData });
    await openSettings();
    expect(await styles().getByLabel('Titre de chapitre').inputValue()).toBe('24');
    expect(await styles().getByLabel('#', { exact: true }).isChecked()).toBe(true);

    await styles().getByRole('button', { name: 'Valeurs par défaut' }).click();
    await styles().getByRole('button', { name: 'Enregistrer' }).click();
    await styles().getByText('Réglages d’exportation enregistrés.').waitFor();
    expect(await styles().getByLabel('Titre de chapitre').inputValue()).toBe('20');
    expect(existsSync(join(launched.userData, 'reglages-export.json'))).toBe(true);
    expect(existsSync(join(launched.workspace, 'reglages-export.json'))).toBe(false);
  });
});
