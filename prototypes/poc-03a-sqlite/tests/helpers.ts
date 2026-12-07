import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { expect } from 'vitest';

import { openDatabase } from '../src/database/connection.ts';
import { migrateDatabase } from '../src/database/migrate.ts';
import { newId, nowIso } from '../src/domain/ids.ts';
import type { BlockNode } from '../src/domain/rsBlock.ts';
import { ProjectService } from '../src/services/projectService.ts';

export function paragraph(text: string): BlockNode {
  return { type: 'paragraph', content: [{ type: 'text', text }] };
}

export function createDatabase(path = ':memory:'): DatabaseSync {
  const database = openDatabase(path);
  migrateDatabase(database);
  return database;
}

export function withTempDirectory<T>(operation: (directory: string) => T): T {
  const directory = mkdtempSync(join(tmpdir(), 'rs-poc03a-'));

  try {
    return operation(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

export async function withTempDirectoryAsync<T>(
  operation: (directory: string) => Promise<T>,
): Promise<T> {
  const directory = mkdtempSync(join(tmpdir(), 'rs-poc03a-'));

  try {
    return await operation(directory);
  } finally {
    rmSync(directory, { recursive: true, force: true });
  }
}

/** Corpus minimal (CORPUS-002) : 1 projet, 1 manuscrit, 1 chapitre, 1 scène, 3 blocs. */
export function seedMinimal(database: DatabaseSync, projectTitle = 'Projet fictif') {
  const projects = new ProjectService(database);
  const project = projects.createProject(projectTitle);

  const ids = {
    chapter: newId(),
    scene: newId(),
    blocks: [newId(), newId(), newId()] as const,
  };

  const { manuscript, revision } = projects.createManuscript(project.id, 'Roman fictif', {
    chapters: [
      {
        id: ids.chapter,
        title: 'Chapitre 1',
        scenes: [
          {
            id: ids.scene,
            title: 'Scène 1',
            blocks: [
              { id: ids.blocks[0], node: paragraph('Premier bloc.') },
              { id: ids.blocks[1], node: paragraph('Deuxième bloc.') },
              { id: ids.blocks[2], node: paragraph('Troisième bloc.') },
            ],
          },
        ],
      },
    ],
  });

  return { projects, revisions: projects.revisions, project, manuscript, revision, ids };
}

/**
 * Empreinte logique de toutes les données (tables utilisateur et index FTS).
 * Deux empreintes égales signifient qu'aucune donnée n'a changé.
 */
export function fingerprint(database: DatabaseSync): string {
  const hash = createHash('sha256');

  const tables = database
    .prepare(
      `SELECT name FROM sqlite_schema
       WHERE type = 'table'
         AND name NOT LIKE 'sqlite_%'
         AND name NOT LIKE 'search_index_%'
       ORDER BY name`,
    )
    .all();

  for (const table of tables) {
    const name = String(table['name']);
    const rows = database.prepare(`SELECT rowid AS _rowid, * FROM ${name} ORDER BY rowid`).all();

    hash.update(name);
    hash.update(JSON.stringify(rows));
  }

  return hash.digest('hex');
}

/** Vérifie qu'une opération est refusée et ne laisse aucune trace. */
export function expectRejected(
  database: DatabaseSync,
  operation: () => unknown,
  pattern?: RegExp,
): Error {
  const before = fingerprint(database);
  let caught: unknown;

  try {
    operation();
  } catch (error) {
    caught = error;
  }

  expect(caught, 'l’opération aurait dû être refusée').toBeInstanceOf(Error);

  const error = caught as Error;

  if (pattern) {
    const messages = [error.message, (error.cause as Error | undefined)?.message ?? ''].join(' ');
    expect(messages).toMatch(pattern);
  }

  expect(fingerprint(database)).toBe(before);
  expect(database.isTransaction).toBe(false);

  return error;
}

export function insertEntity(
  database: DatabaseSync,
  projectId: string,
  kind: string,
  id = newId(),
): string {
  database
    .prepare('INSERT INTO entities (id, project_id, kind, created_at) VALUES (?, ?, ?, ?)')
    .run(id, projectId, kind, nowIso());

  return id;
}

/**
 * Ouvre une révision brouillon (non publiée) par SQL direct, pour tester
 * les protections du manifeste indépendamment du service.
 */
export function openDraftRevision(database: DatabaseSync, manuscriptId: string): string {
  const head = database
    .prepare(
      `SELECT m.project_id, m.head_revision_id, r.sequence
       FROM manuscripts AS m JOIN revisions AS r ON r.id = m.head_revision_id
       WHERE m.id = ?`,
    )
    .get(manuscriptId);

  if (!head) {
    throw new Error('Manuscrit sans révision.');
  }

  const id = newId();

  database
    .prepare(
      `INSERT INTO revisions (id, project_id, manuscript_id, parent_id, sequence, kind, created_at)
       VALUES (?, ?, ?, ?, ?, 'edit', ?)`,
    )
    .run(
      id,
      String(head['project_id']),
      manuscriptId,
      String(head['head_revision_id']),
      Number(head['sequence']) + 1,
      nowIso(),
    );

  return id;
}

export function count(database: DatabaseSync, table: string, where = '1 = 1'): number {
  return Number(
    database.prepare(`SELECT COUNT(*) AS total FROM ${table} WHERE ${where}`).get()?.['total'],
  );
}
