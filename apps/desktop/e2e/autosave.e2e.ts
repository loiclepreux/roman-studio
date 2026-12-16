import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Enregistrement automatique et états d'enregistrement (L06.03 ;
 * CA-027.03, CA-027.04 et scénario de réception du chapitre 27 : couper
 * le processus après confirmation, retrouver exactement la révision
 * confirmée). Textes fictifs, disque plein simulé par une limite de taille
 * de la base (crochet d'essai, ignoré dans l'application installée).
 */

const HOOKS = { ROMAN_STUDIO_TEST_HOOKS: '1' };
const TITLE = 'Le Phare fictif';

let launched: LaunchedApp;
let userData = '';

beforeAll(async () => {
  launched = await launchApp({ env: HOOKS });
  userData = launched.userData;
});

afterAll(async () => {
  await launched.close();
});

const page = () => launched.page;
const text = () => page().locator('[role=textbox][aria-multiline=true]');
const state = () => page().getAttribute('[data-testid=text-state]', 'data-state');
const label = () => page().textContent('[data-testid=text-state]');

async function waitForState(expected: string, timeout = 10_000) {
  await page().waitForFunction(
    (wanted) =>
      document.querySelector('[data-testid=text-state]')?.getAttribute('data-state') === wanted,
    expected,
    { timeout },
  );
}

/** Texte et révision publiée du manuscrit, lus par le contrat public. */
async function stored() {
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
        revision: { sequence: number };
        state: {
          chapters: { scenes: { blocks: { node: { content?: { text?: string }[] } }[] }[] }[];
        };
      };
    };
    const blocks = read.data.state.chapters[0]?.scenes[0]?.blocks ?? [];
    return {
      sequence: read.data.revision.sequence,
      text: blocks.map((block) =>
        (block.node.content ?? []).map((inline) => inline.text ?? '').join(''),
      ),
    };
  });
}

/** Limite la base à sa taille actuelle (disque plein) ou lève la limite. */
async function diskFull(full: boolean) {
  await launched.app.evaluate((_electron, limit) => {
    const database = (
      globalThis as { rsTestDatabase?: { prepare(sql: string): { get(): unknown } } }
    ).rsTestDatabase;

    if (database === undefined) {
      throw new Error('crochet d’essai absent');
    }

    const pages = (database.prepare('PRAGMA page_count').get() as { page_count: number })
      .page_count;
    database.prepare(`PRAGMA max_page_count = ${String(limit ? pages : 1073741823)}`).get();
  }, full);
}

async function openNovel() {
  await page()
    .getByRole('button', { name: `Ouvrir ${TITLE}` })
    .click();
  await text().waitFor();
}

/** Coupe brutalement l'application, puis la relance sur le même profil. */
async function killAndRelaunch() {
  await launched.kill();
  launched = await launchApp({ env: HOOKS, userData });
  await openNovel();
}

/** Mémorise chaque état affiché, pour prouver qu'« enregistré » n'apparaît jamais à tort. */
async function recordStates() {
  await page().evaluate(() => {
    const target = document.querySelector('[data-testid=text-state]');
    const seen: string[] = [];
    (window as { rsSeenStates?: string[] }).rsSeenStates = seen;
    new MutationObserver(() => {
      seen.push(target?.getAttribute('data-state') ?? '');
    }).observe(target ?? document.body, { attributes: true, attributeFilter: ['data-state'] });
  });
}

const seenStates = () =>
  page().evaluate(() => (window as { rsSeenStates?: string[] }).rsSeenStates ?? []);

