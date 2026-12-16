import { AxeBuilder } from '@axe-core/playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Atelier Écriture depuis la fenêtre (L06.02 ; CA-027.01, CA-027.02,
 * CA-029.01, CA-029.03, CA-029.04). Textes fictifs, profil relancé.
 */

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
const state = () => page().textContent('[data-testid=text-state]');
const blockIds = () =>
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
      `${violation.id} : ${violation.help} → ${violation.nodes.map((node) => node.html.slice(0, 160)).join(' | ')}`,
  );
}

async function openNovel(title: string) {
  await page()
    .getByRole('button', { name: `Ouvrir ${title}` })
    .click();
  await page().waitForSelector('[aria-label="Plan du roman"]');
}

async function relaunch() {
  await launched.close({ keepData: true });
  launched = await launchApp({ userData });
  await openNovel('Le Phare fictif');
  await text().waitFor();
}

/** Révision publiée du manuscrit ouvert, lue par le contrat public. */
async function storedScene(index = 0) {
  return page().evaluate(async (position) => {
    const library = (await window.romanStudio.invoke('manuscripts:library', {
      requestId: crypto.randomUUID(),
      payload: {},
    })) as { data: { novels: { manuscriptId: string }[] } };
    const manuscriptId = library.data.novels[0]?.manuscriptId;
    const read = (await window.romanStudio.invoke('manuscripts:read', {
      requestId: crypto.randomUUID(),
      payload: { manuscriptId },
    })) as {
      data: { state: { chapters: { scenes: { blocks: { id: string; node: unknown }[] }[] }[] } };
    };
    return read.data.state.chapters[0]?.scenes[position]?.blocks ?? [];
  }, index);
}

let ids: string[] = [];

