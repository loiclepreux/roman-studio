import { AxeBuilder } from '@axe-core/playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Vie des ouvrages depuis la fenêtre (L06.01 ; CA-004.01, CA-025.01 à
 * CA-025.04). Titres fictifs, profil vierge relancé une fois.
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
const cards = () => page().locator('[data-testid=novel-card]');
const card = (title: string) =>
  cards().filter({ has: page().getByRole('heading', { name: title, exact: true }) });
const titles = async () => (await page().locator('.library__title').allTextContents()).sort();
const dialog = () => page().locator('[role=dialog]');

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

async function showView(label: 'En cours' | 'Archives' | 'Corbeille') {
  await page().click(`[aria-label="Vues de la bibliothèque"] button:has-text("${label}")`);
  await page().waitForSelector(
    `[aria-label="Vues de la bibliothèque"] button[aria-pressed=true]:has-text("${label}")`,
  );
  await page().waitForSelector('[data-testid=novel-card], .library__empty');
}

async function createWork(title: string, kind: 'Roman' | 'Nouvelle') {
  await page().click('button:has-text("Nouveau roman")');
  await dialog().waitFor();
  await page().fill('[role=dialog] input:not([type=radio])', title);
  await dialog().getByRole('radio', { name: kind }).check();
  await page().click('[role=dialog] button:has-text("Créer le roman")');
  await dialog().waitFor({ state: 'detached' });
  await card(title).waitFor();
}

