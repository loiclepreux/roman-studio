import { AxeBuilder } from '@axe-core/playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Structure du roman depuis la fenêtre (L06.04 ; CA-028.01, CA-028.02) :
 * scinder, fusionner, déplacer des scènes, statuts, verrou de chapitre.
 * Textes fictifs, profil relancé.
 */

const TITLE = 'Le Phare fictif';
const PARAGRAPHS = ['Un phare fictif.', 'Deux mouettes.', 'Trois vagues.', 'Quatre étoiles.'];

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
const text = () => page().locator('[role=textbox][aria-multiline=true]');
const chapterItem = (position: number) => page().locator('[data-testid=chapter]').nth(position);
const domIds = () =>
  text().evaluate((element) =>
    [...element.children].map((child) => child.getAttribute('data-block-id') ?? ''),
  );

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map(
    (violation) =>
      `${violation.id} : ${violation.help} → ${violation.nodes.map((node) => node.html.slice(0, 120)).join(' | ')}`,
  );
}

async function waitForScene(title: string) {
  await page().waitForFunction(
    (wanted) => document.querySelector('[data-testid=scene-title]')?.textContent === wanted,
    title,
  );
}

async function waitSaved() {
  await page().waitForFunction(
    () =>
      document.querySelector('[data-testid=text-state]')?.getAttribute('data-state') === 'saved',
  );
}

interface StoredChapter {
  title: string;
  locked?: boolean;
  scenes: {
    id: string;
    title: string;
    status: string;
    blocks: { id: string; node: { content?: { text?: string }[] } }[];
  }[];
}

/** Arbre publié du manuscrit, lu par le contrat public. */
async function stored() {
  return page().evaluate(async () => {
    const library = (await window.romanStudio.invoke('manuscripts:library', {
      requestId: crypto.randomUUID(),
      payload: {},
    })) as { data: { novels: { manuscriptId: string }[] } };
    const manuscriptId = library.data.novels[0]?.manuscriptId ?? '';
    const read = (await window.romanStudio.invoke('manuscripts:read', {
      requestId: crypto.randomUUID(),
      payload: { manuscriptId },
    })) as { data: { revision: { sequence: number }; state: { chapters: StoredChapter[] } } };
    return {
      manuscriptId,
      sequence: read.data.revision.sequence,
      chapters: read.data.state.chapters,
    };
  });
}

const outline = (chapters: readonly StoredChapter[]) =>
  chapters.map((chapter) => ({
    chapter: chapter.title,
    ...(chapter.locked === true ? { locked: true } : {}),
    scenes: chapter.scenes.map((scene) => ({
      title: scene.title,
      status: scene.status,
      text: scene.blocks.map((block) =>
        (block.node.content ?? []).map((inline) => inline.text).join(''),
      ),
      ids: scene.blocks.map((block) => block.id),
    })),
  }));

let ids: string[] = [];

