import type { Migration } from '../migrations.ts';
import { isoDateCheck, titleCheck, uuidCheck } from './sqlChecks.ts';

/**
 * Migration 2 « structure » (L04.01a, modèle D07 éprouvé par POC-03A).
 *
 * - Projets isolés, avec corbeille non destructive (`deleted_at`).
 * - Registre des entités (identifiant, projet, type). Les tables
 *   spécialisées s'y rattachent par la clé composite (id, project_id,
 *   kind) : une ligne sans entrée de registre, ou d'un autre type, est
 *   refusée par SQLite.
 * - Isolation transitive : chaque enfant référence son parent par le
 *   couple (parent, projet) ou (parent, manuscrit).
 *
 * Les tables d'identité ne portent que l'appartenance, immuable. L'ordre,
 * les titres et les contenus appartiennent aux révisions (migration 4).
 *
 * Les types d'entités du monde (personnages, lieux, événements, objets)
 * sont admis par le registre, mais leurs tables arriveront avec la
 * version V0.4 (organisation narrative).
 */

export const ENTITY_KINDS = [
  'manuscript',
  'chapter',
  'scene',
  'block',
  'character',
  'place',
  'event',
  'object',
] as const;

export type EntityKind = (typeof ENTITY_KINDS)[number];

const kinds = ENTITY_KINDS.map((kind) => `'${kind}'`).join(', ');

function manuscriptChild(table: string, kind: EntityKind): string {
  return `
    CREATE TABLE ${table} (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      project_id TEXT NOT NULL,
      manuscript_id TEXT NOT NULL,
      entity_kind TEXT NOT NULL DEFAULT '${kind}' CHECK (entity_kind = '${kind}'),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),

      FOREIGN KEY (id, project_id, entity_kind)
        REFERENCES entities (id, project_id, kind),

      FOREIGN KEY (manuscript_id, project_id)
        REFERENCES manuscripts (id, project_id),

      UNIQUE (id, manuscript_id)
    ) STRICT;
  `;
}

export const structureMigration: Migration = {
  version: 2,
  name: 'structure-manuscrits',
  sql: `
    CREATE TABLE projects (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      title TEXT NOT NULL CHECK (${titleCheck('title')}),
      deleted_at TEXT CHECK (deleted_at IS NULL OR ${isoDateCheck('deleted_at')}),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),
      updated_at TEXT NOT NULL CHECK (${isoDateCheck('updated_at')})
    ) STRICT;

    CREATE TABLE entities (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      project_id TEXT NOT NULL REFERENCES projects (id),
      kind TEXT NOT NULL CHECK (kind IN (${kinds})),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),

      UNIQUE (id, project_id),
      UNIQUE (id, project_id, kind)
    ) STRICT;

    CREATE TABLE manuscripts (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      project_id TEXT NOT NULL REFERENCES projects (id),
      entity_kind TEXT NOT NULL DEFAULT 'manuscript' CHECK (entity_kind = 'manuscript'),
      title TEXT NOT NULL CHECK (${titleCheck('title')}),
      target_word_count INTEGER CHECK (target_word_count IS NULL OR target_word_count >= 0),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),
      updated_at TEXT NOT NULL CHECK (${isoDateCheck('updated_at')}),

      FOREIGN KEY (id, project_id, entity_kind)
        REFERENCES entities (id, project_id, kind),

      UNIQUE (id, project_id)
    ) STRICT;

    ${manuscriptChild('chapters', 'chapter')}
    ${manuscriptChild('scenes', 'scene')}
    ${manuscriptChild('blocks', 'block')}
  `,
};
