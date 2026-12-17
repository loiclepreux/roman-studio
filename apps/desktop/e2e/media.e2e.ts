import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Tableaux, images et notes depuis la fenêtre (L06.05 ; CA-029.02 :
 * insérer tableau, image et note ; structure persistante). Image et
 * textes fictifs ; la fenêtre système de choix est remplacée.
 */

const TITLE = 'Le Phare fictif';
// Plus petite image PNG valide (1 × 1 pixel).
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

let launched: LaunchedApp;
let userData = '';
let imagePath = '';

beforeAll(async () => {
  launched = await launchApp();
  userData = launched.userData;
  imagePath = join(userData, 'phare-fictif.png');
  writeFileSync(imagePath, PNG);
});

afterAll(async () => {
  await launched.close();
});

const page = () => launched.page;
const text = () => page().locator('[role=textbox][aria-multiline=true]');
const insertion = () => page().getByRole('group', { name: 'Insertion' });
const dialog = () => page().locator('[role=dialog]');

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

async function waitSaved() {
  await page().waitForFunction(
    () =>
      document.querySelector('[data-testid=text-state]')?.getAttribute('data-state') === 'saved',
    undefined,
    { timeout: 10_000 },
  );
}

async function replaceFilePicker(chosen: string | null) {
  await launched.app.evaluate(({ dialog: system }, path) => {
    system.showOpenDialog = () =>
      Promise.resolve(
        path === null ? { canceled: true, filePaths: [] } : { canceled: false, filePaths: [path] },
      );
  }, chosen);
}

/** Blocs publiés de la première scène, lus par le contrat public. */
async function storedBlocks() {
  return page().evaluate(async () => {
    const library = (await window.romanStudio.invoke('manuscripts:library', {
      requestId: crypto.randomUUID(),
      payload: {},
    })) as { data: { novels: { manuscriptId: string }[] } };
    const read = (await window.romanStudio.invoke('manuscripts:read', {
      requestId: crypto.randomUUID(),
      payload: { manuscriptId: library.data.novels[0]?.manuscriptId },
    })) as {
      data: {
        state: { chapters: { scenes: { blocks: { version: number; node: unknown }[] }[] }[] };
      };
    };
    return read.data.state.chapters[0]?.scenes[0]?.blocks ?? [];
  });
}

let stored: unknown[] = [];