describe('Structure du roman (L06.04)', () => {
  it('scinder au curseur (Ctrl+Maj+Entrée) : la suite part dans « Scène 1 (suite) », mêmes identifiants', async () => {
    await page().waitForSelector('.library__empty');
    await page().click('button:has-text("Nouveau roman")');
    await page().fill('[role=dialog] input:not([type=radio])', TITLE);
    await page().keyboard.press('Enter');
    await page()
      .getByRole('button', { name: `Ouvrir ${TITLE}` })
      .click();
    await page().getByRole('button', { name: 'Nouveau chapitre' }).click();
    await text().waitFor();

    await text().click();
    for (const [position, paragraph] of PARAGRAPHS.entries()) {
      if (position > 0) {
        await page().keyboard.press('Enter');
      }
      await page().keyboard.type(paragraph);
    }
    await waitSaved();
    ids = await domIds();
    expect(ids).toHaveLength(4);

    await text().locator('p').nth(2).click();
    await page().keyboard.press('Control+Shift+Enter');
    await waitForScene('Scène 1 (suite)');

    expect(await text().locator('p').allTextContents()).toEqual(PARAGRAPHS.slice(2));
    expect(await domIds()).toEqual(ids.slice(2));
    expect(outline((await stored()).chapters)).toEqual([
      {
        chapter: 'Chapitre 1',
        scenes: [
          { title: 'Scène 1', status: 'draft', text: PARAGRAPHS.slice(0, 2), ids: ids.slice(0, 2) },
          {
            title: 'Scène 1 (suite)',
            status: 'draft',
            text: PARAGRAPHS.slice(2),
            ids: ids.slice(2),
          },
        ],
      },
    ]);
  });

  it('fusionner avec la suivante : texte, ordre et identifiants d’origine (CA-028.01)', async () => {
    await page().getByRole('button', { name: 'Scène 1', exact: true }).click();
    await waitForScene('Scène 1');
    await page().getByRole('button', { name: 'Fusionner avec la suivante' }).click();
    await page().waitForFunction(() => document.querySelectorAll('.writing__scene').length === 1);

    expect(await text().locator('p').allTextContents()).toEqual(PARAGRAPHS);
    expect(await domIds()).toEqual(ids);
    expect(outline((await stored()).chapters)[0]?.scenes).toEqual([
      { title: 'Scène 1', status: 'draft', text: PARAGRAPHS, ids },
    ]);
    expect(
      await page().getByRole('button', { name: 'Fusionner avec la suivante' }).isDisabled(),
    ).toBe(true);
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('statut et déplacement vers un autre chapitre : conservés après relance', async () => {
    await page().selectOption('#rs-scene-status', 'revision');
    await page().waitForFunction(
      () => document.querySelector('[data-testid=scene-status]')?.textContent === 'Révision',
    );

    await page().getByRole('button', { name: 'Nouveau chapitre' }).click();
    await page().waitForFunction(
      () => document.querySelectorAll('[data-testid=chapter]').length === 2,
    );
    await chapterItem(0).getByRole('button', { name: 'Scène 1', exact: true }).click();
    await page().waitForFunction(
      () => document.querySelector('[data-testid=chapter] [aria-current=true]') !== null,
    );

    await page().getByRole('button', { name: 'Déplacer vers…' }).click();
    expect(await accessibilityViolations()).toEqual([]);
    await page().selectOption('[role=dialog] select', { label: 'Chapitre 2' });
    await page().locator('[role=dialog] button[type=submit]').click();
    await page().waitForSelector('[role=dialog]', { state: 'detached' });

    const expected = [
      { chapter: 'Chapitre 1', scenes: [] },
      {
        chapter: 'Chapitre 2',
        scenes: [
          expect.objectContaining({ title: 'Scène 1', status: 'draft', text: [] }),
          { title: 'Scène 1', status: 'revision', text: PARAGRAPHS, ids },
        ],
      },
    ];
    expect(outline((await stored()).chapters)).toEqual(expected);
    expect(await chapterItem(1).locator('[data-testid=scene-status]').allTextContents()).toEqual([
      'Brouillon',
      'Révision',
    ]);

    await launched.close({ keepData: true });
    launched = await launchApp({ userData });
    await page()
      .getByRole('button', { name: `Ouvrir ${TITLE}` })
      .click();
    await text().waitFor();
    expect(outline((await stored()).chapters)).toEqual(expected);
  });

  it('chapitre verrouillé : lecture seule à l’écran, commande directe refusée (CA-028.02)', async () => {
    await page().getByRole('button', { name: 'Verrouiller le chapitre Chapitre 2' }).click();
    await page().waitForSelector('[data-testid=chapter-locked]');
    await chapterItem(1).getByRole('button', { name: 'Scène 1', exact: true }).nth(1).click();
    await page().waitForSelector('[data-testid=locked-note]');

    expect(await text().getAttribute('contenteditable')).toBe('false');
    expect(await text().getAttribute('aria-readonly')).toBe('true');
    for (const name of [
      'Scinder ici',
      'Monter la scène',
      'Déplacer vers…',
      'Renommer la scène Scène 1',
    ]) {
      expect([name, await page().getByRole('button', { name, exact: true }).isDisabled()]).toEqual([
        name,
        true,
      ]);
    }
    expect(await page().isDisabled('#rs-scene-status')).toBe(true);
    expect(
      await page().getByRole('button', { name: 'Nouvelle scène dans Chapitre 2' }).isDisabled(),
    ).toBe(true);
    expect(await accessibilityViolations()).toEqual([]);

    // Frapper au clavier ne change rien.
    await text().click();
    await page().keyboard.type('Interdit.');
    expect(await text().locator('p').allTextContents()).toEqual(PARAGRAPHS);

    // Commande envoyée directement : refusée par le domaine, rien n'est écrit.
    const before = await stored();
    const refused = await page().evaluate(
      async ({ manuscriptId, sequence, blockId }) =>
        window.romanStudio.invoke('manuscripts:change', {
          requestId: crypto.randomUUID(),
          commandId: crypto.randomUUID(),
          expectedRevision: sequence,
          payload: {
            manuscriptId,
            changes: [
              {
                op: 'setBlock',
                blockId,
                node: { type: 'paragraph', content: [{ type: 'text', text: 'Interdit.' }] },
              },
            ],
          },
        }),
      { manuscriptId: before.manuscriptId, sequence: before.sequence, blockId: ids[0] ?? '' },
    );
    expect(refused).toMatchObject({
      ok: false,
      error: {
        code: 'CONFLICT',
        message: 'Le chapitre « Chapitre 2 » est verrouillé : déverrouillez-le pour le modifier.',
      },
    });
    expect(await stored()).toEqual(before);
  });

  it('déverrouiller : le texte se modifie et s’enregistre de nouveau', async () => {
    await page().getByRole('button', { name: 'Déverrouiller le chapitre Chapitre 2' }).click();
    await page().waitForSelector('[data-testid=locked-note]', { state: 'detached' });
    expect(await text().getAttribute('contenteditable')).toBe('true');

    await text().locator('p').nth(3).click();
    await page().keyboard.press('End');
    await page().keyboard.type(' Fin.');
    await waitSaved();

    const scenes = outline((await stored()).chapters)[1]?.scenes ?? [];
    expect(scenes[1]?.text).toEqual([...PARAGRAPHS.slice(0, 3), 'Quatre étoiles. Fin.']);
    expect(scenes[1]?.ids).toEqual(ids);
  });
});
