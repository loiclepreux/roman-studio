import type { DatabaseSync } from 'node:sqlite';

import {
  AppError,
  DEFAULT_PRIVACY_PROFILE,
  EGRESS_CATEGORIES,
  PRIVACY_PROFILES,
  PROVIDER_PATTERN,
  type EgressCategory,
  type PrivacyPolicySource,
  type PrivacyProfile,
} from '@roman-studio/core';

/**
 * Réglages de confidentialité en base (L04.04a ; REQ-FUN-071.01, 071.02,
 * 071.04). Sans réglage enregistré, le profil est « local-strict » ; une
 * valeur illisible est lue comme « local-strict » (le plus prudent).
 */

const PROFILE_KEY = 'privacyprofile';

export interface ProviderPermission {
  readonly provider: string;
  readonly category: EgressCategory;
  readonly grantedAt: string;
}

const isProfile = (value: unknown): value is PrivacyProfile =>
  typeof value === 'string' && (PRIVACY_PROFILES as readonly string[]).includes(value);

export class SqlitePrivacyStore implements PrivacyPolicySource {
  readonly #database: DatabaseSync;

  readonly #now: () => string;

  constructor(database: DatabaseSync, options: { now?: () => string } = {}) {
    this.#database = database;
    this.#now = options.now ?? (() => new Date().toISOString());
  }

  profile(): PrivacyProfile {
    const row = this.#database
      .prepare('SELECT value_json FROM settings WHERE key = ?')
      .get(PROFILE_KEY);

    if (row === undefined) {
      return DEFAULT_PRIVACY_PROFILE;
    }

    try {
      const value: unknown = JSON.parse(String(row['value_json']));
      return isProfile(value) ? value : DEFAULT_PRIVACY_PROFILE;
    } catch {
      return DEFAULT_PRIVACY_PROFILE;
    }
  }

  setProfile(profile: PrivacyProfile): void {
    if (!isProfile(profile)) {
      throw new AppError('INVALID', 'Profil de confidentialité inconnu.');
    }

    this.#database
      .prepare(
        `INSERT INTO settings (key, value_json, updated_at) VALUES (?, ?, ?)
         ON CONFLICT (key) DO UPDATE SET value_json = excluded.value_json,
           updated_at = excluded.updated_at`,
      )
      .run(PROFILE_KEY, JSON.stringify(profile), this.#now());
  }

  hasPermission(provider: string, category: EgressCategory): boolean {
    return (
      this.#database
        .prepare('SELECT 1 FROM provider_permissions WHERE provider = ? AND category = ?')
        .get(provider, category) !== undefined
    );
  }

  grant(provider: string, category: EgressCategory): boolean {
    if (!PROVIDER_PATTERN.test(provider) || !EGRESS_CATEGORIES.includes(category)) {
      throw new AppError('INVALID', 'Fournisseur ou catégorie invalide.');
    }

    const result = this.#database
      .prepare(
        'INSERT OR IGNORE INTO provider_permissions (provider, category, granted_at) VALUES (?, ?, ?)',
      )
      .run(provider, category, this.#now());

    return Number(result.changes) === 1;
  }

  revoke(provider: string, category: EgressCategory): boolean {
    const result = this.#database
      .prepare('DELETE FROM provider_permissions WHERE provider = ? AND category = ?')
      .run(provider, category);

    return Number(result.changes) === 1;
  }

  permissions(): ProviderPermission[] {
    return this.#database
      .prepare(
        'SELECT provider, category, granted_at FROM provider_permissions ORDER BY provider, category',
      )
      .all()
      .map((row) => ({
        provider: String(row['provider']),
        category: String(row['category']) as EgressCategory,
        grantedAt: String(row['granted_at']),
      }));
  }
}
