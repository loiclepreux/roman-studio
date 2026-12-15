import { describe, expect, it } from 'vitest';

import {
  CommandBus,
  EgressGate,
  MemoryIdempotencyStore,
  MemoryJournal,
  ModuleRegistry,
} from '@roman-studio/core';
import {
  migrateDatabase,
  migrations,
  openDatabase,
  SqlitePrivacyStore,
} from '@roman-studio/database';

import { privacyModule } from '../src/main/privacyModule.ts';

let sequence = 0;

function setup() {
  const database = openDatabase(':memory:');
  migrateDatabase(database, migrations);
  const store = new SqlitePrivacyStore(database);
  const registry = new ModuleRegistry();
  registry.register(privacyModule({ store, gate: new EgressGate(store) }));
  const bus = new CommandBus(registry, {
    idempotency: new MemoryIdempotencyStore(),
    journal: new MemoryJournal(),
  });

  return {
    close: () => database.close(),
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

describe('Module « privacy » (L04.04a)', () => {
  it('profil neuf : local strict ; toute sortie refusée', async () => {
    const { invoke, close } = setup();

    expect(await invoke('privacy:get', {})).toEqual({
      ok: true,
      data: { profile: 'local-strict', permissions: [] },
    });
    expect(await invoke('privacy:check', { provider: 'ia-fictive', category: 'ia' })).toEqual({
      ok: true,
      data: { allowed: false, reason: 'local-strict' },
    });
    close();
  });

  it('changer de profil ou accorder une autorisation exige confirm: true', async () => {
    const { invoke, close } = setup();

    for (const [command, payload] of [
      ['privacy:setProfile', { profile: 'standard' }],
      ['privacy:setProfile', { profile: 'standard', confirm: false }],
      ['privacy:grant', { provider: 'ia-fictive', category: 'ia' }],
    ] as const) {
      expect(await invoke(command, payload)).toMatchObject({
        ok: false,
        error: { code: 'INVALID' },
      });
    }

    expect(await invoke('privacy:get', {})).toMatchObject({
      data: { profile: 'local-strict', permissions: [] },
    });
    close();
  });

  it('autorisation accordée puis retirée : la vérification suivante est refusée (CA-071.04)', async () => {
    const { invoke, close } = setup();
    const check = () => invoke('privacy:check', { provider: 'ia-fictive', category: 'ia' });

    await invoke('privacy:setProfile', { profile: 'standard', confirm: true });
    expect(await check()).toMatchObject({ data: { allowed: false, reason: 'no-permission' } });

    await invoke('privacy:grant', { provider: 'ia-fictive', category: 'ia', confirm: true });
    expect(await check()).toEqual({ ok: true, data: { allowed: true } });

    expect(
      await invoke('privacy:revoke', { provider: 'ia-fictive', category: 'ia' }),
    ).toMatchObject({ ok: true, data: { revoked: true } });
    expect(await check()).toMatchObject({ data: { allowed: false, reason: 'no-permission' } });
    close();
  });
});