describe('Atelier Écriture (L06.02)', () => {
  it('roman neuf : plan vide, puis un chapitre et sa première scène (CA-027.01)', async () => {
    await page().waitForSelector('.library__empty');
    await page().click('button:has-text("Nouveau roman")');
    await page().fill('[role=dialog] input:not([type=radio])', 'Le Phare fictif');
    await page().keyboard.press('Enter');
    await page().waitForSelector('[data-testid=novel-card]');
    await openNovel('Le Phare fictif');

    expect(await page().textContent('.writing__empty')).toBe('Commencez par créer un chapitre.');
    expect(await accessibilityViolations()).toEqual([]);

    await page().getByRole('button', { name: 'Nouveau chapitre' }).click();
    await text().waitFor();
    expect(
      await page().locator('[data-testid=chapter] .writing__chapter-title').allTextContents(),
    ).toEqual(['Chapitre 1']);
    expect(await page().textContent('[data-testid=scene-title]')).toBe('Scène 1');
    expect(
      await page()
        .getByRole('button', { name: 'Scène 1', exact: true })
        .getAttribute('aria-current'),
    ).toBe('true');
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('gras, italique, titre au raccourci : nœuds sémantiques enregistrés (CA-029.01, CA-029.04)', async () => {
    await text().click();
    await page().keyboard.type('Il était une fois sur une île');

    // Sélectionner un mot (comme à la souris), puis appliquer la mise en forme.
    const select = async (from: number, length: number) => {
      await text().evaluate(
        (element, [start, size]) => {
          // Position dans le texte du paragraphe, quels que soient ses nœuds.
          const paragraph = element.querySelector('p');
          const walker = document.createTreeWalker(paragraph ?? element, NodeFilter.SHOW_TEXT);
          const at = (offset: number): [Node, number] | undefined => {
            let rest = offset;
            walker.currentNode = paragraph ?? element;

            for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
              const size = node.textContent?.length ?? 0;

              if (rest <= size) {
                return [node, rest];
              }

              rest -= size;
            }

            return undefined;
          };
          const begin = at(start ?? 0);
          const end = at((start ?? 0) + (size ?? 0));

          if (begin && end) {
            const range = document.createRange();
            range.setStart(...begin);
            range.setEnd(...end);
            const selection = window.getSelection();
            selection?.removeAllRanges();
            selection?.addRange(range);
          }
        },
        [from, length],
      );
      await page().waitForFunction((size) => String(window.getSelection()).length === size, length);
    };
    await select(13, 4);
    await page().keyboard.press('Control+b');
    await select(26, 3);
    await page().keyboard.press('Control+i');
    await text().locator('p').click();
    await page().keyboard.press('End');
    await page().keyboard.press('Enter');
    await page().keyboard.type('Titre fictif');
    await page().keyboard.press('Control+Alt+2');

    // En attente, ou déjà enregistré automatiquement (L06.03) : jamais en échec.
    expect(['pending', 'saving', 'saved']).toContain(
      await page().getAttribute('[data-testid=text-state]', 'data-state'),
    );
    expect(await text().locator('strong').textContent()).toBe('fois');
    expect(await text().locator('em').textContent()).toBe('île');
    expect(await text().locator('h2').textContent()).toBe('Titre fictif');
    expect(await page().getByRole('button', { name: 'Titre 2' }).getAttribute('aria-pressed')).toBe(
      'true',
    );

    await page().keyboard.press('Control+s');
    await page().waitForFunction(
      () =>
        document.querySelector('[data-testid=text-state]')?.getAttribute('data-state') === 'saved',
    );

    const blocks = await storedScene();
    expect(blocks.map((block) => block.node)).toEqual([
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Il était une ' },
          { type: 'text', text: 'fois', marks: [{ type: 'bold' }] },
          { type: 'text', text: ' sur une ' },
          { type: 'text', text: 'île', marks: [{ type: 'italic' }] },
        ],
      },
      { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'Titre fictif' }] },
    ]);
    ids = await blockIds();
    expect(ids).toEqual(blocks.map((block) => block.id));
  });

  it('annuler puis rétablir : texte initial puis modifié (CA-029.03)', async () => {
    // L'annulation regroupe les frappes rapprochées (moins de 500 ms) :
    // une pause sépare cette modification de la précédente.
    await page().waitForTimeout(700);
    await page().keyboard.type(' ajouté');
    expect(await text().locator('h2').textContent()).toBe('Titre fictif ajouté');

    await page().keyboard.press('Control+z');
    expect(await text().locator('h2').textContent()).toBe('Titre fictif');

    await page().keyboard.press('Control+y');
    expect(await text().locator('h2').textContent()).toBe('Titre fictif ajouté');

    await page().keyboard.press('Control+z');
    expect(await text().locator('h2').textContent()).toBe('Titre fictif');
  });

  it('déplacer un paragraphe : identifiants inchangés, après relance aussi (CA-027.02)', async () => {
    await page().keyboard.press('Alt+Shift+ArrowUp');
    expect(await blockIds()).toEqual([ids[1], ids[0]]);
    expect(await text().evaluate((element) => element.firstElementChild?.tagName)).toBe('H2');

    await page().keyboard.press('Control+s');
    await page().waitForFunction(
      () =>
        document.querySelector('[data-testid=text-state]')?.getAttribute('data-state') === 'saved',
    );

    await relaunch();
    expect(await blockIds()).toEqual([ids[1], ids[0]]);
    expect(await text().locator('strong').textContent()).toBe('fois');
    expect(await text().locator('em').textContent()).toBe('île');
    expect(await text().locator('h2').textContent()).toBe('Titre fictif');
  });

  it('changer de scène enregistre le texte ; renommer une scène', async () => {
    await page().getByRole('button', { name: 'Nouvelle scène dans Chapitre 1' }).click();
    await page().waitForFunction(
      () => document.querySelector('[data-testid=scene-title]')?.textContent === 'Scène 2',
    );
    await text().click();
    await page().keyboard.type('Deuxième scène fictive.');

    await page().getByRole('button', { name: 'Scène 1', exact: true }).click();
    await page().waitForFunction(
      () => document.querySelector('[data-testid=scene-title]')?.textContent === 'Scène 1',
    );
    await page().getByRole('button', { name: 'Scène 2', exact: true }).click();
    await page().waitForFunction(
      () => document.querySelector('[data-testid=scene-title]')?.textContent === 'Scène 2',
    );
    expect(await text().textContent()).toBe('Deuxième scène fictive.');
    expect((await storedScene(1)).length).toBe(1);

    await page().getByRole('button', { name: 'Renommer la scène Scène 2' }).click();
    await page().locator('[role=dialog] input').fill('Le retour');
    await page().keyboard.press('Enter');
    await page().waitForSelector('[role=dialog]', { state: 'detached' });
    expect(await page().textContent('[data-testid=scene-title]')).toBe('Le retour');
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('fermer sans Ctrl+S : le texte tapé est enregistré à la fermeture', async () => {
    await text().click();
    await page().keyboard.press('End');
    await page().keyboard.type(' Fin.');
    expect(await state()).toBe('Modifications en attente');

    await launched.close({ keepData: true });
    launched = await launchApp({ userData });
    await openNovel('Le Phare fictif');
    await page().getByRole('button', { name: 'Le retour', exact: true }).click();
    await page().waitForFunction(
      () => document.querySelector('[data-testid=scene-title]')?.textContent === 'Le retour',
    );
    expect(await text().textContent()).toBe('Deuxième scène fictive. Fin.');

    const blocked = launched.journal().filter((entry) => entry['kind'] === 'request-blocked');
    expect(blocked).toEqual([]);
  });
});
