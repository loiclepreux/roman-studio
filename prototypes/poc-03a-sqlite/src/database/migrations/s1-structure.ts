import { isoDateCheck, titleCheck, uuidCheck } from '../sqlChecks.ts';

/**
 * S1 — Structure initiale.
 *
 * - Projets isolés.
 * - Registre des entités (identifiant, projet, type).
 * - Tables spécialisées liées au registre par une clé composite
 *   (id, project_id, kind) : une ligne spécialisée sans entrée de registre
 *   ou avec un type incompatible est refusée par SQLite.
 * - Isolation transitive : chaque enfant référence son parent avec le
 *   couple (parent_id, project_id) ou (parent_id, manuscript_id).
 *
 * L'organisation des chapitres, scènes et blocs (ordre, titres, statuts,
 * contenus) n'est pas stockée ici : elle appartient aux révisions (S3).
 * Les tables d'identité ne portent que l'appartenance, qui est immuable.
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

export const WORLD_ENTITY_TABLES = {
  character: 'characters',
  place: 'places',
  event: 'events',
  object: 'objects',
} as const satisfies Partial<Record<EntityKind, string>>;

export type WorldEntityKind = keyof typeof WORLD_ENTITY_TABLES;

export const RELATION_TYPES = [
  'family',
  'friend',
  'enemy',
  'romance',
  'ally',
  'located-in',
  'participates-in',
  'owns',
  'other',
] as const;

const kinds = ENTITY_KINDS.map((kind) => `'${kind}'`).join(', ');

const relationTypes = RELATION_TYPES.map((type) => `'${type}'`).join(', ');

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

function worldEntity(table: string, kind: EntityKind): string {
  return `
    CREATE TABLE ${table} (
      id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
      project_id TEXT NOT NULL,
      entity_kind TEXT NOT NULL DEFAULT '${kind}' CHECK (entity_kind = '${kind}'),
      name TEXT NOT NULL CHECK (${titleCheck('name')}),
      description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 20000),
      created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),
      updated_at TEXT NOT NULL CHECK (${isoDateCheck('updated_at')}),

      FOREIGN KEY (id, project_id, entity_kind)
        REFERENCES entities (id, project_id, kind)
    ) STRICT;
  `;
}

export const s1Structure = `
  CREATE TABLE projects (
    id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
    title TEXT NOT NULL CHECK (${titleCheck('title')}),
    is_demo INTEGER NOT NULL DEFAULT 0 CHECK (is_demo IN (0, 1)),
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
    completion_percent INTEGER NOT NULL DEFAULT 0
      CHECK (completion_percent BETWEEN 0 AND 100),
    created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),
    updated_at TEXT NOT NULL CHECK (${isoDateCheck('updated_at')}),

    FOREIGN KEY (id, project_id, entity_kind)
      REFERENCES entities (id, project_id, kind),

    UNIQUE (id, project_id)
  ) STRICT;

  ${manuscriptChild('chapters', 'chapter')}
  ${manuscriptChild('scenes', 'scene')}
  ${manuscriptChild('blocks', 'block')}

  ${worldEntity('characters', 'character')}
  ${worldEntity('places', 'place')}
  ${worldEntity('events', 'event')}
  ${worldEntity('objects', 'object')}

  CREATE TABLE entity_relations (
    id TEXT PRIMARY KEY NOT NULL CHECK (${uuidCheck('id')}),
    project_id TEXT NOT NULL,
    source_id TEXT NOT NULL,
    target_id TEXT NOT NULL,
    relation_type TEXT NOT NULL CHECK (relation_type IN (${relationTypes})),
    created_at TEXT NOT NULL CHECK (${isoDateCheck('created_at')}),

    CHECK (source_id <> target_id),

    FOREIGN KEY (source_id, project_id) REFERENCES entities (id, project_id),
    FOREIGN KEY (target_id, project_id) REFERENCES entities (id, project_id),

    UNIQUE (source_id, target_id, relation_type)
  ) STRICT;
`;
