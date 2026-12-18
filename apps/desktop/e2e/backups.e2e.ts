import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import AxeBuilder from '@axe-core/playwright';
import { afterEach, describe, expect, it } from 'vitest';

import { NodeFileSystem, validateArchive } from '@roman-studio/backup';
import { migrations } from '@roman-studio/database';

import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Sauvegardes dans l'application (L08.03 ; REQ-FUN-073.01) : à la
 * fermeture si le roman a changé, une fois par jour, restes d'une
 * sauvegarde interrompue retirés, échec signalé au démarrage suivant.
 * Données fictives uniquement.
 */

const TITLE = 'La Tempête du phare fictif';
let launched: LaunchedApp | undefined;

afterEach(async () => {
  await launched?.close();
  launched = undefined;
});

const page = () => {
  if (launched === undefined) {
    throw new Error('Application non lancée.');
  }
  return launched.page;
};

const backupFolder = (app: LaunchedApp) => join(app.workspace, 'Sauvegardes');

function files(app: LaunchedApp): string[] {
  const folder = backupFolder(app);
  return existsSync(folder) ? readdirSync(folder).sort() : [];
}

const archives = (app: LaunchedApp) => files(app).filter((name) => name.endsWith('.rsbackup'));
const backupEvents = (app: LaunchedApp) =>
  app.journal().filter((entry) => entry['type'] === 'backup');

const invoke = (command: string) =>
  page().evaluate(
    (name) => window.romanStudio.invoke(name, { requestId: crypto.randomUUID(), payload: {} }),
    command,
  );

async function createNovel(title: string) {
  await page().click('button:has-text("Nouveau roman")');
  await page().waitForSelector('[role=dialog]');
  await page().fill('[role=dialog] input:not([type=radio])', title);
  await page().keyboard.press('Enter');
  await page().waitForSelector('[role=dialog]', { state: 'detached' });
}

/** Ferme la fenêtre comme l'auteur (bouton de fermeture) et attend la fin du processus. */
async function closeWindow(app: LaunchedApp): Promise<void> {
  const exited = new Promise((resolve) => app.app.process().once('exit', resolve));
  await app.app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0]?.close();
  });
  await exited;
}