describe('Enregistrement automatique (L06.03)', () => {
  it('2 s après la dernière frappe, sans Ctrl+S : enregistré, heure affichée (CA-027.03)', async () => {
    await page().waitForSelector('.library__empty');
    await page().click('button:has-text("Nouveau roman")');
    await page().fill('[role=dialog] input:not([type=radio])', TITLE);
    await page().keyboard.press('Enter');
    await page().waitForSelector('[data-testid=novel-card]');
    await page()
      .getByRole('button', { name: `Ouvrir ${TITLE}` })
      .click();
    await page().getByRole('button', { name: 'Nouveau chapitre' }).click();
    await text().waitFor();
    const before = await stored();

    await text().click();
    await page().keyboard.type('La gardienne fictive allume le phare.');
    const typed = Date.now();
    expect(await state()).toBe('pending');
    expect(await label()).toBe('Modifications en attente');

    await waitForState('saved');
    const elapsed = Date.now() - typed;
    expect(elapsed).toBeGreaterThanOrEqual(1900);
    expect(await label()).toMatch(/^Enregistré à \d{2}:\d{2}$/u);
    expect(await page().getAttribute('[data-testid=save-state]', 'data-state')).toBe('saved');

    const after = await stored();
    expect(after.sequence).toBe(before.sequence + 1);
    expect(after.text).toEqual(['La gardienne fictive allume le phare.']);
  });

  it('processus coupé après confirmation : la révision confirmée est retrouvée à l’identique', async () => {
    const confirmed = await stored();

    await killAndRelaunch();
    expect(await text().textContent()).toBe('La gardienne fictive allume le phare.');
    expect(await stored()).toEqual(confirmed);
  });

  it('modification annulée avant le délai : aucune écriture inutile', async () => {
    const before = await stored();

    await text().click();
    await page().keyboard.press('End');
    await page().keyboard.type('x');
    await page().keyboard.press('Backspace');
    await waitForState('saved');
    await page().waitForTimeout(500);

    expect(await stored()).toEqual(before);
  });

  it('disque plein : état d’erreur, jamais « enregistré », dernier état intact, sortie retenue (CA-027.04)', async () => {
    const before = await stored();
    await recordStates();
    await diskFull(true);

    await text().click();
    await page().keyboard.press('End');
    await page().keyboard.press('Enter');
    await page().keyboard.insertText('Texte fictif très long. '.repeat(1500).trim());
    await waitForState('error', 15_000);

    expect(await label()).toBe('Texte non enregistré');
    const message = await page().textContent('[data-testid=text-error]');
    expect(message).toContain('Échec de l’enregistrement.');
    expect(message).toContain('Espace disque insuffisant');
    expect(message).toContain('Votre texte est toujours affiché.');
    expect(await page().getAttribute('[data-testid=save-state]', 'data-state')).toBe('error');
    expect(await seenStates()).not.toContain('saved');

    // Le texte reste à l'écran ; la base garde le dernier état enregistré.
    expect(await text().locator('p').count()).toBe(2);
    expect(await stored()).toEqual(before);

    // On ne quitte pas l'atelier en silence.
    await page()
      .locator('nav[aria-label="Navigation principale"] button', { hasText: 'Bibliothèque' })
      .click();
    expect(await page().textContent('main h1')).toBe('Écriture');
    expect(await seenStates()).not.toContain('saved');
  });

  it('place revenue, « Réessayer » : le texte affiché est enregistré, et retrouvé après coupure', async () => {
    const before = await stored();

    // Disque toujours plein : « Réessayer » au-dessus du texte refait une
    // vraie tentative, qui échoue encore sans rien écrire.
    await page().evaluate(() => {
      (window as { rsSeenStates?: string[] }).rsSeenStates?.splice(0);
    });
    await page()
      .locator('[data-testid=text-error]')
      .getByRole('button', { name: 'Réessayer' })
      .click();
    await page().waitForFunction(() =>
      ((window as { rsSeenStates?: string[] }).rsSeenStates ?? []).includes('saving'),
    );
    await waitForState('error', 15_000);
    expect(await stored()).toEqual(before);

    // Place revenue : « Réessayer » de la barre d'état réenvoie le texte
    // actuel (pas l'ancienne demande) et l'état du texte suit.
    await diskFull(false);
    await page().locator('.save-indicator').getByRole('button', { name: 'Réessayer' }).click();
    await waitForState('saved');
    expect(await page().getAttribute('[data-testid=save-state]', 'data-state')).toBe('saved');
    expect(await page().locator('[data-testid=text-error]').count()).toBe(0);

    const after = await stored();
    expect(after.sequence).toBe(before.sequence + 1);
    expect(after.text).toEqual([
      'La gardienne fictive allume le phare.',
      'Texte fictif très long. '.repeat(1500).trim(),
    ]);

    await killAndRelaunch();
    expect(await stored()).toEqual(after);
    expect(await text().locator('p').count()).toBe(2);
  });

  it('crochet d’essai absent sans la variable : la base n’est jamais exposée', async () => {
    const plain = await launchApp();

    try {
      const exposed = await plain.app.evaluate(
        () => (globalThis as { rsTestDatabase?: unknown }).rsTestDatabase !== undefined,
      );
      expect(exposed).toBe(false);
    } finally {
      await plain.close();
    }
  });
});
