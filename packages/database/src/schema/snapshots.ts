import type { Migration } from '../migrations.ts';
import { isoDateCheck, uuidCheck } from './sqlChecks.ts';

/**
 * Migration 13 « instantanés » (L08.01 ; REQ-FUN-069.01).
 *
 * Un instantané est une étiquette nommée posée sur une révision, qui reste
 * immuable : le texte n'est jamais recopié. Manuel (« Créer un
 * instantané ») ou automatique (avant un remplacement, une restauration,
 * et à l'importation). Seuls le nom et sa date de changement peuvent
 * évoluer ; un instantané n'est effacé qu'avec la suppression définitive
 * confirmée de son projet (project_purges). La purge de l'historique
 * (L08.02) ne touche jamais une révision qui porte un instantané.
 */
export const snapshotsMigration: Migration = {
  version: 13,
  name: 'instantanes',
  sql: `
    CREATE TABLE snapshots (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      project_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      revision_id TEXT NOT NULL,
      name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 200 AND name = trim(name)),
      origin TEXT NOT NULL CHECK (origin IN ('manual', 'auto')),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),
      renamed_at TEXT CHECK (renamed_at IS NULL OR ${isoDateCheck('renamed_at')}),

      FOREIGN KEY (revision_id, manuscript_id) REFERENCES revisions (id, manuscript_id),
      FOREIGN KEY (manuscript_id, project_id) REFERENCES manuscripts (id, project_id)
    ) STRICT;

    CREATE INDEX snapshots_manuscript ON snapshots (manuscript_id, created_at);
    CREATE INDEX snapshots_revision ON snapshots (revision_id);

    CREATE TRIGGER snapshots_rename_only
    BEFORE UPDATE ON snapshots
    WHEN NEW.id IS NOT OLD.id
      OR NEW.project_id IS NOT OLD.project_id
      OR NEW.manuscript_id IS NOT OLD.manuscript_id
      OR NEW.revision_id IS NOT OLD.revision_id
      OR NEW.origin IS NOT OLD.origin
      OR NEW.created_at IS NOT OLD.created_at
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: snapshots');
    END;

    CREATE TRIGGER snapshots_no_delete
    BEFORE DELETE ON snapshots
    WHEN NOT EXISTS (SELECT 1 FROM project_purges WHERE project_id = OLD.project_id)
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: snapshots');
    END;
  `,
};
