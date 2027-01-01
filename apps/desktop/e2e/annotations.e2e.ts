import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import type { BrowserWindow } from 'electron';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { pdfTextSizes } from '../../../packages/export/tests/fixtures/pdfSizes.ts';
import { unzip } from '../../../packages/export/tests/fixtures/zip.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Notes privées et commentaires dans l'atelier Écriture (L12.05 ;
 * REQ-FUN-032.01 à 032.04, 028.04 ; description docs/project/l12-spec.md,
 * §§ 6 et 11). Roman fictif ; profil relancé ; les fenêtres « Enregistrer
 * sous » sont remplacées par des choix fictifs.
 */

const NOVEL = 'Le Phare annoté';
const FIRST = 'Le matin, Élodie ouvrit la porte. Le ciel était bleu.';
const SECOND = 'Marc attendait près du puits.';
const SECRET = 'Note secrète fictive, jamais exportée.';
const REMARK = 'Commentaire fictif : trop rapide ?';

let launched: LaunchedApp;
let userData = '';
let exportsFolder = '';

const page = () => launched.page;
const text = () => page().locator('.rs-editor__text');
const panel = () => page().locator('[data-testid=annotations-panel]');
const comments = () => panel().locator('[data-testid=comment]');
const highlighted = () => text().locator('.rs-annotated').allTextContents();
const selected = () => page().evaluate(() => window.getSelection()?.toString() ?? '');

const data = async <T>(command: string, payload: unknown, expectedRevision?: number) => {
  const response = (await page().evaluate(
    ([name, value, revision]) =>
      window.romanStudio.invoke(name, {
        requestId: crypto.randomUUID(),
        commandId: crypto.randomUUID(),
        ...(revision === null ? {} : { expectedRevision: revision }),
        payload: value,
      }),
    [command, payload, expectedRevision ?? null] as const,
  )) as { ok: boolean; data?: T; error?: unknown };
  expect(response.ok, `${command} : ${JSON.stringify(response.error)}`).toBe(true);
  return response.data as T;
};

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map(
    (violation) =>
      `${violation.id} : ${violation.help} → ${violation.nodes.map((node) => node.html.slice(0, 160)).join(' | ')}`,
  );
}

/** Raccourci envoyé comme une vraie frappe (touche physique M). */
const commentShortcut = () =>
  launched.app.evaluate(({ BrowserWindow: windows }) => {
    const contents = (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents;
    contents?.sendInputEvent({ type: 'keyDown', keyCode: 'M', modifiers: ['control', 'shift'] });
    contents?.sendInputEvent({ type: 'keyUp', keyCode: 'M', modifiers: ['control', 'shift'] });
  });

/** Sélectionne la première occurrence de `passage` dans le texte affiché. */
async function selectInText(passage: string) {
  await text().evaluate((element, wanted) => {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);

    for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
      const at = node.textContent?.indexOf(wanted) ?? -1;

      if (at >= 0) {
        (element as HTMLElement).focus();
        const range = document.createRange();
        range.setStart(node, at);
        range.setEnd(node, at + wanted.length);
        const selection = window.getSelection();
        selection?.removeAllRanges();
        selection?.addRange(range);
        return;
      }
    }

    throw new Error(`passage absent : ${wanted}`);
  }, passage);
  await expect.poll(selected).toBe(passage);
}

async function waitSaved() {
  await page().waitForFunction(
    () =>
      document.querySelector('[data-testid=text-state]')?.getAttribute('data-state') === 'saved',
    undefined,
    { timeout: 15_000 },
  );
}

async function openNovel() {
  await page()
    .getByRole('button', { name: `Ouvrir ${NOVEL}` })
    .click();
  await page().waitForSelector('[aria-label="Plan du roman"]');
  await text().waitFor();
}

async function openPanel() {
  const button = page().getByRole('button', { name: /^Annotations,/u });

  if ((await button.getAttribute('aria-expanded')) !== 'true') {
    await button.click();
  }

  await panel().waitFor();
}

async function relaunch() {
  await launched.close({ keepData: true });
  launched = await launchApp({ userData });
  await prepareDialogs();
  await openNovel();
}

async function prepareDialogs() {
  await launched.app.evaluate(({ dialog }, folder) => {
    let count = 0;
    dialog.showSaveDialog = (...args: unknown[]) => {
      count += 1;
      const options = args.at(-1) as { filters?: { extensions?: string[] }[] } | undefined;
      const pdf = options?.filters?.some((filter) => filter.extensions?.includes('pdf')) ?? false;
      return Promise.resolve({
        canceled: false,
        filePath: `${folder}/Annoté ${String(count)}.${pdf ? 'pdf' : 'docx'}`,
      });
    };
  }, exportsFolder);
}

/** Commentaire dont la citation commence par `quote`. */
const commentOn = (quote: string) => comments().filter({ hasText: `« ${quote}` });

