import type { Migration } from '../migrations.ts';
import { isoDateCheck, sha256Check } from './sqlChecks.ts';

/** Taille maximale d'une image importée (L04.03, décision du 2026-12-15). */
export const ASSET_MAX_BYTES = 25 * 1024 * 1024;

/** Types d'images acceptés en L04.03, reconnus au contenu du fichier. */
export const ASSET_MEDIA_TYPES = ['image/png', 'image/jpeg'] as const;

export type AssetMediaType = (typeof ASSET_MEDIA_TYPES)[number];

/**
 * Migration 7 « ressources » (L04.03a ; REQ-FUN-015.01, D07) : une ligne
 * par contenu distinct, identifié par son empreinte SHA-256. Le fichier
 * est enregistré avant la ligne : une ligne désigne toujours un fichier
 * complet. Une ressource ne change jamais ; son effacement, sur commande
 * confirmée seulement, viendra avec L04.03b.
 */
export const assetsMigration: Migration = {
  version: 7,
  name: 'ressources',
  sql: `
    CREATE TABLE assets (
      sha256 TEXT PRIMARY KEY NOT NULL CHECK (${sha256Check('sha256')}),
      size INTEGER NOT NULL CHECK (size BETWEEN 1 AND ${String(ASSET_MAX_BYTES)}),
      media_type TEXT NOT NULL CHECK (media_type IN (${ASSET_MEDIA_TYPES.map((type) => `'${type}'`).join(', ')})),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')})
    ) STRICT;

    CREATE TRIGGER assets_no_update
    BEFORE UPDATE ON assets
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: assets');
    END;
  `,
};
