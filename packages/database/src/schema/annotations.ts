import type { Migration } from '../migrations.ts';
import { isoDateCheck, sha256Check, uuidCheck } from './sqlChecks.ts';

/**
 * Migration 15 « annotations » (L12.02 ; REQ-FUN-032.01 à 032.04,
 * 028.04 ; description docs/project/l12-spec.md).
 *
 * - `annotations` : notes privées (attachées à une scène) et commentaires
 *   (attachés à un passage d'un bloc par une ancre, modèle du chapitre 32
 *   éprouvé par POC-07, D59). Rangées à part du texte : le format RS-DOC
 *   ne change pas, et rien n'est exporté.
 * - `annotation_events` : historique daté des actions (création,
 *   modification, résolution, réouverture, rattachement, changement
 *   d'état de l'ancre).
 *
 * La révision de l'ancre n'a pas de clé étrangère : le tri de
 * l'historique (migration 14) peut retirer une ancienne révision, l'ancre
 * garde alors son numéro pour mémoire. Une annotation supprimée par
 * l'auteur l'est définitivement, avec son historique.
 */
export const annotationsMigration: Migration = {
  version: 15,
  name: 'annotations',
  sql: `
    CREATE TABLE annotations (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      project_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('note', 'comment')),
      body TEXT NOT NULL CHECK (length(body) <= 10000),
      author TEXT NOT NULL CHECK (length(trim(author)) BETWEEN 1 AND 100),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),
      updated_at TEXT NOT NULL CHECK (${isoDateCheck('updated_at')}),

      scene_id TEXT,
      status TEXT CHECK (status IS NULL OR status IN ('open', 'resolved')),

      block_id TEXT,
      revision_id TEXT CHECK (revision_id IS NULL OR ${uuidCheck('revision_id')}),
      anchor_from INTEGER,
      anchor_to INTEGER,
      quote TEXT CHECK (quote IS NULL OR length(quote) BETWEEN 1 AND 100000),
      prefix TEXT CHECK (prefix IS NULL OR length(prefix) <= 32),
      suffix TEXT CHECK (suffix IS NULL OR length(suffix) <= 32),
      quote_hash TEXT CHECK (quote_hash IS NULL OR ${sha256Check('quote_hash')}),
      anchor_state TEXT CHECK (
        anchor_state IS NULL OR anchor_state IN ('attached', 'stale', 'ambiguous', 'orphaned')
      ),

      CHECK (
        (kind = 'note'
          AND scene_id IS NOT NULL AND status IS NULL AND block_id IS NULL
          AND revision_id IS NULL AND anchor_from IS NULL AND anchor_to IS NULL
          AND quote IS NULL AND prefix IS NULL AND suffix IS NULL
          AND quote_hash IS NULL AND anchor_state IS NULL)
        OR
        (kind = 'comment'
          AND scene_id IS NULL AND status IS NOT NULL AND block_id IS NOT NULL
          AND revision_id IS NOT NULL AND anchor_from >= 0 AND anchor_to > anchor_from
          AND quote IS NOT NULL AND prefix IS NOT NULL AND suffix IS NOT NULL
          AND quote_hash IS NOT NULL AND anchor_state IS NOT NULL)
      ),

      FOREIGN KEY (manuscript_id, project_id)
        REFERENCES manuscripts (id, project_id),
      FOREIGN KEY (scene_id, manuscript_id)
        REFERENCES scenes (id, manuscript_id),
      FOREIGN KEY (block_id, manuscript_id)
        REFERENCES blocks (id, manuscript_id),

      UNIQUE (id, manuscript_id)
    ) STRICT;

    CREATE INDEX annotations_by_manuscript ON annotations (manuscript_id, created_at);

    CREATE TRIGGER annotations_immutable_parent
    BEFORE UPDATE OF id, project_id, manuscript_id, kind, author, created_at ON annotations
    WHEN NEW.id IS NOT OLD.id
      OR NEW.project_id IS NOT OLD.project_id
      OR NEW.manuscript_id IS NOT OLD.manuscript_id
      OR NEW.kind IS NOT OLD.kind
      OR NEW.author IS NOT OLD.author
      OR NEW.created_at IS NOT OLD.created_at
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE_PARENT: annotations');
    END;

    CREATE TABLE annotation_events (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      annotation_id TEXT NOT NULL,
      project_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      action TEXT NOT NULL CHECK (action IN (
        'created', 'edited', 'resolved', 'reopened', 'reattached',
        'quote_accepted', 'moved', 'anchor'
      )),
      detail_json TEXT NOT NULL CHECK (
        json_valid(detail_json) AND json_type(detail_json) = 'object'
      ),
      author TEXT NOT NULL CHECK (length(trim(author)) BETWEEN 1 AND 100),
      at TEXT NOT NULL CHECK (${isoDateCheck('at')}),

      FOREIGN KEY (annotation_id, manuscript_id)
        REFERENCES annotations (id, manuscript_id),
      FOREIGN KEY (manuscript_id, project_id)
        REFERENCES manuscripts (id, project_id)
    ) STRICT;

    CREATE INDEX annotation_events_by_annotation ON annotation_events (annotation_id, at);

    CREATE TRIGGER annotation_events_no_update
    BEFORE UPDATE ON annotation_events
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: annotation_events');
    END;
  `,
};
