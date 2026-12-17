import { existsSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import type { BrowserWindow } from 'electron';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildDocx, type DocSpec } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { gif, png } from '../../../packages/import/tests/fixtures/media.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Écran d'importation Word (L07.03 ; REQ-FUN-002.01, 031.01, 031.02) :
 * depuis la Bibliothèque, avec le worker isolé réel. Documents fictifs.
 */

const HEADINGS = [
  { id: 'Heading1', name: 'heading 1', type: 'paragraph' as const, outline: 0 },
  { id: 'Heading2', name: 'heading 2', type: 'paragraph' as const, outline: 1 },
];

const NOVEL: DocSpec = {
  styles: HEADINGS,
  core: { title: 'Le Phare fictif' },
  macros: true,
  blocks: [
    { runs: [{ t: 'Chapitre premier' }], style: 'Heading1' },
    { runs: [{ t: 'Arrivée' }], style: 'Heading2' },
    { runs: [{ t: 'La gardienne fictive allume la lampe.' }] },
    { runs: [{ t: 'Phare ' }, { image: 0 }, { image: 1 }] },
    { runs: [{ t: 'Chapitre deux' }], style: 'Heading1' },
    { runs: [{ t: 'Le navire approche.' }] },
  ],
  images: [
    { part: 'word/media/image1.png', bytes: png(3, 2, 5), alt: 'Un phare fictif' },
    { part: 'word/media/image2.gif', bytes: gif(2, 2, 1), alt: 'Animation fictive' },
  ],
};

const TRACKED: DocSpec = {
  styles: HEADINGS,
  core: { title: 'La Baie fictive' },
  blocks: [
    {
      runs: [
        { t: 'La baie ' },
        { ins: [{ t: 'neuve ' }], author: 'Auteur fictif' },
        { del: [{ t: 'ancienne ' }], author: 'Auteur fictif' },
        { t: 'dort.' },
      ],
    },
  ],
};

/** Numéro de note en double : anomalie bloquante. */
const BROKEN: DocSpec = {
  blocks: [{ runs: [{ t: 'Texte fictif ' }, { note: 'foot', id: 1 }] }],
  footnotes: [
    { id: 1, paras: [{ runs: [{ t: 'Note A' }] }] },
    { id: 1, paras: [{ runs: [{ t: 'Note B' }] }] },
  ],
};

let launched: LaunchedApp;
let userData = '';

beforeAll(async () => {
  launched = await launchApp();
  userData = launched.userData;
});

afterAll(async () => {
  await launched.close();
});

const page = () => launched.page;
const dialog = () => page().locator('[role=dialog]');
const cards = () => page().locator('[data-testid=novel-card]');
const card = (title: string) =>
  cards().filter({ has: page().getByRole('heading', { name: title, exact: true }) });
const importButton = () => dialog().getByRole('button', { name: 'Importer', exact: true });
const waiting = () => {
  const folder = join(launched.workspace, 'sources', '.attente');
  return existsSync(folder) ? readdirSync(folder) : [];
};

/** L'auteur choisira ce fichier dans la fenêtre de Windows (remplacée par un choix fictif). */
async function willChoose(name: string | undefined, content?: Buffer) {
  const path = name === undefined ? undefined : join(userData, name);

  if (path !== undefined && content !== undefined) {
    writeFileSync(path, content);
  }

  await launched.app.evaluate(({ dialog: system }, chosen) => {
    system.showOpenDialog = () =>
      Promise.resolve(
        chosen === null
          ? { canceled: true, filePaths: [] }
          : { canceled: false, filePaths: [chosen] },
      );
  }, path ?? null);
}

async function openImport() {
  await page().getByRole('button', { name: 'Importer un document Word' }).click();
  await dialog().waitFor();
}

async function waitForReport() {
  await dialog().locator('[data-testid=import-report]').waitFor();
}