describe('Tableaux, images et notes (L06.05)', () => {
  it('tableau 2 × 2 avec en-tête : saisie au clavier, Tab de case en case', async () => {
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
    await page().keyboard.type('La gardienne attend le navire');

    await insertion().getByRole('button', { name: 'Tableau' }).click();
    await dialog().waitFor();
    expect(await accessibilityViolations()).toEqual([]);
    await dialog().getByRole('spinbutton', { name: 'Nombre de lignes' }).fill('2');
    await dialog().getByRole('spinbutton', { name: 'Nombre de colonnes' }).fill('2');
    await dialog().getByRole('button', { name: 'Insérer le tableau' }).click();
    await dialog().waitFor({ state: 'detached' });

    for (const [position, cell] of ['Lieu', 'Heure', 'Phare', 'Minuit'].entries()) {
      if (position > 0) {
        await page().keyboard.press('Tab');
      }
      await page().keyboard.type(cell);
    }

    expect(await text().locator('th').allTextContents()).toEqual(['Lieu', 'Heure']);
    expect(await text().locator('td').allTextContents()).toEqual(['Phare', 'Minuit']);
    expect(await insertion().getByRole('button', { name: 'Ajouter une ligne' }).isVisible()).toBe(
      true,
    );
  });

  it('note de bas de page (Ctrl+Alt+N) : appel numéroté, texte saisi dans la fenêtre', async () => {
    await text().locator('p').first().click();
    await page().keyboard.press('End');
    await page().keyboard.press('Control+Alt+n');
    await dialog().waitFor();
    expect(await dialog().getByRole('radio', { name: 'Note de bas de page' }).isChecked()).toBe(
      true,
    );

    // Texte obligatoire.
    await dialog().getByRole('button', { name: 'Insérer la note' }).click();
    expect(await dialog().getByRole('alert').textContent()).toBe(
      'Le texte de la note est obligatoire.',
    );

    await dialog().getByRole('textbox', { name: 'Texte de la note' }).fill('Navire fictif.');
    expect(await accessibilityViolations()).toEqual([]);
    await dialog().getByRole('button', { name: 'Insérer la note' }).click();
    await dialog().waitFor({ state: 'detached' });

    const call = text().locator('.rs-note');
    expect(await call.count()).toBe(1);
    expect(await call.textContent()).toBe('Note de bas de page : Navire fictif.');
    // Numéro donné par un compteur CSS propre aux notes de bas de page.
    expect(await call.evaluate((element) => getComputedStyle(element, '::before').content)).toBe(
      'counter(rs-footnote)',
    );
  });

  it('image : choix, texte alternatif obligatoire, légende, affichée sans chemin de fichier', async () => {
    await replaceFilePicker(null);
    await insertion().getByRole('button', { name: 'Image' }).click();
    // Choix annulé : rien ne change.
    expect(await dialog().count()).toBe(0);

    await replaceFilePicker(imagePath);
    await insertion().getByRole('button', { name: 'Image' }).click();
    await dialog().waitFor();
    await dialog().getByRole('button', { name: 'Insérer l’image' }).click();
    expect(await dialog().getByRole('alert').textContent()).toBe(
      'Le texte alternatif est obligatoire.',
    );

    await dialog()
      .getByRole('textbox', { name: 'Texte alternatif' })
      .fill('Un phare sous la pluie');
    await dialog().getByRole('textbox', { name: 'Légende (facultative)' }).fill('Le phare fictif');
    await dialog().getByRole('button', { name: 'Insérer l’image' }).click();
    await dialog().waitFor({ state: 'detached' });

    const image = text().locator('figure.rs-image img');
    await page().waitForFunction(
      () =>
        document
          .querySelector('figure.rs-image img')
          ?.getAttribute('src')
          ?.startsWith('data:image/png;base64,') === true,
    );
    expect(await image.getAttribute('alt')).toBe('Un phare sous la pluie');
    expect(await text().locator('figcaption').textContent()).toBe('Le phare fictif');
    expect(await page().content()).not.toContain(imagePath);
    expect(await accessibilityViolations()).toEqual([]);

    await waitSaved();
  });

  it('enregistré dans le format RS-DOC v2, retrouvé à l’identique après relance (CA-029.02)', async () => {
    const blocks = await storedBlocks();
    expect(blocks.map((block) => block.version)).toEqual([2, 2, 2]);
    // L'image est insérée après le paragraphe où était le curseur.
    expect(blocks.map((block) => (block.node as { type: string }).type)).toEqual([
      'paragraph',
      'image',
      'table',
    ]);
    expect(blocks[0]?.node).toEqual({
      type: 'paragraph',
      content: [
        { type: 'text', text: 'La gardienne attend le navire' },
        {
          type: 'note',
          attrs: { kind: 'footnote' },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Navire fictif.' }] }],
        },
      ],
    });
    const cell = (value: string) => ({
      type: 'tableCell',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: value }] }],
    });
    expect(blocks[2]?.node).toEqual({
      type: 'table',
      attrs: { headerRow: true },
      content: [
        { type: 'tableRow', content: [cell('Lieu'), cell('Heure')] },
        { type: 'tableRow', content: [cell('Phare'), cell('Minuit')] },
      ],
    });
    expect(blocks[1]?.node).toMatchObject({
      type: 'image',
      attrs: { alt: 'Un phare sous la pluie', caption: 'Le phare fictif' },
    });
    stored = blocks;

    await launched.close({ keepData: true });
    launched = await launchApp({ userData });
    await page()
      .getByRole('button', { name: `Ouvrir ${TITLE}` })
      .click();
    await text().waitFor();

    expect(await storedBlocks()).toEqual(stored);
    expect(await text().locator('th').allTextContents()).toEqual(['Lieu', 'Heure']);
    expect(await text().locator('.rs-note').textContent()).toBe(
      'Note de bas de page : Navire fictif.',
    );
    await page().waitForFunction(
      () =>
        document
          .querySelector('figure.rs-image img')
          ?.getAttribute('src')
          ?.startsWith('data:image/png') === true,
    );
  });

  it('modifier la note (clic) puis l’image (Entrée) ; rien ne change sans enregistrer', async () => {
    await text().locator('.rs-note').click();
    await dialog().waitFor();
    expect(await dialog().getByRole('heading').textContent()).toBe('Modifier la note');
    await dialog().getByRole('radio', { name: 'Note de fin' }).check();
    await dialog().getByRole('textbox', { name: 'Texte de la note' }).fill('Navire corrigé.');
    await dialog().getByRole('button', { name: 'Enregistrer la note' }).click();
    await dialog().waitFor({ state: 'detached' });
    expect(await text().locator('.rs-note').textContent()).toBe('Note de fin : Navire corrigé.');

    await text().locator('figure.rs-image').click();
    await insertion().getByRole('button', { name: 'Modifier l’image' }).waitFor();
    await page().keyboard.press('Enter');
    await dialog().waitFor();
    await dialog()
      .getByRole('textbox', { name: 'Texte alternatif' })
      .fill('Un phare dans la brume');
    await dialog().getByRole('button', { name: 'Annuler' }).click();
    await dialog().waitFor({ state: 'detached' });
    expect(await text().locator('figure.rs-image img').getAttribute('alt')).toBe(
      'Un phare sous la pluie',
    );

    await waitSaved();
    const blocks = await storedBlocks();
    expect((blocks[0]?.node as { content: unknown[] }).content[1]).toEqual({
      type: 'note',
      attrs: { kind: 'endnote' },
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Navire corrigé.' }] }],
    });
    expect(blocks[1]).toEqual(stored[1]);
  });
});
