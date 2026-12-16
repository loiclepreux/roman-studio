import type { Migration } from '../migrations.ts';
import { isoDateCheck } from './sqlChecks.ts';

/**
 * Tables dont les lignes ne s'effacent jamais, sauf suppression définitive
 * confirmée d'un projet. Liste écrite en toutes lettres : le texte d'une
 * migration appliquée ne doit jamais changer.
 */
const HISTORY_TABLES = [
  'block_versions',
  'revisions',
  'scene_manifests',
  'scene_manifest_blocks',
  'revision_chapters',
  'revision_scenes',
  'revision_annexes',
];

/**
 * Migration 10 « ouvrages » (L06.01 ; REQ-FUN-004.01, 025.01 à 025.04).
 *
 * - Type de l'ouvrage (roman ou nouvelle) et synopsis, sur le manuscrit.
 * - Archivage, sur le projet (la corbeille existe depuis la migration 2).
 * - Suppression définitive : l'historique reste ineffaçable, sauf pour un
 *   projet inscrit dans project_purges, le temps de la suppression
 *   confirmée par l'auteur. Hors de ce cas, la base refuse toujours.
 */
export const worksMigration: Migration = {
  version: 10,
  name: 'ouvrages',
  sql: `
    ALTER TABLE manuscripts ADD COLUMN kind TEXT NOT NULL DEFAULT 'roman'
      CHECK (kind IN ('roman', 'nouvelle'));
    ALTER TABLE manuscripts ADD COLUMN synopsis TEXT NOT NULL DEFAULT ''
      CHECK (length(synopsis) <= 5000);
    ALTER TABLE projects ADD COLUMN archived_at TEXT
      CHECK (archived_at IS NULL OR ${isoDateCheck('archived_at')});

    CREATE TABLE project_purges (
      project_id TEXT PRIMARY KEY NOT NULL REFERENCES projects (id),
      requested_at TEXT NOT NULL CHECK (${isoDateCheck('requested_at')})
    ) STRICT;

    ${HISTORY_TABLES.map(
      (table) => `
        DROP TRIGGER ${table}_no_delete;

        CREATE TRIGGER ${table}_no_delete
        BEFORE DELETE ON ${table}
        WHEN NOT EXISTS (
          SELECT 1 FROM project_purges AS purge
          JOIN manuscripts AS manuscript ON manuscript.project_id = purge.project_id
          WHERE manuscript.id = OLD.manuscript_id
        )
        BEGIN
          SELECT RAISE(ABORT, 'RS_IMMUTABLE: ${table}');
        END;
      `,
    ).join('\n')}
  `,
};
