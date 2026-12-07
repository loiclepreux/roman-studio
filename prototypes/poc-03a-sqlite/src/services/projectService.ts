import type { DatabaseSync } from 'node:sqlite';

import { z } from 'zod';

import { StatementCache } from '../database/statements.ts';
import { transaction } from '../database/transaction.ts';
import type { RELATION_TYPES } from '../database/migrations/s1-structure.ts';
import { WORLD_ENTITY_TABLES, type WorldEntityKind } from '../database/migrations/s1-structure.ts';
import { DomainError, toDomainError } from '../domain/errors.ts';
import { isId, newId, nowIso } from '../domain/ids.ts';
import type { ManuscriptInput } from '../domain/manuscriptTree.ts';
import { RevisionService, type RevisionResult } from './revisionService.ts';

export interface Project {
  id: string;
  title: string;
  isDemo: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Manuscript {
  id: string;
  projectId: string;
  title: string;
  headRevisionId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WorldEntity {
  id: string;
  projectId: string;
  kind: WorldEntityKind;
  name: string;
  description: string;
}

export type RelationType = (typeof RELATION_TYPES)[number];

const titleSchema = z
  .string()
  .transform((value) => value.trim())
  .pipe(z.string().min(1, 'Titre vide.').max(200, 'Titre trop long.'));

function parseTitle(value: unknown): string {
  const result = titleSchema.safeParse(value);

  if (!result.success) {
    throw new DomainError('INVALID', result.error.issues[0]?.message ?? 'Titre invalide.');
  }

  return result.data;
}

function requireId(value: unknown, label: string): string {
  if (!isId(value)) {
    throw new DomainError('INVALID', `${label} invalide.`);
  }

  return value;
}

/**
 * Projets, manuscrits et registre des entités narratives.
 */
export class ProjectService {
  private readonly database: DatabaseSync;

  private readonly sql: StatementCache;

  readonly revisions: RevisionService;

  constructor(database: DatabaseSync) {
    this.database = database;
    this.sql = new StatementCache(database);
    this.revisions = new RevisionService(database);
  }

  // ---------------------------------------------------------------------------
  // Projets

  createProject(title: string, options: { isDemo?: boolean } = {}): Project {
    const now = nowIso();
    const project: Project = {
      id: newId(),
      title: parseTitle(title),
      isDemo: options.isDemo ?? false,
      deletedAt: null,
      createdAt: now,
      updatedAt: now,
    };

    this.sql
      .get(
        `INSERT INTO projects (id, title, is_demo, deleted_at, created_at, updated_at)
         VALUES (?, ?, ?, NULL, ?, ?)`,
      )
      .run(project.id, project.title, project.isDemo ? 1 : 0, now, now);

    return project;
  }

  getProject(projectId: string): Project | null {
    const row = this.sql.get('SELECT * FROM projects WHERE id = ?').get(projectId);

    if (!row) {
      return null;
    }

    return {
      id: String(row['id']),
      title: String(row['title']),
      isDemo: Number(row['is_demo']) === 1,
      deletedAt: row['deleted_at'] === null ? null : String(row['deleted_at']),
      createdAt: String(row['created_at']),
      updatedAt: String(row['updated_at']),
    };
  }

  listProjects(options: { includeTrash?: boolean } = {}): Project[] {
    const rows = this.sql
      .get(
        `SELECT id FROM projects
         WHERE ? = 1 OR deleted_at IS NULL
         ORDER BY created_at, id`,
      )
      .all(options.includeTrash ? 1 : 0);

    return rows.flatMap((row) => this.getProject(String(row['id'])) ?? []);
  }

  /** Corbeille : aucune donnée n'est effacée. */
  trashProject(projectId: string): void {
    this.setTrash(projectId, nowIso());
  }

  restoreProject(projectId: string): void {
    this.setTrash(projectId, null);
  }

  private setTrash(projectId: string, deletedAt: string | null): void {
    const result = this.sql
      .get('UPDATE projects SET deleted_at = ?, updated_at = ? WHERE id = ?')
      .run(deletedAt, nowIso(), requireId(projectId, 'Projet'));

    if (Number(result.changes) === 0) {
      throw new DomainError('NOT_FOUND', 'Projet introuvable.');
    }
  }

  // ---------------------------------------------------------------------------
  // Manuscrits

  createManuscript(
    projectId: string,
    title: string,
    initial: ManuscriptInput = { chapters: [] },
  ): { manuscript: Manuscript; revision: RevisionResult } {
    const cleanTitle = parseTitle(title);

    try {
      return transaction(this.database, () => {
        const project = this.getProject(requireId(projectId, 'Projet'));

        if (!project) {
          throw new DomainError('NOT_FOUND', 'Projet introuvable.');
        }

        if (project.deletedAt !== null) {
          throw new DomainError('FORBIDDEN', 'Le projet est dans la corbeille.');
        }

        const now = nowIso();
        const id = newId();

        this.sql
          .get('INSERT INTO entities (id, project_id, kind, created_at) VALUES (?, ?, ?, ?)')
          .run(id, projectId, 'manuscript', now);

        this.sql
          .get(
            `INSERT INTO manuscripts (id, project_id, title, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?)`,
          )
          .run(id, projectId, cleanTitle, now, now);

        const revision = this.revisions.writeInitial(id, initial);

        const manuscript = this.getManuscript(id);

        if (!manuscript) {
          throw new DomainError('IO_ERROR', 'Manuscrit non relu après création.');
        }

        return { manuscript, revision };
      });
    } catch (error) {
      throw toDomainError(error, 'Création du manuscrit refusée.');
    }
  }

  getManuscript(manuscriptId: string): Manuscript | null {
    const row = this.sql.get('SELECT * FROM manuscripts WHERE id = ?').get(manuscriptId);

    if (!row) {
      return null;
    }

    return {
      id: String(row['id']),
      projectId: String(row['project_id']),
      title: String(row['title']),
      headRevisionId: row['head_revision_id'] === null ? null : String(row['head_revision_id']),
      createdAt: String(row['created_at']),
      updatedAt: String(row['updated_at']),
    };
  }

  listManuscripts(projectId: string): Manuscript[] {
    return this.sql
      .get('SELECT id FROM manuscripts WHERE project_id = ? ORDER BY created_at, id')
      .all(projectId)
      .flatMap((row) => this.getManuscript(String(row['id'])) ?? []);
  }

  renameManuscript(manuscriptId: string, title: string): void {
    const result = this.sql
      .get('UPDATE manuscripts SET title = ?, updated_at = ? WHERE id = ?')
      .run(parseTitle(title), nowIso(), manuscriptId);

    if (Number(result.changes) === 0) {
      throw new DomainError('NOT_FOUND', 'Manuscrit introuvable.');
    }
  }

  // ---------------------------------------------------------------------------
  // Entités narratives

  createEntity(
    projectId: string,
    kind: WorldEntityKind,
    name: string,
    description = '',
  ): WorldEntity {
    const table = WORLD_ENTITY_TABLES[kind];
    const cleanName = parseTitle(name);

    try {
      return transaction(this.database, () => {
        const now = nowIso();
        const id = newId();

        this.sql
          .get('INSERT INTO entities (id, project_id, kind, created_at) VALUES (?, ?, ?, ?)')
          .run(id, requireId(projectId, 'Projet'), kind, now);

        this.sql
          .get(
            `INSERT INTO ${table} (id, project_id, name, description, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?)`,
          )
          .run(id, projectId, cleanName, description, now, now);

        return { id, projectId, kind, name: cleanName, description };
      });
    } catch (error) {
      throw toDomainError(error, 'Création de l’entité refusée.');
    }
  }

  relate(projectId: string, sourceId: string, targetId: string, type: RelationType): string {
    const id = newId();

    try {
      this.sql
        .get(
          `INSERT INTO entity_relations (
            id, project_id, source_id, target_id, relation_type, created_at
          ) VALUES (?, ?, ?, ?, ?, ?)`,
        )
        .run(id, projectId, sourceId, targetId, type, nowIso());
    } catch (error) {
      throw toDomainError(error, 'Relation refusée.');
    }

    return id;
  }
}
