import type { Migration } from '../migrations.ts';
import { isoDateCheck } from './sqlChecks.ts';

/**
 * Tables de l'historique, écrites en toutes lettres : le texte d'une
 * migration appliquée ne doit jamais changer.
 */
const PRUNED_TABLES = [
  'block_versions',
  'scene_manifests',
  'scene_manifest_blocks',
  'revision_chapters',
  'revision_scenes',
];

/** Projet en cours de suppression définitive (migration 10). */
const PURGING = `EXISTS (
  SELECT 1 FROM project_purges AS purge
  JOIN manuscripts AS manuscript ON manuscript.project_id = purge.project_id
  WHERE manuscript.id = OLD.manuscript_id
)`;

/** Tri de l'historique en cours pour ce manuscrit. */
const PRUNING = `EXISTS (
  SELECT 1 FROM history_prunes AS prune WHERE prune.manuscript_id = OLD.manuscript_id
)`;

/**
 * Migration 14 « élagage » (L08.02 ; REQ-FUN-069.04).
 *
 * Rétention de l'historique : au-delà de 90 jours, une version par jour.
 * L'historique reste ineffaçable, sauf pendant un tri inscrit dans
 * history_prunes (une ligne par manuscrit, le temps d'une transaction), ou
 * pendant une suppression définitive confirmée (project_purges).
 *
 * Même pendant un tri, la base refuse d'effacer : la version publiée, la
 * première version, une version qui porte un instantané. Les versions
 * d'importation et leurs annexes restent protégées par leurs clés
 * étrangères. Une version gardée peut seulement être raccrochée à une
 * parente plus ancienne du même manuscrit (sa parente retirée).
 */
export const prunesMigration: Migration = {
  version: 14,
  name: 'elagage',
  sql: `
    CREATE TABLE history_prunes (
      manuscript_id TEXT PRIMARY KEY NOT NULL REFERENCES manuscripts (id),
      requested_at TEXT NOT NULL CHECK (${isoDateCheck('requested_at')})
    ) STRICT;

    ${PRUNED_TABLES.map(
      (table) => `
        DROP TRIGGER ${table}_no_delete;

        CREATE TRIGGER ${table}_no_delete
        BEFORE DELETE ON ${table}
        WHEN NOT ${PURGING} AND NOT ${PRUNING}
        BEGIN
          SELECT RAISE(ABORT, 'RS_IMMUTABLE: ${table}');
        END;
      `,
    ).join('\n')}

    DROP TRIGGER revisions_no_delete;

    CREATE TRIGGER revisions_no_delete
    BEFORE DELETE ON revisions
    WHEN NOT ${PURGING}
      AND (
        NOT ${PRUNING}
        OR OLD.sequence = 1
        OR OLD.id = (SELECT head_revision_id FROM manuscripts WHERE id = OLD.manuscript_id)
        OR EXISTS (SELECT 1 FROM snapshots WHERE revision_id = OLD.id)
      )
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: revisions');
    END;

    DROP TRIGGER revisions_no_update;

    CREATE TRIGGER revisions_no_update
    BEFORE UPDATE ON revisions
    WHEN NOT ${PRUNING}
      OR NEW.id IS NOT OLD.id
      OR NEW.project_id IS NOT OLD.project_id
      OR NEW.manuscript_id IS NOT OLD.manuscript_id
      OR NEW.sequence IS NOT OLD.sequence
      OR NEW.kind IS NOT OLD.kind
      OR NEW.command_id IS NOT OLD.command_id
      OR NEW.message IS NOT OLD.message
      OR NEW.created_at IS NOT OLD.created_at
      OR NEW.parent_id IS NULL
      OR COALESCE((SELECT sequence FROM revisions WHERE id = NEW.parent_id), OLD.sequence)
        >= OLD.sequence
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: revisions');
    END;
  `,
};