async function waitUntil(check: () => boolean) {
  for (let attempt = 0; attempt < 50 && !check(); attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

const setZoom = (factor: number) =>
  launched.app.evaluate(({ BrowserWindow: windows }, value) => {
    (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(value);
  }, factor);

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

describe('Écran d’importation Word (L07.03)', () => {
  it('rapport lisible avant tout : contenu, pertes, exclusions ; accessible', async () => {
    await page().waitForSelector('.library__empty');
    expect(await page().textContent('.library__empty')).toContain('importez un document Word');
    await willChoose('phare-fictif.docx', buildDocx(NOVEL));
    await openImport();
    await waitForReport();

    const report = dialog().locator('[data-testid=import-report]');
    expect(await dialog().locator('[data-testid=import-source]').textContent()).toBe(
      'Document : phare-fictif.docx',
    );
    expect(await dialog().getByLabel('Titre du roman').inputValue()).toBe('Le Phare fictif');
    const text = (await report.textContent()) ?? '';
    expect(text).toContain('2 chapitres');
    expect(text).toContain('1 image');
    expect(text).toContain('Image dans un format non pris en charge (seuls PNG et JPEG) — 1');
    expect(text).toContain('Macros : exclues, jamais exécutées — 1');
    expect(await importButton().isEnabled()).toBe(true);
    expect(await cards().count()).toBe(0);
    expect(waiting()).toHaveLength(1);
    expect(await accessibilityViolations()).toEqual([]);

    // À 200 % : la fenêtre défile, « Importer » reste atteignable et visible.
    await setZoom(2);
    await importButton().scrollIntoViewIfNeeded();
    expect(await importButton().isVisible()).toBe(true);
    const box = await importButton().boundingBox();
    const viewport = await page().evaluate(() => ({ w: window.innerWidth, h: window.innerHeight }));
    expect(box !== null && box.x >= 0 && box.x + box.width <= viewport.w).toBe(true);
    expect(box !== null && box.y >= 0 && box.y + box.height <= viewport.h).toBe(true);
    await setZoom(1);
  });

  it('« Importer » avec un autre titre : roman créé, message, attente vidée', async () => {
    await dialog().getByLabel('Titre du roman').fill('Le Phare importé');
    await importButton().click();
    await dialog().waitFor({ state: 'detached' });
    await card('Le Phare importé').waitFor();

    expect(await page().locator('.rs-status[data-state=success]').textContent()).toContain(
      'Roman importé : « Le Phare importé ».',
    );
    expect(waiting()).toEqual([]);
    expect(
      await card('Le Phare importé')
        .getByRole('button', { name: 'Rapport d’importation de Le Phare importé' })
        .count(),
    ).toBe(1);
  });

  it('Échap après le rapport : rien n’est créé, la copie en attente est effacée', async () => {
    await willChoose('phare-fictif.docx');
    await openImport();
    await waitForReport();
    expect(waiting()).toHaveLength(1);

    await page().keyboard.press('Escape');
    await dialog().waitFor({ state: 'detached' });
    await waitUntil(() => waiting().length === 0);
    expect(waiting()).toEqual([]);
    expect(await cards().count()).toBe(1);
  });

  it('choix annulé dans la fenêtre de Windows : la fenêtre se referme, sans erreur', async () => {
    await willChoose(undefined);
    await page().getByRole('button', { name: 'Importer un document Word' }).click();
    await dialog().waitFor({ state: 'detached' });
    expect(await page().locator('.rs-status[data-state=error]').count()).toBe(0);
  });

  it('modifications suivies : « Importer » attend le choix ; texte d’origine gardé', async () => {
    await willChoose('baie-fictive.docx', buildDocx(TRACKED));
    await openImport();
    await waitForReport();

    expect(await dialog().textContent()).toContain(
      'Ce document contient des modifications suivies : 1 ajout, 1 suppression.',
    );
    expect(
      await dialog().getByRole('radio', { name: 'Accepter les modifications' }).isChecked(),
    ).toBe(false);
    expect(await importButton().isDisabled()).toBe(true);

    await dialog().getByRole('radio', { name: 'Garder le texte d’origine' }).check();
    expect(await importButton().isEnabled()).toBe(true);
    await importButton().click();
    await card('La Baie fictive').waitFor();

    await card('La Baie fictive')
      .getByRole('button', { name: 'Rapport d’importation de La Baie fictive' })
      .click();
    await dialog().locator('[data-testid=import-report]').waitFor();
    expect(await dialog().locator('[data-testid=import-source]').textContent()).toContain(
      'baie-fictive.docx (texte d’origine gardé (modifications suivies refusées))',
    );
    await page().keyboard.press('Escape');
    await dialog().waitFor({ state: 'detached' });
  });

  it('anomalie bloquante : expliquée, « Importer » désactivé ; Annuler ne crée rien', async () => {
    await willChoose('note-cassee.docx', buildDocx(BROKEN));
    await openImport();
    await waitForReport();

    expect(await dialog().locator('[data-severity=blocking]').count()).toBeGreaterThan(0);
    expect(await dialog().locator('.rs-status[data-state=error]').textContent()).toContain(
      'Importation impossible : une anomalie bloquante a été trouvée.',
    );
    expect(await importButton().isDisabled()).toBe(true);

    await dialog().getByRole('button', { name: 'Annuler' }).click();
    await dialog().waitFor({ state: 'detached' });
    await waitUntil(() => waiting().length === 0);
    expect(waiting()).toEqual([]);
    expect(await cards().count()).toBe(2);
  });

  it('fichier qui n’est pas un document Word : message clair, rien en attente', async () => {
    await willChoose('faux.docx', Buffer.from('texte fictif, pas un document Word'));
    await openImport();
    await dialog().locator('.rs-status[data-state=error]').waitFor();
    expect(waiting()).toEqual([]);
    await page().keyboard.press('Escape');
    await dialog().waitFor({ state: 'detached' });
  });

  it('après relance : rapport toujours consultable, chapitres dans l’atelier Écriture', async () => {
    await launched.close({ keepData: true });
    launched = await launchApp({ userData });
    await card('Le Phare importé').waitFor();

    await card('Le Phare importé')
      .getByRole('button', { name: 'Rapport d’importation de Le Phare importé' })
      .click();
    await dialog().locator('[data-testid=import-report]').waitFor();
    expect(await dialog().locator('[data-testid=import-source]').textContent()).toContain(
      'phare-fictif.docx (aucune modification suivie)',
    );
    expect(await accessibilityViolations()).toEqual([]);
    await page().keyboard.press('Escape');
    await dialog().waitFor({ state: 'detached' });

    await page().getByRole('button', { name: 'Ouvrir Le Phare importé' }).click();
    await page().waitForSelector('[aria-label="Plan du roman"]');
    expect(
      await page().locator('[data-testid=chapter] .writing__chapter-title').allTextContents(),
    ).toEqual(['Chapitre premier', 'Chapitre deux']);
  });
});
