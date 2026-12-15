import type { Migration } from '../migrations.ts';
import { isoDateCheck } from './sqlChecks.ts';

/**
 * Migration 8 « liens de ressources » (L04.03b ; REQ-FUN-015.03, 015.04).
 *
 * - Un lien rattache une ressource à un manuscrit. Chaque lien est
 *   indépendant : en retirer un ne touche pas les autres.
 * - Une ressource reste « utilisée » tant qu'un lien existe ou qu'une
 *   version de bloc, même ancienne, la cite (révision restaurable). La
 *   base refuse alors de l'effacer (RS_ASSET_IN_USE), même par erreur.
 */
export const assetLinksMigration: Migration = {
  version: 8,
  name: 'liens-ressources',
  sql: `
    CREATE TABLE asset_links (
      manuscript_id TEXT NOT NULL,
      project_id TEXT NOT NULL,
      asset_sha256 TEXT NOT NULL REFERENCES assets (sha256),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),

      PRIMARY KEY (manuscript_id, asset_sha256),
      FOREIGN KEY (manuscript_id, project_id) REFERENCES manuscripts (id, project_id)
    ) STRICT;

    CREATE INDEX asset_links_by_asset ON asset_links (asset_sha256);

    CREATE TRIGGER asset_links_no_update
    BEFORE UPDATE ON asset_links
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: asset_links');
    END;

    CREATE TRIGGER assets_in_use
    BEFORE DELETE ON assets
    WHEN EXISTS (SELECT 1 FROM asset_links WHERE asset_sha256 = OLD.sha256)
      OR EXISTS (
        SELECT 1 FROM block_versions
        WHERE instr(content_json, '"asset":"' || OLD.sha256 || '"') > 0
      )
    BEGIN
      SELECT RAISE(ABORT, 'RS_ASSET_IN_USE');
    END;
  `,
};
