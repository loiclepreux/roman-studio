import type { Migration } from '../migrations.ts';
import { isoDateCheck, sha256Check } from './sqlChecks.ts';

/**
 * Migration 12 « importations » (L07.02 ; REQ-FUN-002.01, 031.02).
 *
 * Une ligne par roman créé depuis un document Word : la copie immuable de
 * l'original (dossier « sources », nommée par son empreinte), la révision
 * d'importation, le choix fait sur les modifications suivies et le
 * rapport. Une ligne ne se modifie jamais ; elle n'est effacée qu'avec la
 * suppression définitive confirmée de son projet (project_purges).
 */
export const importsMigration: Migration = {
  version: 12,
  name: 'importations',
  sql: `
    CREATE TABLE imports (
      manuscript_id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL,
      revision_id TEXT NOT NULL,
      source_sha256 TEXT NOT NULL CHECK (${sha256Check('source_sha256')}),
      source_name TEXT NOT NULL CHECK (length(source_name) BETWEEN 1 AND 255),
      source_size INTEGER NOT NULL CHECK (source_size > 0),
      tracked_changes TEXT NOT NULL CHECK (tracked_changes IN ('none', 'accepted', 'rejected')),
      report_json TEXT NOT NULL CHECK (
        length(CAST(report_json AS BLOB)) <= 4194304
        AND json_valid(report_json)
        AND json_type(report_json) = 'object'
      ),
      imported_at TEXT NOT NULL CHECK (${isoDateCheck('imported_at')}),

      FOREIGN KEY (revision_id, manuscript_id) REFERENCES revisions (id, manuscript_id),
      FOREIGN KEY (manuscript_id, project_id) REFERENCES manuscripts (id, project_id)
    ) STRICT;

    CREATE INDEX imports_source ON imports (source_sha256);

    CREATE TRIGGER imports_no_update
    BEFORE UPDATE ON imports
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: imports');
    END;

    CREATE TRIGGER imports_no_delete
    BEFORE DELETE ON imports
    WHEN NOT EXISTS (SELECT 1 FROM project_purges WHERE project_id = OLD.project_id)
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: imports');
    END;
  `,
};
