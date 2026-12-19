import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { AxeBuilder } from '@axe-core/playwright';
import { afterEach, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Assistant de premier lancement : où ranger les romans et sauvegardes
 * (L09.04 ; REQ-FUN-076.03). Profils et dossiers fictifs, temporaires ; la
 * fenêtre de choix de dossier est remplacée par un choix fictif ; le
 * redémarrage est fait par l'essai lui-même.
 */

const NO_RELAUNCH = { ROMAN_STUDIO_TEST_NO_RELAUNCH: '1' };
let launched: LaunchedApp | undefined;

/** Dossiers fictifs voisins du profil d'essai, retirés après chaque essai. */
const extra: string[] = [];

afterEach(async () => {
  await launched?.close();
  launched = undefined;
  for (const folder of extra.splice(0)) {
    rmSync(folder, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
  }
});

const page = () => {
  if (launched === undefined) throw new Error('Application non lancée.');
  return launched.page;
};

const assistant = () => page().locator('[data-testid=onboarding]');
const title = () => page().locator('#onboarding-titre').textContent();

async function accessibilityViolations() {
  const results = await new AxeBuilder({ page: page() as never })
    .setLegacyMode(true)
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations.map((violation) => `${violation.id} : ${violation.help}`);
}

/** Prochain dossier « choisi » dans la fenêtre de Windows. */
async function chooseFolder(folder: string) {
  await launched?.app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, folder);
}

async function goToStep(name: string) {
  for (let step = 0; step < 5 && (await title()) !== name; step += 1) {
    await assistant().getByRole('button', { name: 'Suivant' }).click();
  }
  expect(await title()).toBe(name);
}

describe('Où ranger vos romans (L09.04 ; CA-076.03)', () => {
  it('dossier proposé, autre dossier choisi, redémarrage dessus ; l’ancien espace vide retiré', async () => {
    launched = await launchApp({ env: NO_RELAUNCH });
    const { userData } = launched;
    const defaultWorkspace = launched.workspace;
    // Hors des réglages de l'application (refusés) : un dossier voisin du profil d'essai.
    const chosen = join(`${userData}-disque`, 'Mes romans');
    extra.push(`${userData}-disque`);

    await assistant().waitFor();
    await goToStep('Où ranger vos romans');
    const location = assistant().locator('[data-testid=onboarding-location]');
    expect(await location.textContent()).toContain(
      'Dossier actuel : « Roman Studio » (dans Documents, recommandé).',
    );
    expect(await accessibilityViolations()).toEqual([]);

    await chooseFolder(chosen);
    await location.getByRole('button', { name: 'Choisir un autre dossier…' }).click();
    await location.getByText('Dossier choisi : « Mes romans »').waitFor();
    expect(await location.textContent()).not.toContain(userData);

    const exited = new Promise((resolve) => launched?.app.process().once('exit', resolve));
    await location.getByRole('button', { name: 'Utiliser ce dossier et redémarrer' }).click();
    await exited;
    expect(JSON.parse(readFileSync(join(userData, 'emplacement.json'), 'utf8'))).toMatchObject({
      workspace: chosen,
      cleanup: defaultWorkspace,
      moved: true,
    });

    // Relance : l'option des essais (--rs-workspace) est passée, le choix l'emporte.
    launched = await launchApp({ userData, env: NO_RELAUNCH });
    await assistant().waitFor();
    expect(await title()).toBe('Sauvegardes');
    expect(await assistant().textContent()).toContain(
      'Vos romans sont désormais rangés dans le dossier « Mes romans ».',
    );
    expect(existsSync(join(chosen, 'roman-studio.db'))).toBe(true);
    expect(existsSync(defaultWorkspace)).toBe(false);
    expect(JSON.parse(readFileSync(join(userData, 'emplacement.json'), 'utf8'))).toEqual({
      version: 1,
      workspace: chosen,
    });

    // Un roman créé ensuite va dans le dossier choisi ; le choix est alors figé.
    await assistant().getByRole('button', { name: 'Passer' }).click();
    await page().click('button:has-text("Nouveau roman")');
    await page().fill('[role=dialog] input:not([type=radio])', 'Le Phare fictif');
    await page().keyboard.press('Enter');
    await page().waitForSelector('[data-testid=save-state][data-state=saved]');
    const refused = await page().evaluate(() =>
      window.romanStudio.invoke('location:choose', {
        requestId: crypto.randomUUID(),
        payload: {},
      }),
    );
    expect(refused).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });

    // Relance suivante : même dossier, le roman est là, rien ne redemande.
    await launched.close({ keepData: true });
    launched = await launchApp({ userData });
    await page().waitForSelector('[data-testid=novel-card]');
    expect(await page().locator('[data-testid=novel-card] h2').allTextContents()).toEqual([
      'Le Phare fictif',
    ]);
    expect(await assistant().count()).toBe(0);
  });

  it('dossiers refusés : non vide, dans les réglages ; aucun changement', async () => {
    launched = await launchApp({ env: NO_RELAUNCH });
    const { userData } = launched;
    const full = join(`${userData}-disque`, 'Rempli');
    extra.push(`${userData}-disque`);
    mkdirSync(full, { recursive: true });
    writeFileSync(join(full, 'liste-de-courses.txt'), 'fictif');

    await assistant().waitFor();
    await goToStep('Où ranger vos romans');
    const location = assistant().locator('[data-testid=onboarding-location]');

    await chooseFolder(full);
    await location.getByRole('button', { name: 'Choisir un autre dossier…' }).click();
    await location.getByText(/contient déjà des fichiers/u).waitFor();

    await chooseFolder(join(userData, 'Nouveau'));
    await location.getByRole('button', { name: 'Choisir un autre dossier…' }).click();
    await location.getByText(/hors du programme Roman Studio et de ses réglages/u).waitFor();

    expect(await location.getByRole('button', { name: /Utiliser ce dossier/u }).count()).toBe(0);
    expect(existsSync(join(userData, 'emplacement.json'))).toBe(false);
    expect(readdirSync(full)).toEqual(['liste-de-courses.txt']);
  });

  it('sauvegardes : second dossier facultatif, nom seulement ; accessible à 200 %', async () => {
    launched = await launchApp({ env: NO_RELAUNCH });
    const usb = `${launched.userData}-USB`;
    extra.push(usb);
    mkdirSync(usb, { recursive: true });

    await assistant().waitFor();
    await goToStep('Sauvegardes');
    const backups = assistant().locator('[data-testid=onboarding-backups]');
    await backups.getByText('Aucun second dossier.').waitFor();

    await chooseFolder(usb);
    await backups.getByRole('button', { name: 'Choisir un second dossier…' }).click();
    await backups.getByText('Second dossier de sauvegarde retenu.').waitFor();
    expect(await backups.textContent()).toContain(`« ${usb.split(/[\\/]/u).pop() ?? ''} »`);
    expect(await backups.textContent()).not.toContain(launched.userData);

    await launched.app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.webContents.setZoomFactor(2);
    });
    await backups
      .getByRole('button', { name: 'Changer de second dossier…' })
      .scrollIntoViewIfNeeded();
    expect(
      await backups.getByRole('button', { name: 'Changer de second dossier…' }).isVisible(),
    ).toBe(true);
    expect(await accessibilityViolations()).toEqual([]);
  });
});
