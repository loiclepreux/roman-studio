import type { Migration } from '../migrations.ts';
import { isoDateCheck } from './sqlChecks.ts';

/**
 * Migration 9 « réglages » (L04.04a ; REQ-FUN-071.01, 071.04).
 *
 * - settings : réglages clé → valeur JSON (dont le profil de
 *   confidentialité). Sans ligne, le profil est « local-strict ».
 * - provider_permissions : autorisations de sortie par fournisseur et
 *   par catégorie. Retirer une autorisation supprime sa ligne.
 *
 * Les listes sont écrites en toutes lettres : le texte d'une migration
 * appliquée ne doit jamais changer (son empreinte est contrôlée).
 */
export const settingsMigration: Migration = {
  version: 9,
  name: 'reglages',
  sql: `
    CREATE TABLE settings (
      key TEXT PRIMARY KEY NOT NULL CHECK (key GLOB '[a-z]*' AND length(key) BETWEEN 1 AND 100),
      value_json TEXT NOT NULL CHECK (
        length(value_json) <= 65536 AND json_valid(value_json)
      ),
      updated_at TEXT NOT NULL CHECK (${isoDateCheck('updated_at')})
    ) STRICT;

    CREATE TABLE provider_permissions (
      provider TEXT NOT NULL CHECK (
        length(provider) BETWEEN 1 AND 64
        AND provider NOT GLOB '*[^a-z0-9-]*'
        AND provider NOT GLOB '-*'
      ),
      category TEXT NOT NULL CHECK (
        category IN ('ia', 'cloud', 'mise-a-jour', 'sauvegarde-distante')
      ),
      granted_at TEXT NOT NULL CHECK (${isoDateCheck('granted_at')}),

      PRIMARY KEY (provider, category)
    ) STRICT;
  `,
};