describe('Vie des ouvrages (L06.01)', () => {
  it('roman ou nouvelle à la création, type visible et filtrable (CA-004.01)', async () => {
    await page().waitForSelector('.library__empty');
    await createWork('Le Phare fictif', 'Roman');
    await createWork('Neige d’essai', 'Nouvelle');

    expect(await card('Le Phare fictif').locator('[data-testid=novel-kind]').textContent()).toBe(
      'Roman',
    );
    expect(await card('Neige d’essai').locator('[data-testid=novel-kind]').textContent()).toBe(
      'Nouvelle',
    );
    expect(await page().textContent('[data-testid=library-count]')).toBe('2 ouvrages');

    await page().getByRole('radio', { name: 'Nouvelles' }).check();
    expect(await titles()).toEqual(['Neige d’essai']);
    expect(await page().textContent('[data-testid=library-count]')).toBe('1 nouvelle');
    await page().getByRole('radio', { name: 'Tous' }).check();
    expect(await cards().count()).toBe(2);
    expect(await accessibilityViolations()).toEqual([]);
  });

  it('modifier titre, type et synopsis : conservés après relance (CA-025.02)', async () => {
    await card('Le Phare fictif').getByRole('button', { name: 'Modifier Le Phare fictif' }).click();
    await dialog().waitFor();
    expect(await accessibilityViolations()).toEqual([]);
    await dialog().getByRole('textbox', { name: 'Titre' }).fill('Le Phare des brumes');
    await dialog().getByRole('radio', { name: 'Nouvelle' }).check();
    await dialog()
      .getByRole('textbox', { name: 'Synopsis' })
      .fill('Une gardienne fictive attend un navire.');
    await dialog().getByRole('button', { name: 'Enregistrer' }).click();
    await dialog().waitFor({ state: 'detached' });
    await card('Le Phare des brumes').waitFor();

    await launched.close({ keepData: true });
    launched = await launchApp({ userData });
    await card('Le Phare des brumes').waitFor();

    const edited = card('Le Phare des brumes');
    expect(await edited.locator('[data-testid=novel-kind]').textContent()).toBe('Nouvelle');
    expect(await edited.locator('.library__synopsis').textContent()).toBe(
      'Une gardienne fictive attend un navire.',
    );
  });

  it('dupliquer : une copie distincte, l’original intact (CA-025.01)', async () => {
    await card('Neige d’essai').getByRole('button', { name: 'Dupliquer Neige d’essai' }).click();
    await card('Neige d’essai (copie)').waitFor();
    expect(await titles()).toEqual([
      'Le Phare des brumes',
      'Neige d’essai',
      'Neige d’essai (copie)',
    ]);
  });

  it('archiver puis désarchiver : l’ouvrage change de vue sans rien perdre (CA-025.03)', async () => {
    await card('Neige d’essai (copie)')
      .getByRole('button', { name: 'Archiver Neige d’essai (copie)' })
      .click();
    await card('Neige d’essai (copie)').waitFor({ state: 'detached' });
    expect(await titles()).toEqual(['Le Phare des brumes', 'Neige d’essai']);

    await showView('Archives');
    expect(await titles()).toEqual(['Neige d’essai (copie)']);
    // Un ouvrage archivé ne s'ouvre pas depuis les archives.
    expect(await page().getByRole('button', { name: 'Ouvrir Neige d’essai (copie)' }).count()).toBe(
      0,
    );

    await card('Neige d’essai (copie)')
      .getByRole('button', { name: 'Désarchiver Neige d’essai (copie)' })
      .click();
    await page().waitForSelector('.library__empty');
    await showView('En cours');
    expect(await cards().count()).toBe(3);
  });

  it('corbeille : restaurer, puis suppression définitive seulement après le titre retapé (CA-025.04)', async () => {
    await card('Neige d’essai (copie)')
      .getByRole('button', { name: 'Mettre Neige d’essai (copie) à la corbeille' })
      .click();
    await card('Neige d’essai (copie)').waitFor({ state: 'detached' });

    await showView('Corbeille');
    expect(await titles()).toEqual(['Neige d’essai (copie)']);
    expect(await accessibilityViolations()).toEqual([]);

    // Restaurer : l'ouvrage revient dans « En cours ».
    await card('Neige d’essai (copie)')
      .getByRole('button', { name: 'Restaurer Neige d’essai (copie)' })
      .click();
    await page().waitForSelector('.library__empty');
    await showView('En cours');
    expect(await cards().count()).toBe(3);

    await card('Neige d’essai (copie)')
      .getByRole('button', { name: 'Mettre Neige d’essai (copie) à la corbeille' })
      .click();
    await card('Neige d’essai (copie)').waitFor({ state: 'detached' });
    await showView('Corbeille');

    // La fenêtre nomme l'ouvrage et les conséquences.
    await card('Neige d’essai (copie)')
      .getByRole('button', { name: 'Supprimer définitivement Neige d’essai (copie)' })
      .click();
    await dialog().waitFor();
    expect(await dialog().getByRole('heading').textContent()).toBe(
      'Supprimer définitivement « Neige d’essai (copie) » ?',
    );
    expect(await dialog().textContent()).toContain('ne peut pas être annulée');
    expect(await accessibilityViolations()).toEqual([]);

    const confirm = dialog().locator('button[type=submit]');
    const field = dialog().getByRole('textbox');
    expect(await confirm.isDisabled()).toBe(true);
    await field.fill('Neige d’essai');
    expect(await confirm.isDisabled()).toBe(true);
    await field.fill('Neige d’essai (copie)');
    expect(await confirm.isDisabled()).toBe(false);

    // Annuler : rien n'est supprimé.
    await dialog().getByRole('button', { name: 'Annuler' }).click();
    await dialog().waitFor({ state: 'detached' });
    expect(await titles()).toEqual(['Neige d’essai (copie)']);

    // Confirmer : l'ouvrage disparaît pour de bon, les autres restent.
    await card('Neige d’essai (copie)')
      .getByRole('button', { name: 'Supprimer définitivement Neige d’essai (copie)' })
      .click();
    await dialog().getByRole('textbox').fill('Neige d’essai (copie)');
    await dialog().locator('button[type=submit]').click();
    await dialog().waitFor({ state: 'detached' });
    await page().waitForSelector('.library__empty');
    expect(await page().textContent('.library__empty')).toBe('La corbeille est vide.');

    await showView('En cours');
    expect(await titles()).toEqual(['Le Phare des brumes', 'Neige d’essai']);

    const blocked = launched.journal().filter((entry) => entry['kind'] === 'request-blocked');
    expect(blocked).toEqual([]);
  });
});
