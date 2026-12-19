import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildDocx } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { pdfTextSizes } from '../../../packages/export/tests/fixtures/pdfSizes.ts';
import { unzip } from '../../../packages/export/tests/fixtures/zip.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Parcours de réception de la V0.1 (L10.03 ; plan de pilotage § 27.3,
 * REQ-FUN-003.01 et 003.04) : un seul profil, un roman fictif, de la
 * création à l'exportation, dans l'application réelle et par ses écrans.
 * Les étapes s'enchaînent dans l'ordre ; chacune part de l'état laissé par
 * la précédente. Les fenêtres de choix de fichier du système sont
 * remplacées par des choix fictifs ; la relance automatique après une
 * restauration est remplacée par une relance de l'essai.
 */

const ENV = { ROMAN_STUDIO_TEST_NO_RELAUNCH: '1' };
const NOVEL = 'Le Phare de réception';
const IMPORTED = 'Le Chapitre importé';
const WRITTEN = ['La gardienne fictive monte au phare.', 'Elle allume la lampe.'];
const SECOND_SCENE = 'Le navire fictif passe au large.';
const BEFORE_CRASH = 'Puis la tempête se lève.';
const AFTER_BACKUP = 'Ce paragraphe disparaîtra à la restauration.';

const CHAPTER = buildDocx({
  styles: [
    { id: 'Heading1', name: 'heading 1', type: 'paragraph', outline: 0 },
    { id: 'Heading2', name: 'heading 2', type: 'paragraph', outline: 1 },
  ],
  core: { title: IMPORTED },
  blocks: [
    { runs: [{ t: 'La baie' }], style: 'Heading1' },
    { runs: [{ t: 'Matin' }], style: 'Heading2' },
    { runs: [{ t: 'La gardienne fictive corrige une fautte.' }] },
    { runs: [{ t: 'Soir' }], style: 'Heading2' },
    { runs: [{ t: 'La mer fictive se calme.' }] },
  ],
});

const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

let launched: LaunchedApp;
let userData = '';
let exportsFolder = '';
let chapterFile = '';

const page = () => launched.page;
const dialog = () => page().locator('[role=dialog]');
const text = () => page().locator('[role=textbox][aria-multiline=true]');
const backups = () => page().locator('section.backups');
const titles = () => page().locator('[data-testid=novel-card] h2').allTextContents();

