import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { openDatabase } from '../src/connection.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { SqlitePrivacyStore } from '../src/privacy.ts';
import { migrations } from '../src/schema/index.ts';
import { withTempDirectory } from './helpers.ts';

const NOW = '2026-12-15T10:00:00.000Z';

async function withPrivacy(
  work: (
    open: () => { store: SqlitePrivacyStore; close: () => void; exec: (sql: string) => void },
  ) => void,
) {
  await withTempDirectory((directory) => {
    const path = join(directory, 'roman-studio.db');
    work(() => {
      const database = openDatabase(path);
      migrateDatabase(database, migrations);
      return {
        store: new SqlitePrivacyStore(database, { now: () => NOW }),
        close: () => database.close(),
        exec: (sql) => database.exec(sql),
      };
    });
    return Promise.resolve();
  });
}

describe('Réglages de confidentialité (L04.04a ; REQ-FUN-071.01, 071.02, 071.04)', () => {
  it('base neuve : « local-strict », aucune autorisation (CA-071.02)', async () => {
    await withPrivacy((open) => {
      const { store, close } = open();
      expect(store.profile()).toBe('local-strict');
      expect(store.permissions()).toEqual([]);
      close();
    });
  });

  it('profil choisi : conservé après fermeture et réouverture', async () => {
    await withPrivacy((open) => {
      const first = open();
      first.store.setProfile('confidentiel');
      first.close();

      const second = open();
      expect(second.store.profile()).toBe('confidentiel');
      second.close();
    });
  });

  it('valeur enregistrée illisible ou inconnue : lue comme « local-strict »', async () => {
    await withPrivacy((open) => {
      const { store, close, exec } = open();

      for (const value of ['"public"', '42', '{"profil":"standard"}']) {
        exec(
          `INSERT INTO settings (key, value_json, updated_at) VALUES ('privacyprofile', '${value}', '${NOW}')
           ON CONFLICT (key) DO UPDATE SET value_json = excluded.value_json`,
        );
        expect(store.profile()).toBe('local-strict');
      }

      close();
    });
  });

  it('autorisation accordée puis retirée, par fournisseur et par catégorie', async () => {
    await withPrivacy((open) => {
      const { store, close } = open();

      expect(store.grant('ia-fictive', 'ia')).toBe(true);
      expect(store.grant('ia-fictive', 'ia')).toBe(false);
      expect(store.hasPermission('ia-fictive', 'ia')).toBe(true);
      expect(store.hasPermission('ia-fictive', 'cloud')).toBe(false);
      expect(store.permissions()).toEqual([
        { provider: 'ia-fictive', category: 'ia', grantedAt: NOW },
      ]);

      expect(store.revoke('ia-fictive', 'ia')).toBe(true);
      expect(store.hasPermission('ia-fictive', 'ia')).toBe(false);
      close();
    });
  });

  it('la base refuse un fournisseur ou une catégorie invalides', async () => {
    await withPrivacy((open) => {
      const { store, close, exec } = open();

      expect(() => store.grant('../fictif', 'ia')).toThrow(/invalide/u);
      for (const [provider, category] of [
        ['fictif', 'publicite'],
        ['Majuscule', 'ia'],
        ['-tiret', 'ia'],
      ]) {
        expect(() =>
          exec(
            `INSERT INTO provider_permissions (provider, category, granted_at) VALUES ('${provider}', '${category}', '${NOW}')`,
          ),
        ).toThrow(/constraint/u);
      }

      close();
    });
  });
});