beforeAll(async () => {
  launched = await launchApp();
  userData = launched.userData;
  exportsFolder = join(userData, 'Exports');
  mkdirSync(exportsFolder, { recursive: true });
  await prepareDialogs();
  await page().waitForSelector('.library__empty');

  const { manuscriptId } = await data<{ manuscriptId: string }>('manuscripts:createNovel', {
    title: NOVEL,
  });
  const chapterId = crypto.randomUUID();
  const sceneId = crypto.randomUUID();
  await data(
    'manuscripts:change',
    {
      manuscriptId,
      changes: [
        { op: 'addChapter', chapterId, title: 'Chapitre 1' },
        { op: 'addScene', chapterId, sceneId, title: 'Aube' },
        ...[FIRST, SECOND].map((value) => ({
          op: 'insertBlock',
          sceneId,
          blockId: crypto.randomUUID(),
          node: { type: 'paragraph', content: [{ type: 'text', text: value }] },
        })),
      ],
    },
    1,
  );
  await page().reload();
  await openNovel();
}, 120_000);

afterAll(async () => {
  await launched.close();
});

describe('Commentaires ancrés (L12.05)', () => {
  it('Ctrl+Maj+M sur une phrase : commentaire créé, passage surligné ; accessible', async () => {
    await selectInText('ouvrit la porte');
    await commentShortcut();
    await panel().waitFor();
    const field = panel().getByRole('textbox', { name: 'Texte du commentaire' });
    await expect
      .poll(() => field.evaluate((element) => element === document.activeElement))
      .toBe(true);
    await field.fill(REMARK);
    await panel().getByRole('button', { name: 'Enregistrer' }).click();

    await commentOn('ouvrit la porte').getByText(REMARK).waitFor();
    expect(await commentOn('ouvrit la porte').getAttribute('data-state')).toBe('attached');
    expect(await highlighted()).toEqual(['ouvrit la porte']);
    expect(
      await page()
        .getByRole('button', { name: /^Annotations,/u })
        .textContent(),
    ).toBe('Annotations (1)');
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('sélection sur deux paragraphes : refusée avec un message clair (point D)', async () => {
    await text().evaluate((element) => {
      const paragraphs = element.querySelectorAll('p');
      const texts = (paragraph: Element | undefined) => {
        const found: Text[] = [];
        const walker = document.createTreeWalker(paragraph ?? element, NodeFilter.SHOW_TEXT);

        for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
          found.push(node as Text);
        }

        return found;
      };
      const range = document.createRange();
      range.setStart(texts(paragraphs[0]).at(-1) ?? element, 0);
      range.setEnd(texts(paragraphs[1])[0] ?? element, 4);
      (element as HTMLElement).focus();
      window.getSelection()?.removeAllRanges();
      window.getSelection()?.addRange(range);
    });
    await panel().getByRole('button', { name: '+ Commenter la sélection' }).click();
    await panel()
      .getByText(
        'Un commentaire porte sur un seul paragraphe : sélectionnez un passage plus court.',
      )
      .waitFor();
    expect(await comments().count()).toBe(1);
  });

  it('texte inséré avant, relance, « Aller au passage » : la phrase est sélectionnée (TEST-032.02, TEST-028.04)', async () => {
    await text().locator('p').first().click();
    await page().keyboard.press('Home');
    await page().keyboard.type('Hier. ');
    await waitSaved();

    await relaunch();
    await openPanel();
    expect(await commentOn('ouvrit la porte').getAttribute('data-state')).toBe('attached');
    expect(await highlighted()).toEqual(['ouvrit la porte']);
    await panel().getByRole('button', { name: 'Aller au passage « ouvrit la porte »' }).click();
    await expect.poll(selected).toBe('ouvrit la porte');
  });

  it('résoudre puis rouvrir : statut et historique (TEST-032.03)', async () => {
    await panel()
      .getByRole('button', { name: 'Résoudre le commentaire « ouvrit la porte »' })
      .click();
    await panel().locator('[data-testid=resolved-comments]').waitFor({ state: 'attached' });
    expect(await highlighted()).toEqual([]);
    await panel().getByText('Résolus (1)').click();
    await panel()
      .getByRole('button', { name: 'Rouvrir le commentaire « ouvrit la porte »' })
      .click();
    await expect.poll(() => commentOn('ouvrit la porte').getAttribute('data-status')).toBe('open');
    expect(await highlighted()).toEqual(['ouvrit la porte']);

    await commentOn('ouvrit la porte').getByText('Historique').click();
    await expect
      .poll(() =>
        commentOn('ouvrit la porte')
          .locator('[data-testid=annotation-events] li')
          .allTextContents(),
      )
      .toEqual([
        expect.stringMatching(/ — Créé$/u),
        expect.stringMatching(/ — Texte de l’annotation modifié$/u),
        expect.stringMatching(/ — Résolu$/u),
        expect.stringMatching(/ — Rouvert$/u),
      ]);
  });

  it('passage supprimé : orphelin, note gardée ; « Rattacher à la sélection » (TEST-032.04, chap. 32)', async () => {
    await selectInText('ouvrit la porte');
    await page().keyboard.press('Delete');
    await waitSaved();
    await expect
      .poll(() => commentOn('ouvrit la porte').getAttribute('data-state'))
      .toBe('orphaned');
    await commentOn('ouvrit la porte').getByText('Orphelin').waitFor();
    expect(await commentOn('ouvrit la porte').getByText(REMARK).count()).toBe(1);

    await selectInText('Le ciel était bleu');
    await panel()
      .getByRole('button', { name: 'Rattacher le commentaire « ouvrit la porte » à la sélection' })
      .click();
    await commentOn('Le ciel était bleu').waitFor();
    expect(await commentOn('Le ciel était bleu').getAttribute('data-state')).toBe('attached');
    expect(await highlighted()).toEqual(['Le ciel était bleu']);
  });

  it('passage modifié : « Texte modifié », puis « Garder le nouveau texte »', async () => {
    // Mot remplacé d'un coup (collage) : le nouveau passage le contient en entier.
    await selectInText('bleu');
    await page().keyboard.insertText('gris');
    await waitSaved();
    await expect
      .poll(() => commentOn('Le ciel était bleu').getAttribute('data-state'))
      .toBe('stale');
    expect(
      await commentOn('Le ciel était bleu').locator('[data-testid=current-text]').textContent(),
    ).toBe('Texte actuel : « Le ciel était gris »');

    await panel()
      .getByRole('button', {
        name: 'Garder le nouveau texte pour le commentaire « Le ciel était bleu »',
      })
      .click();
    await commentOn('Le ciel était gris').waitFor();
    expect(await commentOn('Le ciel était gris').getAttribute('data-state')).toBe('attached');
  });
});

describe('Notes privées (L12.05)', () => {
  it('note créée sur la scène, jamais exportée en Word ni en PDF (TEST-032.01)', async () => {
    await panel().getByRole('button', { name: '+ Note privée' }).click();
    const field = panel().getByRole('textbox', { name: 'Texte de la note' });
    await field.fill(SECRET);
    await panel().getByRole('button', { name: 'Enregistrer' }).click();
    await panel().locator('[data-testid=note]').getByText(SECRET).waitFor();

    const library = await data<{ novels: { manuscriptId: string; title: string }[] }>(
      'manuscripts:library',
      {},
    );
    const manuscriptId = library.novels.find((novel) => novel.title === NOVEL)?.manuscriptId;

    for (const format of ['docx', 'pdf'] as const) {
      const prepared = await data<{ exportId: string }>('exports:prepare', {
        manuscriptId,
        format,
      });
      await data('exports:chooseDestination', { exportId: prepared.exportId });
      await data('exports:confirm', { exportId: prepared.exportId, replace: false });
    }

    const files = readdirSync(exportsFolder).sort();
    expect(files).toEqual(['Annoté 1.docx', 'Annoté 2.pdf']);
    const word = await unzip(readFileSync(join(exportsFolder, 'Annoté 1.docx')));
    const xml = [...word.values()].map((part) => part.toString('utf8')).join('\n');
    expect(xml).toContain('Le ciel était gris');
    expect(xml).not.toContain('secrète');
    expect(xml).not.toContain('trop rapide');
    expect([...word.keys()].some((name) => name.includes('comments'))).toBe(false);

    const pdf = [
      ...(await pdfTextSizes(readFileSync(join(exportsFolder, 'Annoté 2.pdf')))).keys(),
    ].join('\n');
    expect(pdf).toContain('Le ciel était gris');
    expect(pdf).not.toContain('secrète');
    expect(pdf).not.toContain('trop rapide');
  });

  it('chapitre verrouillé : annoter reste possible (point E) ; à 200 %, panneau atteignable', async () => {
    await page().getByRole('button', { name: 'Verrouiller le chapitre Chapitre 1' }).click();
    await page().locator('[data-testid=locked-note]').waitFor();
    await selectInText('Marc attendait');
    await panel().getByRole('button', { name: '+ Commenter la sélection' }).click();
    await panel()
      .getByRole('textbox', { name: 'Texte du commentaire' })
      .fill('Verrouillé mais annoté.');
    await panel().getByRole('button', { name: 'Enregistrer' }).click();
    await commentOn('Marc attendait').waitFor();

    await launched.app.evaluate(({ BrowserWindow: windows }) => {
      (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(2);
    });
    const go = panel().getByRole('button', { name: 'Aller au passage « Marc attendait »' });
    await go.scrollIntoViewIfNeeded();
    expect(await go.isVisible()).toBe(true);
    expect(await accessibilityViolations()).toEqual([]);
    await launched.app.evaluate(({ BrowserWindow: windows }) => {
      (windows as typeof BrowserWindow).getAllWindows()[0]?.webContents.setZoomFactor(1);
    });
    await page().getByRole('button', { name: 'Déverrouiller le chapitre Chapitre 1' }).click();
  });

  it('suppression confirmée : l’annotation disparaît, le texte du roman ne change pas', async () => {
    const before = await text().textContent();
    const note = panel().locator('[data-testid=note]');
    await note.getByRole('button', { name: /^Supprimer la note/u }).click();
    await page()
      .getByRole('dialog')
      .getByRole('button', { name: 'Supprimer', exact: true })
      .click();
    await note.waitFor({ state: 'detached' });
    expect(await text().textContent()).toBe(before);
  });
});
