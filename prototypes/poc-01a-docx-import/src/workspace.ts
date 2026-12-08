/**
 * Espace de travail : schéma POC-03A (S1–S4) + POC-05 (S5 : ressources,
 * snapshots) + S6 propre à POC-01A : trace immuable des importations.
 */
import type { DatabaseSync } from 'node:sqlite';

import { openDatabase } from '../../poc-03a-sqlite/src/database/connection.ts';
import { migrateDatabase } from '../../poc-03a-sqlite/src/database/migrate.ts';
import type { Migration } from '../../poc-03a-sqlite/src/database/migrations/index.ts';
import { WORKSPACE_MIGRATIONS, databaseFile } from '../../poc-05-backup/src/workspace/workspace.ts';

export const s6Imports: Migration = {
  version: 6,
  name: 's6-imports',
  sql: `
    CREATE TABLE imports (
      id TEXT PRIMARY KEY NOT NULL,
      project_id TEXT NOT NULL REFERENCES projects (id),
      manuscript_id TEXT NOT NULL UNIQUE REFERENCES manuscripts (id),
      revision_id TEXT NOT NULL,
      source_name TEXT NOT NULL CHECK (length(source_name) BETWEEN 1 AND 255),
      source_sha256 TEXT NOT NULL CHECK (length(source_sha256) = 64),
      revision_policy TEXT NOT NULL CHECK (revision_policy IN ('none', 'accept', 'reject')),
      report TEXT NOT NULL CHECK (json_valid(report)),
      annex TEXT NOT NULL CHECK (json_valid(annex)),
      created_at TEXT NOT NULL,
      FOREIGN KEY (revision_id, manuscript_id) REFERENCES revisions (id, manuscript_id)
    ) STRICT;

    CREATE TABLE import_assets (
      import_id TEXT NOT NULL REFERENCES imports (id),
      asset_id TEXT NOT NULL REFERENCES assets (id),
      PRIMARY KEY (import_id, asset_id)
    ) STRICT;

    CREATE TRIGGER imports_no_update BEFORE UPDATE ON imports
    BEGIN SELECT RAISE(ABORT, 'RS_IMMUTABLE: imports'); END;

    CREATE TRIGGER imports_no_delete BEFORE DELETE ON imports
    BEGIN SELECT RAISE(ABORT, 'RS_IMMUTABLE: imports'); END;
  `,
};

export const IMPORT_MIGRATIONS: readonly Migration[] = [...WORKSPACE_MIGRATIONS, s6Imports];

export function openImportDatabase(workspace: string): DatabaseSync {
  const database = openDatabase(databaseFile(workspace));
  migrateDatabase(database, IMPORT_MIGRATIONS);
  return database;
}
