/**
 * Espace de travail Roman Studio (données fictives).
 *
 *     <espace>/
 *     ├── database/roman-studio.sqlite   (+ -wal, -shm)
 *     ├── assets/{images,covers,maps,documents}/<id>.<ext>
 *     └── metadata/{project.json,settings.json}
 *
 * Le schéma reprend POC-03A (S1 à S4, réceptionné) et ajoute S5 :
 * ressources binaires et snapshots nommés.
 *
 * Règle de cohérence base / ressources (BKP-024, CRIT-111) :
 * - une ressource est écrite sur disque AVANT d'être référencée en base ;
 * - un fichier de ressource n'est jamais modifié (nouvelle ressource sinon) ;
 * - une ressource n'est supprimée du disque qu'après son déréférencement,
 *   et jamais pendant une capture de sauvegarde (verrou de capture).
 * Toute photographie cohérente de la base ne référence donc que des
 * fichiers présents et inchangés.
 */
import { createHash, randomUUID } from 'node:crypto';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { openDatabase } from '../../../poc-03a-sqlite/src/database/connection.ts';
import { migrateDatabase } from '../../../poc-03a-sqlite/src/database/migrate.ts';
import { migrations } from '../../../poc-03a-sqlite/src/database/migrations/index.ts';
import type { Migration } from '../../../poc-03a-sqlite/src/database/migrations/index.ts';
import { BackupError } from '../errors.ts';
import type { FileSystem } from '../fileSystem.ts';

export const ASSET_KINDS = ['images', 'covers', 'maps', 'documents'] as const;
export type AssetKind = (typeof ASSET_KINDS)[number];

const kinds = ASSET_KINDS.map((kind) => `'${kind}'`).join(', ');

/** S5 — Ressources et snapshots (propre à POC-05). */
export const s5AssetsSnapshots: Migration = {
  version: 5,
  name: 's5-assets-snapshots',
  sql: `
    CREATE TABLE assets (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL REFERENCES projects (id),
      kind TEXT NOT NULL CHECK (kind IN (${kinds})),
      path TEXT NOT NULL UNIQUE CHECK (path GLOB 'assets/*' AND path NOT GLOB '*..*'),
      size INTEGER NOT NULL CHECK (size >= 0),
      sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
      created_at TEXT NOT NULL
    ) STRICT;

    CREATE TABLE snapshots (
      id TEXT PRIMARY KEY NOT NULL,
      manuscript_id TEXT NOT NULL,
      revision_id TEXT NOT NULL,
      label TEXT NOT NULL CHECK (length(trim(label)) BETWEEN 1 AND 200),
      created_at TEXT NOT NULL,
      FOREIGN KEY (revision_id, manuscript_id) REFERENCES revisions (id, manuscript_id)
    ) STRICT;

    CREATE TRIGGER snapshots_no_update BEFORE UPDATE ON snapshots
    BEGIN SELECT RAISE(ABORT, 'RS_IMMUTABLE: snapshots'); END;

    CREATE INDEX assets_project ON assets (project_id);
  `,
};

export const WORKSPACE_MIGRATIONS: readonly Migration[] = [...migrations, s5AssetsSnapshots];

export const DATABASE_PATH = join('database', 'roman-studio.sqlite');
export const CAPTURE_LOCK = '.capture.lock';

export function databaseFile(workspace: string): string {
  return join(workspace, DATABASE_PATH);
}

export function openWorkspaceDatabase(workspace: string): DatabaseSync {
  const database = openDatabase(databaseFile(workspace));
  migrateDatabase(database, WORKSPACE_MIGRATIONS);
  return database;
}

export interface ProjectMetadata {
  format: 'roman-studio-workspace';
  version: 1;
  name: string;
  createdAt: string;
}

export async function createWorkspace(
  fs: FileSystem,
  directory: string,
  name = 'Espace fictif',
): Promise<DatabaseSync> {
  await fs.mkdir(join(directory, 'database'));
  await fs.mkdir(join(directory, 'metadata'));

  for (const kind of ASSET_KINDS) {
    await fs.mkdir(join(directory, 'assets', kind));
  }

  const metadata: ProjectMetadata = {
    format: 'roman-studio-workspace',
    version: 1,
    name,
    createdAt: new Date().toISOString(),
  };

  await fs.writeFileAtomic(
    join(directory, 'metadata', 'project.json'),
    JSON.stringify(metadata, null, 2),
  );
  await fs.writeFileAtomic(
    join(directory, 'metadata', 'settings.json'),
    JSON.stringify({ theme: 'royal-midnight', autosaveDelayMs: 1000 }, null, 2),
  );

  return openWorkspaceDatabase(directory);
}

/** Ajoute une ressource : fichier écrit et synchronisé, puis référencé. */
export async function addAsset(
  fs: FileSystem,
  directory: string,
  database: DatabaseSync,
  projectId: string,
  kind: AssetKind,
  data: Buffer,
  extension: string,
  id: string = randomUUID(),
): Promise<string> {
  const path = `assets/${kind}/${id}.${extension}`;
  await fs.writeFileAtomic(join(directory, path), data);

  database
    .prepare(
      'INSERT INTO assets (id, project_id, kind, path, size, sha256, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    )
    .run(
      id,
      projectId,
      kind,
      path,
      data.length,
      createHash('sha256').update(data).digest('hex'),
      new Date().toISOString(),
    );

  return id;
}

/** Supprime une ressource : déréférencement, puis fichier — jamais pendant une capture. */
export async function deleteAsset(
  fs: FileSystem,
  directory: string,
  database: DatabaseSync,
  id: string,
): Promise<void> {
  if (await fs.exists(join(directory, CAPTURE_LOCK))) {
    throw new BackupError('LOCKED', 'Sauvegarde en cours : suppression différée.');
  }

  const row = database.prepare('SELECT path FROM assets WHERE id = ?').get(id);

  if (!row) {
    return;
  }

  database.prepare('DELETE FROM assets WHERE id = ?').run(id);
  await fs.rm(join(directory, String(row['path'])));
}

export function createSnapshot(
  database: DatabaseSync,
  manuscriptId: string,
  revisionId: string,
  label: string,
): string {
  const id = randomUUID();
  database
    .prepare(
      'INSERT INTO snapshots (id, manuscript_id, revision_id, label, created_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(id, manuscriptId, revisionId, label, new Date().toISOString());
  return id;
}