/** Fenêtres du système remplacées par des choix fictifs (à refaire à chaque lancement). */
async function stubDialogs() {
  await launched.app.evaluate(({ dialog: system }, chosen) => {
    system.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, chapterFile);
}

async function chooseExport(name: string) {
  await launched.app.evaluate(
    ({ dialog: system }, chosen) => {
      system.showSaveDialog = () => Promise.resolve({ canceled: false, filePath: chosen });
    },
    join(exportsFolder, name),
  );
}

async function relaunch() {
  launched = await launchApp({ env: ENV, userData });
  await stubDialogs();
}

async function goTo(section: 'Bibliothèque' | 'Réglages') {
  await page().click(`nav button:has-text("${section}")`);
}

async function openNovel(title: string) {
  await goTo('Bibliothèque');
  await page()
    .getByRole('button', { name: `Ouvrir ${title}` })
    .click();
  await page().waitForSelector('[aria-label="Plan du roman"]');
}

async function waitSaved() {
  await page().waitForFunction(
    () =>
      document.querySelector('[data-testid=text-state]')?.getAttribute('data-state') === 'saved',
    undefined,
    { timeout: 15_000 },
  );
}

async function openScene(chapter: number, title: string) {
  await page()
    .locator('[data-testid=chapter]')
    .nth(chapter)
    .getByRole('button', { name: title, exact: true })
    .click();
  await page().waitForFunction(
    (wanted) => document.querySelector('[data-testid=scene-title]')?.textContent === wanted,
    title,
  );
}

const paragraphs = () => text().locator('p').allTextContents();

/** Arbre publié du roman nommé, lu par le contrat public. */
async function stored(title: string) {
  return page().evaluate(async (wanted) => {
    const library = (await window.romanStudio.invoke('manuscripts:library', {
      requestId: crypto.randomUUID(),
      payload: {},
    })) as { data: { novels: { manuscriptId: string; title: string }[] } };
    const manuscriptId =
      library.data.novels.find((novel) => novel.title === wanted)?.manuscriptId ?? '';
    const read = (await window.romanStudio.invoke('manuscripts:read', {
      requestId: crypto.randomUUID(),
      payload: { manuscriptId },
    })) as {
      data: {
        state: {
          chapters: {
            title: string;
            scenes: { title: string; blocks: { node: { content?: { text?: string }[] } }[] }[];
          }[];
        };
      };
    };
    return read.data.state.chapters.map((chapter) => ({
      chapter: chapter.title,
      scenes: chapter.scenes.map((scene) => ({
        title: scene.title,
        text: scene.blocks.map((block) =>
          (block.node.content ?? []).map((inline) => inline.text ?? '').join(''),
        ),
      })),
    }));
  }, title);
}

/** Copie immuable du document importé (nom = empreinte de l'original). */
function importedCopy() {
  return join(launched.workspace, 'sources', `${sha256(readFileSync(chapterFile))}.docx`);
}

async function openExport() {
  await page().getByRole('button', { name: 'Exporter…' }).click();
  await dialog().locator('[data-testid=export-report]').waitFor();
}

async function exportAs(format: 'Word (.docx)' | 'PDF', name: string) {
  await openExport();
  await dialog().getByLabel(format).check();
  await dialog().locator('[data-testid=export-report]').waitFor();
  await chooseExport(name);
  await dialog().getByRole('button', { name: 'Choisir le fichier…' }).click();
  await dialog().getByText(`Fichier : ${name}`).waitFor();
  await dialog().getByRole('button', { name: 'Exporter', exact: true }).click();
  await dialog()
    .getByText(new RegExp(`^Exporté : ${name.replace('.', '\\.')}`, 'u'))
    .waitFor({ timeout: 30_000 });
  await page().keyboard.press('Escape');
}

beforeAll(async () => {
  launched = await launchApp({ env: ENV });
  userData = launched.userData;
  exportsFolder = join(userData, 'Exports');
  mkdirSync(exportsFolder, { recursive: true });
  chapterFile = join(userData, 'chapitre-fictif.docx');
  writeFileSync(chapterFile, CHAPTER);
  await stubDialogs();
});

afterAll(async () => {
  await launched.close();
});

describe('Parcours de réception de la V0.1 (L10.03 ; plan § 27.3)', () => {
  it('1. projet et manuscrit : un roman créé, sans compte ni réseau', async () => {
    await page().waitForSelector('.library__empty');
    await page().click('button:has-text("Nouveau roman")');
    await page().fill('[role=dialog] input:not([type=radio])', NOVEL);
    await page().keyboard.press('Enter');
    await page().waitForSelector('[data-testid=novel-card]');
    expect(await titles()).toEqual([NOVEL]);
  });

  it('2. chapitres, scènes et modifications ; 3. enregistrement automatique, sans Ctrl+S', async () => {
    await openNovel(NOVEL);
    await page().getByRole('button', { name: 'Nouveau chapitre' }).click();
    await text().waitFor();
    await text().click();
    await page().keyboard.type(WRITTEN[0] ?? '');
    await page().keyboard.press('Enter');
    await page().keyboard.type(WRITTEN[1] ?? '');
    await waitSaved();

    await page().getByRole('button', { name: 'Nouvelle scène dans Chapitre 1' }).click();
    await page().waitForFunction(() => document.querySelectorAll('.writing__scene').length === 2);
    await text().click();
    await page().keyboard.type(SECOND_SCENE);
    await waitSaved();

    // Modification documentaire : la seconde scène part dans un nouveau chapitre.
    await page().getByRole('button', { name: 'Nouveau chapitre' }).click();
    await page().waitForFunction(
      () => document.querySelectorAll('[data-testid=chapter]').length === 2,
    );
    await page()
      .locator('[data-testid=chapter]')
      .nth(0)
      .getByRole('button', { name: 'Scène 2', exact: true })
      .click();
    await page().getByRole('button', { name: 'Déplacer vers…' }).click();
    await page().selectOption('[role=dialog] select', { label: 'Chapitre 2' });
    await page().locator('[role=dialog] button[type=submit]').click();
    await page().waitForSelector('[role=dialog]', { state: 'detached' });

    expect(await stored(NOVEL)).toEqual([
      { chapter: 'Chapitre 1', scenes: [{ title: 'Scène 1', text: WRITTEN }] },
      {
        chapter: 'Chapitre 2',
        scenes: [
          expect.objectContaining({ title: 'Scène 1' }),
          { title: 'Scène 2', text: [SECOND_SCENE] },
        ],
      },
    ]);
  });

  it('4. fermeture inattendue, puis récupération : le texte confirmé est retrouvé', async () => {
    await openScene(0, 'Scène 1');
    await text().click();
    await page().keyboard.press('Control+End');
    await page().keyboard.press('Enter');
    await page().keyboard.type(BEFORE_CRASH);
    await waitSaved();

    await launched.kill();
    await relaunch();
    await openNovel(NOVEL);
    await openScene(0, 'Scène 1');
    await text().waitFor();
    expect(await paragraphs()).toEqual([...WRITTEN, BEFORE_CRASH]);
  });

  it('5. sauvegarde, puis 6. restauration : l’espace revient à l’état sauvegardé', async () => {
    await goTo('Réglages');
    await backups().waitFor();
    await backups().getByRole('button', { name: 'Sauvegarder maintenant' }).click();
    await backups().locator('[data-state=success]').waitFor();

    await openNovel(NOVEL);
    await openScene(0, 'Scène 1');
    await text().click();
    await page().keyboard.press('Control+End');
    await page().keyboard.press('Enter');
    await page().keyboard.type(AFTER_BACKUP);
    await waitSaved();

    await goTo('Réglages');
    await backups().locator('[data-testid=backup-list] tbody tr').first().waitFor();
    await backups()
      .getByRole('button', { name: /^Restaurer la sauvegarde du / })
      .first()
      .click();
    await dialog().waitFor();
    const exited = new Promise((resolve) => launched.app.process().once('exit', resolve));
    await dialog().getByRole('button', { name: 'Restaurer et redémarrer' }).click();
    await exited;

    await relaunch();
    const notice = page().locator('[data-testid=restore-notice]');
    await notice.waitFor();
    await notice.getByRole('button', { name: 'Compris' }).click();
    await openNovel(NOVEL);
    await openScene(0, 'Scène 1');
    await text().waitFor();
    expect(await paragraphs()).toEqual([...WRITTEN, BEFORE_CRASH]);
  });

  it('7. importation Word : rapport, roman créé, copie immuable de l’original', async () => {
    await goTo('Bibliothèque');
    await page().getByRole('button', { name: 'Importer un document Word' }).click();
    await dialog().locator('[data-testid=import-report]').waitFor();
    await dialog().getByRole('button', { name: 'Importer', exact: true }).click();
    await page().waitForSelector('[role=dialog]', { state: 'detached' });
    expect((await titles()).sort()).toEqual([IMPORTED, NOVEL].sort());
    expect(readFileSync(importedCopy()).equals(readFileSync(chapterFile))).toBe(true);
  });

  it('8. correction : une faute remplacée après aperçu, rien d’autre ne change', async () => {
    await openNovel(IMPORTED);
    await text().waitFor();
    await page().getByRole('button', { name: 'Rechercher dans le roman' }).click();
    const panel = page().locator('[data-testid=find-panel]');
    await panel.getByRole('searchbox', { name: 'Rechercher dans le roman' }).fill('fautte');
    await panel.getByRole('textbox', { name: 'Remplacer par' }).fill('faute');
    await panel.getByRole('button', { name: 'Prévisualiser le remplacement' }).click();
    await panel.locator('[data-testid=replace-choice]').first().waitFor();
    await panel.locator('[data-testid=replace-choice] input[type=checkbox]').first().check();
    await panel.getByRole('button', { name: 'Remplacer l’occurrence cochée' }).click();
    await page().locator('[data-testid=replace-notice]').waitFor();

    expect(await stored(IMPORTED)).toEqual([
      {
        chapter: 'La baie',
        scenes: [
          { title: 'Matin', text: ['La gardienne fictive corrige une faute.'] },
          { title: 'Soir', text: ['La mer fictive se calme.'] },
        ],
      },
    ]);
  });

  it('9. mise en forme : titres de chapitre à 24 pt pour tout le roman', async () => {
    await goTo('Réglages');
    const styles = page().locator('[data-testid=export-styles]');
    await styles.locator('form').waitFor();
    await styles.getByLabel('Titre de chapitre').selectOption('24');
    await styles.getByRole('button', { name: 'Enregistrer' }).click();
    await styles.getByText('Réglages d’exportation enregistrés.').waitFor();
  });

  it('10. exportation Word et PDF : fichiers relus, correction et mise en forme présentes, source intacte (CA-003.01)', async () => {
    await openNovel(IMPORTED);
    await text().waitFor();
    await exportAs('Word (.docx)', 'Réception.docx');
    await exportAs('PDF', 'Réception.pdf');
    expect(readdirSync(exportsFolder).sort()).toEqual(['Réception.docx', 'Réception.pdf']);

    const word = await unzip(readFileSync(join(exportsFolder, 'Réception.docx')));
    const document = word.get('word/document.xml')?.toString('utf8') ?? '';
    expect(document).toContain('La gardienne fictive corrige une faute.');
    expect(document).not.toContain('fautte');
    expect(word.get('word/styles.xml')?.toString('utf8') ?? '').toMatch(
      /w:styleId="Heading1"[\s\S]*?<w:sz w:val="48"\/>/u,
    );

    const sizes = await pdfTextSizes(readFileSync(join(exportsFolder, 'Réception.pdf')));
    expect(sizes.get('La baie')).toBe(24);
    expect(sizes.get('La gardienne fictive corrige une faute.')).toBe(12);

    // La source n'a pas changé : ni l'original, ni sa copie immuable.
    expect(readFileSync(importedCopy()).equals(CHAPTER)).toBe(true);
    expect(readFileSync(chapterFile).equals(CHAPTER)).toBe(true);
  });

  it('11. rapport lu, export refusé : aucun fichier publié, même provisoire (CA-003.04)', async () => {
    for (const close of ['Escape', 'Fermer'] as const) {
      await openExport();
      await chooseExport('Refusé.docx');
      await dialog().getByRole('button', { name: 'Choisir le fichier…' }).click();
      await dialog().getByText('Fichier : Refusé.docx').waitFor();
      if (close === 'Escape') {
        await page().keyboard.press('Escape');
      } else {
        await dialog().getByRole('button', { name: 'Fermer' }).click();
      }
      await page().waitForSelector('[role=dialog]', { state: 'detached' });
    }

    await page().waitForTimeout(1000);
    expect(readdirSync(exportsFolder).sort()).toEqual(['Réception.docx', 'Réception.pdf']);
    const pending = join(userData, 'exportation');
    expect(existsSync(pending) ? readdirSync(pending) : []).toEqual([]);
  });
});
