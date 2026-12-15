import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { migrateDatabase, migrations, openDatabase } from '@roman-studio/database';

import { launchApp, type LaunchedApp } from './launch.ts';

const NOW = '2026-12-15T10:00:00.000Z';

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp({
    // Base fictive créée par une version précédente (schéma 5), avec un projet.
    prepareWorkspace(workspace) {
      const database = openDatabase(join(workspace, 'roman-studio.db'));

      try {
        migrateDatabase(database, migrations.slice(0, 5));
        database
          .prepare('INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)')
          .run('aaaaaaaa-aaaa-4aaa-8aaa-000000000001', 'Projet fictif', NOW, NOW);
      } finally {
        database.close();
      }
    },
  });
});

afterAll(async () => {
  await launched.close();
});

describe('Base existante mise à jour au démarrage (L04.02b, RM-077)', () => {
  it('copie de l’ancienne base faite avant la migration, puis schéma à jour', async () => {
    expect(await launched.page.textContent('[data-testid=schema-version]')).toBe(
      `schéma ${String(migrations.length)}`,
    );

    const copies = readdirSync(join(launched.workspace, 'sauvegardes-migration'));
    expect(copies).toHaveLength(1);
    expect(copies[0]).toMatch(new RegExp(`_v5-vers-v${String(migrations.length)}\\.db$`, 'u'));

    expect(launched.journal().filter((entry) => entry['type'] === 'startup')).toEqual([
      expect.objectContaining({
        outcome: 'ok',
        schemaVersion: migrations.length,
        migrated: migrations.length - 5,
        backup: true,
      }),
    ]);
  });
});
