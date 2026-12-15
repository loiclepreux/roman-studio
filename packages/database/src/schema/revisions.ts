import type { Migration } from '../migrations.ts';
import {
  immutableRowTriggers,
  isoDateCheck,
  optionalUuidCheck,
  sha256Check,
  uuidCheck,
} from './sqlChecks.ts';

/**
 * Migration 4 « révisions » (L04.01a, modèle D07 éprouvé par POC-03A).
 *
 * - `block_versions` : contenu canonique immuable d'un bloc et son
 *   empreinte. L'identifiant stable du bloc est distinct de l'empreinte ;
 *   une version inchangée est réutilisée (UNIQUE block_id, content_hash).
 *   La version précise du format RS-DOC est contrôlée par packages/shared.
 * - `revisions` : révision immuable d'un manuscrit, chaînée à sa parente
 *   (même manuscrit, séquence inférieure) : aucun cycle n'est représentable.
 *   Le type `restore` sert à l'annulation (REQ-FUN-006.04), qui crée une
 *   nouvelle révision au lieu d'effacer l'historique.
 * - Manifestes : chapitres et scènes par révision, blocs par manifeste de
 *   scène partagé. Une révision ne crée un manifeste que pour les scènes
 *   modifiées ; les autres sont réutilisés. Tout est figé dès que la
 *   révision est publiée.
 * - `manuscripts.head_revision_id` : révision publiée, qui ne peut
 *   qu'avancer (REQ-FUN-014.04).
 */
