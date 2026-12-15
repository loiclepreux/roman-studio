import type { Migration } from '../migrations.ts';
import { immutableRowTriggers, isoDateCheck, sha256Check } from './sqlChecks.ts';

/**
 * Migration 6 « annexes » (L04.01c ; ARB-11, D18) : annexe d'importation
 * rattachée à une révision de type « import », immuable comme elle.
 * Le contenu est validé par packages/writing ; la base contrôle la forme
 * (JSON objet, enveloppe rs-annex, taille bornée).
 */
export const annexesMigration: Migration = {
  version: 6,
  name: 'annexes',
  sql: `
    CREATE TABLE revision_annexes (
      revision_id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      content_json TEXT NOT NULL CHECK (
        length(CAST(content_json AS BLOB)) <= 16777216
        AND json_valid(content_json)
        AND json_type(content_json) = 'object'
        AND json_extract(content_json, '$.schema') = 'rs-annex'
        AND json_extract(content_json, '$.version') = 1
      ),
      content_hash TEXT NOT NULL CHECK (${sha256Check('content_hash')}),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),

      FOREIGN KEY (revision_id, manuscript_id) REFERENCES revisions (id, manuscript_id),
      FOREIGN KEY (manuscript_id, project_id) REFERENCES manuscripts (id, project_id)
    ) STRICT;

    CREATE TRIGGER revision_annexes_import_only
    BEFORE INSERT ON revision_annexes
    WHEN (SELECT kind FROM revisions WHERE id = NEW.revision_id) IS NOT 'import'
    BEGIN
      SELECT RAISE(ABORT, 'RS_ANNEX_KIND');
    END;

    ${immutableRowTriggers('revision_annexes')}
  `,
};