/** Relit l'archive en entier (empreintes, base, fichiers) ; renvoie son manifeste. */
async function verified(app: LaunchedApp, name: string) {
  const scratch = mkdtempSync(join(tmpdir(), 'rs-poc-l08-e2e-verification-'));

  try {
    return (
      await validateArchive(new NodeFileSystem(), join(backupFolder(app), name), {
        migrations,
        scratch,
      })
    ).manifest;
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

describe('Sauvegarde à la fermeture (L08.03)', () => {
  it('roman modifié : « Sauvegarde avant fermeture… », archive publiée et vérifiée, journal sans texte', async () => {
    launched = await launchApp();
    const app = launched;
    await createNovel(TITLE);

    const exited = new Promise((resolve) => app.app.process().once('exit', resolve));
    await app.app.evaluate(({ BrowserWindow }) => {
      BrowserWindow.getAllWindows()[0]?.close();
    });
    // Le message reste affiché pendant toute la sauvegarde de fermeture.
    await page().waitForSelector(
      '[data-testid=closing-backup]:has-text("Sauvegarde avant fermeture…")',
    );
    await exited;

    const [archive] = archives(app);
    expect(files(app)).toEqual([archive, `${archive ?? ''}.sha256`]);
    const manifest = await verified(app, archive ?? '');
    expect(manifest).toMatchObject({
      trigger: 'close',
      statistics: { projects: 1, manuscripts: 1 },
      database: { schemaVersion: 14 },
    });

    const events = backupEvents(app);
    expect(events).toEqual([
      expect.objectContaining({ trigger: 'close', outcome: 'published', deleted: 0 }),
    ]);
    const journal = JSON.stringify(app.journal());
    expect(journal).not.toContain(TITLE);
    expect(journal).not.toContain(app.workspace);
    expect(journal).not.toContain('Sauvegardes');
    expect(journal).not.toContain('.rsbackup');
  });

  it('rien n’a changé : aucune sauvegarde à la fermeture', async () => {
    launched = await launchApp();
    const app = launched;
    await closeWindow(app);

    expect(archives(app)).toEqual([]);
    expect(backupEvents(app)).toEqual([]);
  });

  it('délai dépassé : rien de publié ; au démarrage suivant, message puis « Compris »', async () => {
    launched = await launchApp({ env: { ROMAN_STUDIO_TEST_BACKUP_CLOSE_TIMEOUT_MS: '1' } });
    const userData = launched.userData;
    await createNovel(TITLE);
    await closeWindow(launched);
    expect(backupEvents(launched)).toEqual([
      {
        at: expect.any(String),
        type: 'backup',
        trigger: 'close',
        outcome: 'timeout',
        code: 'CANCELLED',
      },
    ]);

    launched = await launchApp({ userData });
    const notice = page().locator('[data-testid=backup-failure]');
    await notice.waitFor();
    expect(await notice.getAttribute('role')).toBeNull();
    expect(await notice.locator('[role=alert]').textContent()).toMatch(
      /^La sauvegarde de fermeture le \d{2}\/\d{2}\/\d{4} à \d{2}:\d{2} n’a pas pu se terminer à temps\. Vos sauvegardes précédentes sont intactes ; une nouvelle sauvegarde sera faite à la prochaine fermeture\./u,
    );
    // Aucune archive abîmée ni reste après la reprise du démarrage.
    await expect.poll(() => files(launched as LaunchedApp)).toEqual([]);

    const axe = await new AxeBuilder({ page: page() })
      .setLegacyMode(true)
      .include('[data-testid=backup-failure]')
      .analyze();
    expect(axe.violations.map((violation) => violation.id)).toEqual([]);

    await notice.getByRole('button', { name: 'Compris' }).click();
    await notice.waitFor({ state: 'detached' });

    await launched.close({ keepData: true });
    launched = await launchApp({ userData });
    await page().waitForSelector('[data-testid=offline]');
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(await page().locator('[data-testid=backup-failure]').count()).toBe(0);
  });
});

describe('Sauvegarde quotidienne et commandes (L08.03)', () => {
  it('lancée peu après l’ouverture ; liste, état et sauvegarde immédiate', async () => {
    launched = await launchApp({ env: { ROMAN_STUDIO_TEST_BACKUP_DELAY_MS: '500' } });
    const app = launched;

    await expect.poll(() => archives(app).length, { timeout: 20_000 }).toBe(1);
    const [daily] = archives(app);
    expect((await verified(app, daily ?? '')).trigger).toBe('daily');
    expect(backupEvents(app)).toEqual([
      expect.objectContaining({ trigger: 'daily', outcome: 'published' }),
    ]);

    const listed = (await invoke('backups:list')) as {
      ok: true;
      data: { backups: { name: string; createdAt: string; bytes: number }[] };
    };
    expect(listed.data.backups).toEqual([
      {
        name: daily,
        createdAt: expect.any(String),
        bytes: expect.any(Number),
        local: true,
        secondary: false,
        kept: false,
      },
    ]);

    const run = (await invoke('backups:run')) as {
      ok: true;
      data: { name: string; deleted: number };
    };
    expect(run).toMatchObject({ ok: true, data: { files: 1, deleted: 1 } });
    // Même jour : seule la plus récente est gardée.
    expect(archives(app)).toEqual([run.data.name]);

    const status = (await invoke('backups:status')) as {
      ok: true;
      data: { lastAt: string | null; running: boolean; failure: unknown };
    };
    expect(status.data).toMatchObject({ running: false, failure: null });
    expect(status.data.lastAt).not.toBeNull();
    // Jamais de chemin transmis à la fenêtre.
    expect(JSON.stringify([listed, run, status])).not.toContain(app.workspace);
  });

  it('dossier des sauvegardes inutilisable : message clair, sans chemin', async () => {
    launched = await launchApp({
      prepareWorkspace: (workspace) => {
        mkdirSync(workspace, { recursive: true });
        writeFileSync(join(workspace, 'Sauvegardes'), 'fichier fictif');
      },
    });
    const result = (await invoke('backups:run')) as {
      ok: false;
      error: { code: string; message: string };
    };
    expect(result).toMatchObject({ ok: false, error: { code: 'IO_ERROR' } });
    expect(result.error.message).toContain('Vos sauvegardes précédentes sont intactes.');
    expect(result.error.message).not.toContain(launched.workspace);
  });
});

describe('Reprise au démarrage (L08.03)', () => {
  it('restes d’une sauvegarde interrompue retirés, fichiers de l’auteur gardés', async () => {
    const partial = 'roman-studio-20261217-120000-0a1b2c3d.rsbackup.partial';
    const orphan = 'roman-studio-20261216-120000-0a1b2c3e.rsbackup.sha256';
    launched = await launchApp({
      prepareWorkspace: (workspace) => {
        const folder = join(workspace, 'Sauvegardes');
        mkdirSync(folder, { recursive: true });
        writeFileSync(join(folder, partial), 'archive interrompue');
        writeFileSync(join(folder, orphan), 'empreinte orpheline');
        writeFileSync(join(folder, 'notes-auteur.txt'), 'fictif');
      },
    });
    const app = launched;

    await expect.poll(() => files(app)).toEqual(['notes-auteur.txt']);
    expect(backupEvents(app)).toEqual([
      expect.objectContaining({ trigger: 'startup', outcome: 'recovered', removed: 2 }),
    ]);
  });
});
