import { describe, expect, it } from 'vitest';

import {
  CommandBus,
  MemoryIdempotencyStore,
  MemoryJournal,
  ModuleRegistry,
} from '@roman-studio/core';
import {
  migrateDatabase,
  migrations,
  openDatabase,
  SqliteSettingsStore,
} from '@roman-studio/database';

import { sessionModule } from '../src/main/sessionModule.ts';

const NOVEL = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001';
let sequence = 0;

function setup(novels: Map<string, { title: string; projectId: string }>) {
  const database = openDatabase(':memory:');
  migrateDatabase(database, migrations);
  const settings = new SqliteSettingsStore(database);
  const registry = new ModuleRegistry();
  registry.register(
    sessionModule({ settings, novelTitle: (id) => Promise.resolve(novels.get(id)) }),
  );
  const bus = new CommandBus(registry, {
    idempotency: new MemoryIdempotencyStore(),
    journal: new MemoryJournal(),
  });

  return {
    database,
    invoke: (command: string, payload: unknown) => {
      sequence += 1;
      const suffix = sequence.toString(16).padStart(12, '0');
      return bus.dispatch(command, {
        requestId: `11111111-1111-4111-8111-${suffix}`,
        commandId: `22222222-2222-4222-8222-${suffix}`,
        payload,
      });
    },
  };
}

describe('Module « session » (L05.04 ; REQ-FUN-019.04, 005.01)', () => {
  it('profil vierge : rien à reprendre, assistant à afficher', async () => {
    const { invoke, database } = setup(new Map());

    expect(await invoke('session:get', {})).toEqual({
      ok: true,
      data: { resume: null, onboardingDone: false },
    });
    database.close();
  });

  it('session retenue (atelier et roman, sans texte) puis proposée avec le titre', async () => {
    const novels = new Map([[NOVEL, { title: 'Le Phare fictif', projectId: 'p' }]]);
    const { invoke, database } = setup(novels);

    await invoke('session:save', { page: 'reglages', manuscriptId: NOVEL });
    expect(await invoke('session:get', {})).toMatchObject({
      data: { resume: { page: 'reglages', manuscriptId: NOVEL, title: 'Le Phare fictif' } },
    });
    expect(database.prepare("SELECT value_json FROM settings WHERE key = 'session'").get()).toEqual(
      {
        value_json: `{"page":"reglages","manuscriptId":"${NOVEL}"}`,
      },
    );

    // Roman disparu : rien n'est proposé.
    novels.delete(NOVEL);
    expect(await invoke('session:get', {})).toMatchObject({ data: { resume: null } });
    database.close();
  });

  it('atelier inconnu refusé ; valeur enregistrée illisible : rien à reprendre', async () => {
    const { invoke, database } = setup(new Map());

    expect(await invoke('session:save', { page: 'correction', manuscriptId: null })).toMatchObject({
      ok: false,
      error: { code: 'INVALID' },
    });
    database.exec(
      "INSERT INTO settings (key, value_json, updated_at) VALUES ('session', '{\"page\":42}', '2026-12-16T10:00:00.000Z')",
    );
    expect(await invoke('session:get', {})).toMatchObject({ data: { resume: null } });
    database.close();
  });

  it('assistant terminé une fois pour toutes, puis revu à la demande', async () => {
    const { invoke, database } = setup(new Map());

    await invoke('session:completeOnboarding', {});
    expect(await invoke('session:get', {})).toMatchObject({ data: { onboardingDone: true } });
    await invoke('session:resetOnboarding', {});
    expect(await invoke('session:get', {})).toMatchObject({ data: { onboardingDone: false } });
    database.close();
  });
});
