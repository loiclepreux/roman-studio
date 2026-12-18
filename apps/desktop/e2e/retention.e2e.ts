import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { openDatabase } from '../../../packages/database/src/connection.ts';
import { migrateDatabase } from '../../../packages/database/src/migrations.ts';
import { migrations } from '../../../packages/database/src/schema/index.ts';
import { agedNovel } from '../../../packages/database/tests/fixtures/agedNovel.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Rétention de l'historique dans l'application (L08.02 ; REQ-FUN-069.04) :
 * un historique fictif « vieilli » est trié au démarrage, une seule fois
 * par jour ; l'instantané ancien reste.
 */

let launched: LaunchedApp;
let userData = '';

beforeAll(async () => {
  launched = await launchApp({
    prepareWorkspace: async (workspace) => {
      mkdirSync(workspace, { recursive: true });
      const database = openDatabase(join(workspace, 'roman-studio.db'));

      try {
        migrateDatabase(database, migrations);
        await agedNovel(database);
      } finally {
        database.close();
      }
    },
  });
  userData = launched.userData;
});

afterAll(async () => {
  await launched.close();
});

const page = () => launched.page;
const panel = () => page().locator('[data-testid=history-panel]');
const retention = () => launched.journal().filter((entry) => entry['type'] === 'retention');

describe('Rétention de l’historique au démarrage (L08.02 ; CA-069.04)', () => {
  it('au démarrage : versions anciennes triées, journal sans texte', async () => {
    await expect.poll(() => retention().length).toBe(1);
    expect(retention()[0]).toMatchObject({ outcome: 'pruned', manuscripts: 1, revisions: 3 });
    expect(JSON.stringify(retention())).not.toContain('Texte de la version');
  });

  it('Historique : versions gardées, trous dans la numérotation, règle expliquée, instantané ancien présent', async () => {
    await page().getByRole('button', { name: 'Ouvrir Roman fictif' }).click();
    await page().waitForSelector('[aria-label="Plan du roman"]');
    await page().getByRole('button', { name: 'Historique', exact: true }).click();
    await panel().waitFor();
    await expect.poll(() => panel().locator('[data-testid=version]').count()).toBe(9);

    expect(await panel().textContent()).toContain(
      'Au-delà de 90 jours, une version par jour est gardée ; les instantanés le sont toujours.',
    );
    expect(
      await panel()
        .getByRole('button', { name: /^Consulter la version / })
        .evaluateAll((buttons) => buttons.map((button) => button.getAttribute('aria-label'))),
    ).toEqual([
      'Consulter la version 12',
      'Consulter la version 11',
      'Consulter la version 10',
      'Consulter la version 9',
      'Consulter la version 8',
      'Consulter la version 7',
      'Consulter la version 5',
      'Consulter la version 2',
      'Consulter la version 1',
    ]);
    expect(await panel().locator('[data-testid=snapshot-list]').textContent()).toContain(
      'Instantané ancien — version 8',
    );
  });

  it('relance le même jour : tri sauté', async () => {
    await launched.close({ keepData: true });
    launched = await launchApp({ userData });
    await expect.poll(() => retention().length).toBe(2);
    expect(retention()[1]).toEqual(expect.objectContaining({ outcome: 'skipped' }));
  });
});