export const revisionsMigration: Migration = {
  version: 4,
  name: 'revisions',
  sql: `
    CREATE TABLE block_versions (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      project_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      block_id TEXT NOT NULL,
      content_json TEXT NOT NULL CHECK (
        length(content_json) <= 1048576
        AND json_valid(content_json)
        AND json_type(content_json) = 'object'
        AND json_extract(content_json, '$.schema') = 'rs-block'
        AND json_type(content_json, '$.version') = 'integer'
        AND json_extract(content_json, '$.version') >= 1
        AND json_extract(content_json, '$.id') = block_id
      ),
      content_text TEXT NOT NULL,
      content_hash TEXT NOT NULL CHECK (${sha256Check('content_hash')}),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),

      FOREIGN KEY (block_id, manuscript_id) REFERENCES blocks (id, manuscript_id),
      FOREIGN KEY (manuscript_id, project_id) REFERENCES manuscripts (id, project_id),

      UNIQUE (block_id, content_hash),
      UNIQUE (id, block_id, manuscript_id)
    ) STRICT;

    ${immutableRowTriggers('block_versions')}

    CREATE TABLE revisions (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      project_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      parent_id TEXT,
      sequence INTEGER NOT NULL CHECK (sequence >= 1),
      kind TEXT NOT NULL CHECK (kind IN ('initial', 'edit', 'restore', 'import')),
      command_id TEXT UNIQUE CHECK (${optionalUuidCheck('command_id')}),
      message TEXT NOT NULL DEFAULT '' CHECK (length(message) <= 500),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),

      CHECK (parent_id IS NULL OR parent_id <> id),
      CHECK ((parent_id IS NULL) = (sequence = 1)),
      CHECK ((kind = 'initial') = (sequence = 1)),

      FOREIGN KEY (manuscript_id, project_id) REFERENCES manuscripts (id, project_id),
      FOREIGN KEY (parent_id, manuscript_id) REFERENCES revisions (id, manuscript_id),

      UNIQUE (id, manuscript_id),
      UNIQUE (manuscript_id, sequence)
    ) STRICT;

    CREATE TRIGGER revisions_parent_order
    BEFORE INSERT ON revisions
    WHEN NEW.parent_id IS NOT NULL
      AND COALESCE(
        (SELECT sequence FROM revisions WHERE id = NEW.parent_id),
        NEW.sequence
      ) >= NEW.sequence
    BEGIN
      SELECT RAISE(ABORT, 'RS_REVISION_ORDER');
    END;

    ${immutableRowTriggers('revisions')}

    ALTER TABLE manuscripts ADD COLUMN head_revision_id TEXT REFERENCES revisions (id);

    CREATE TRIGGER manuscripts_head_revision
    BEFORE UPDATE OF head_revision_id ON manuscripts
    WHEN NEW.head_revision_id IS NOT OLD.head_revision_id
    BEGIN
      SELECT RAISE(ABORT, 'RS_HEAD_REVISION')
      WHERE NEW.head_revision_id IS NULL
        OR NOT EXISTS (
          SELECT 1 FROM revisions
          WHERE id = NEW.head_revision_id AND manuscript_id = NEW.id
        )
        OR (
          OLD.head_revision_id IS NOT NULL
          AND (SELECT sequence FROM revisions WHERE id = NEW.head_revision_id)
            <= (SELECT sequence FROM revisions WHERE id = OLD.head_revision_id)
        );
    END;

    CREATE TABLE revision_chapters (
      revision_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      position INTEGER NOT NULL CHECK (position >= 0),
      title TEXT NOT NULL CHECK (length(title) <= 200),

      PRIMARY KEY (revision_id, chapter_id),
      UNIQUE (revision_id, position),

      FOREIGN KEY (revision_id, manuscript_id) REFERENCES revisions (id, manuscript_id),
      FOREIGN KEY (chapter_id, manuscript_id) REFERENCES chapters (id, manuscript_id)
    ) STRICT;

    CREATE TABLE scene_manifests (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      project_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      scene_id TEXT NOT NULL,
      content_hash TEXT NOT NULL CHECK (${sha256Check('content_hash')}),
      block_count INTEGER NOT NULL CHECK (block_count >= 0),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),

      FOREIGN KEY (scene_id, manuscript_id) REFERENCES scenes (id, manuscript_id),
      FOREIGN KEY (manuscript_id, project_id) REFERENCES manuscripts (id, project_id),

      UNIQUE (scene_id, content_hash),
      UNIQUE (id, scene_id, manuscript_id)
    ) STRICT;

    ${immutableRowTriggers('scene_manifests')}

    CREATE TABLE scene_manifest_blocks (
      manifest_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      scene_id TEXT NOT NULL,
      position INTEGER NOT NULL CHECK (position >= 0),
      block_id TEXT NOT NULL,
      block_version_id TEXT NOT NULL,

      PRIMARY KEY (manifest_id, position),
      UNIQUE (manifest_id, block_id),
      UNIQUE (manifest_id, block_id, block_version_id),

      FOREIGN KEY (manifest_id, scene_id, manuscript_id)
        REFERENCES scene_manifests (id, scene_id, manuscript_id),
      FOREIGN KEY (block_version_id, block_id, manuscript_id)
        REFERENCES block_versions (id, block_id, manuscript_id)
    ) STRICT;

    CREATE INDEX scene_manifest_blocks_version ON scene_manifest_blocks (block_version_id);

    CREATE TABLE revision_scenes (
      revision_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      chapter_id TEXT NOT NULL,
      scene_id TEXT NOT NULL,
      scene_manifest_id TEXT NOT NULL,
      position INTEGER NOT NULL CHECK (position >= 0),
      title TEXT NOT NULL CHECK (length(title) <= 200),
      status TEXT NOT NULL CHECK (status IN ('draft', 'revision', 'final')),

      PRIMARY KEY (revision_id, scene_id),
      UNIQUE (revision_id, chapter_id, position),
      UNIQUE (revision_id, scene_id, scene_manifest_id),

      FOREIGN KEY (revision_id, chapter_id)
        REFERENCES revision_chapters (revision_id, chapter_id),
      FOREIGN KEY (revision_id, manuscript_id) REFERENCES revisions (id, manuscript_id),
      FOREIGN KEY (scene_manifest_id, scene_id, manuscript_id)
        REFERENCES scene_manifests (id, scene_id, manuscript_id)
    ) STRICT;

    CREATE INDEX revision_scenes_manifest ON revision_scenes (scene_manifest_id);

    -- Un manifeste de scène est figé dès qu'une révision le référence.
    CREATE TRIGGER scene_manifest_blocks_sealed
    BEFORE INSERT ON scene_manifest_blocks
    WHEN EXISTS (SELECT 1 FROM revision_scenes WHERE scene_manifest_id = NEW.manifest_id)
    BEGIN
      SELECT RAISE(ABORT, 'RS_MANIFEST_SEALED');
    END;

    ${immutableRowTriggers('scene_manifest_blocks')}

    ${['revision_chapters', 'revision_scenes']
      .map(
        (table) => `
          -- Seule la dernière révision, non encore publiée, peut être complétée.
          CREATE TRIGGER ${table}_sealed
          BEFORE INSERT ON ${table}
          WHEN (SELECT head_revision_id FROM manuscripts WHERE id = NEW.manuscript_id)
              IS NEW.revision_id
            OR (
              SELECT id FROM revisions
              WHERE manuscript_id = NEW.manuscript_id
              ORDER BY sequence DESC
              LIMIT 1
            ) IS NOT NEW.revision_id
          BEGIN
            SELECT RAISE(ABORT, 'RS_REVISION_SEALED');
          END;

          ${immutableRowTriggers(table)}
        `,
      )
      .join('\n')}
  `,
};
