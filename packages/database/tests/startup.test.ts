import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdirSync,
  openSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  writeSync,
  closeSync,
} from 'node:fs';
import { basename, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { openDatabase } from '../src/connection.ts';
import { currentSchemaVersion, migrateDatabase, type Migration } from '../src/migrations.ts';
import { migrations } from '../src/schema/index.ts';
import {
  listMigrationBackups,
  openWorkspaceDatabase,
  WorkspaceStartupError,
} from '../src/startup.ts';
import { withTempDirectory } from './helpers.ts';

/**
 * Sauvegarde avant migration, migration interrompue et contrôle au
 * démarrage (L04.02b ; RM-077, A18). Bases fictives uniquement.
 */

const CHILD = fileURLToPath(new URL('./fixtures/migrationChild.ts', import.meta.url));
const PROJECT = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001';
const NOW = '2026-12-15T10:00:00.000Z';
const VERSIONS = migrations.map((migration) => migration.version);
const LAST = migrations.length;

const sha = (path: string) => createHash('sha256').update(readFileSync(path)).digest('hex');

/** Base fictive à une version donnée, avec un projet si la table existe. */
function createDatabase(path: string, version: number): void {
  const database = openDatabase(path);

  try {
    migrateDatabase(database, migrations.slice(0, version));

    if (version >= 2) {
      database
        .prepare('INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)')
        .run(PROJECT, 'Projet fictif', NOW, NOW);
    }
  } finally {
    database.close();
  }
}

/** Version et projets d'une base, lus sans rien modifier. */
function inspect(path: string): { version: number; projects: number } {
  const database = new DatabaseSync(path, { readOnly: true });

  try {
    const version = currentSchemaVersion(database);
    const hasProjects = database
      .prepare("SELECT 1 FROM sqlite_schema WHERE type = 'table' AND name = 'projects'")
      .get();
    const projects = hasProjects
      ? Number(database.prepare('SELECT count(*) AS n FROM projects').get()?.['n'])
      : 0;
    return { version, projects };
  } finally {
    database.close();
  }
}

function failure(work: () => unknown): WorkspaceStartupError {
  try {
    work();
  } catch (error) {
    if (error instanceof WorkspaceStartupError) {
      return error;
    }

    throw error;
  }

  throw new Error('ouverture acceptée à tort');
}

function open(path: string, backupDirectory: string, registry: readonly Migration[] = migrations) {
  const result = openWorkspaceDatabase(path, registry, { backupDirectory });
  result.database.close();
  return result;
}

function runChild(path: string, backupDirectory: string, step: string) {
  return new Promise<{ code: number | null; signal: NodeJS.Signals | null; stderr: string }>(
    (resolve, reject) => {
      const child = spawn(
        process.execPath,
        ['--experimental-strip-types', '--no-warnings', CHILD, path, backupDirectory, step],
        { stdio: ['ignore', 'ignore', 'pipe'] },
      );
      let stderr = '';
      child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
      child.on('error', reject);
      child.on('exit', (code, signal) => resolve({ code, signal, stderr }));
    },
  );
}

/** Mort brutale : signal SIGKILL (Linux) ou code 1 sans message (Windows). */
function expectKilled(result: {
  code: number | null;
  signal: NodeJS.Signals | null;
  stderr: string;
}) {
  expect(result.stderr).toBe('');
  expect(result.signal === 'SIGKILL' || result.code === 1).toBe(true);
}

describe('Sauvegarde avant migration (L04.02b, RM-077)', () => {
  it('nouvelle base : aucune copie, schéma à jour', async () => {
    await withTempDirectory(async (directory) => {
      const backups = join(directory, 'sauvegardes-migration');
      const result = open(join(directory, 'roman-studio.db'), backups);

      expect(result.schemaVersion).toBe(migrations.length);
      expect(result.backup).toBeUndefined();
      expect(existsSync(backups)).toBe(false);
    });
  });

  it('base existante à migrer : copie vérifiée de l’ancienne version, puis migration', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'roman-studio.db');
      const backups = join(directory, 'sauvegardes-migration');
      createDatabase(path, 5);

      const result = open(path, backups);

      expect(result.applied).toEqual(VERSIONS.filter((version) => version > 5));
      expect(result.schemaVersion).toBe(LAST);
      expect(result.backup).toBeDefined();
      expect(basename(result.backup ?? '')).toMatch(
        new RegExp(`_v5-vers-v${String(LAST)}\\.db$`, 'u'),
      );
      expect(inspect(result.backup ?? '')).toEqual({ version: 5, projects: 1 });
      expect(inspect(path)).toEqual({ version: LAST, projects: 1 });

      // Déjà à jour : pas de nouvelle copie.
      expect(open(path, backups).backup).toBeUndefined();
      expect(listMigrationBackups(backups)).toHaveLength(1);
    });
  });

  it('seules les 3 dernières copies sont gardées ; les restes « .partial » sont retirés', async () => {
    await withTempDirectory(async (directory) => {
      const backups = join(directory, 'sauvegardes-migration');
      mkdirSync(backups);
      writeFileSync(join(backups, '2026-12-15T09-00-00-000Z_v4-vers-v6.db.partial'), 'reste');
      const made: string[] = [];

      for (let index = 0; index < 5; index += 1) {
        const path = join(directory, `base-${String(index)}.db`);
        createDatabase(path, 4);
        const result = openWorkspaceDatabase(path, migrations, {
          backupDirectory: backups,
          now: () => new Date(Date.UTC(2026, 11, 15, 10, index)),
        });
        result.database.close();
        made.push(result.backup ?? '');
      }

      expect(listMigrationBackups(backups)).toEqual(made.slice(2));
      expect(readdirSync(backups).filter((name) => name.endsWith('.partial'))).toEqual([]);
    });
  });

  it('copie impossible : la migration n’a pas lieu, la base reste intacte', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'roman-studio.db');
      // Un fichier à la place du dossier : aucune copie ne peut être écrite.
      const backups = join(directory, 'sauvegardes-migration');
      writeFileSync(backups, '');
      createDatabase(path, 5);

      expect(failure(() => open(path, backups)).reason).toBe('BACKUP_FAILED');
      expect(inspect(path)).toEqual({ version: 5, projects: 1 });
    });
  });

  it('migration en échec : ancienne version conservée, copie indiquée', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'roman-studio.db');
      const backups = join(directory, 'sauvegardes-migration');
      createDatabase(path, LAST);
      const faulty: Migration = {
        version: LAST + 1,
        name: 'fautive',
        sql: 'CREATE TABLE projects (x);',
      };

      const error = failure(() => open(path, backups, [...migrations, faulty]));

      expect(error.reason).toBe('MIGRATION_FAILED');
      expect(error.latestBackup).toMatch(
        new RegExp(`_v${String(LAST)}-vers-v${String(LAST + 1)}\\.db$`, 'u'),
      );
      expect(inspect(path)).toEqual({ version: LAST, projects: 1 });
    });
  });

  it('base plus récente que l’application : refusée sans modification', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'roman-studio.db');
      const backups = join(directory, 'sauvegardes-migration');
      createDatabase(path, 6);
      const before = sha(path);

      expect(failure(() => open(path, backups, migrations.slice(0, 5))).reason).toBe('TOO_RECENT');
      expect(sha(path)).toBe(before);
      expect(existsSync(backups)).toBe(false);
    });
  });
});

describe('Contrôle d’intégrité au démarrage (L04.02b)', () => {
  it('fichier qui n’est pas une base : refusé, jamais modifié, dernière copie indiquée', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'roman-studio.db');
      const backups = join(directory, 'sauvegardes-migration');
      createDatabase(path, 5);
      const { backup } = open(path, backups);
      writeFileSync(path, 'contenu fictif qui n’est pas une base SQLite '.repeat(200));
      const before = sha(path);

      const error = failure(() => open(path, backups));

      expect(error.reason).toBe('CORRUPTED');
      expect(error.latestBackup).toBe(backup);
      expect(sha(path)).toBe(before);
    });
  });

  it('pages abîmées : refusé, jamais modifié', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'roman-studio.db');
      const backups = join(directory, 'sauvegardes-migration');
      const database = openDatabase(path);
      migrateDatabase(database, migrations);
      const insert = database.prepare(
        'INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)',
      );

      for (let index = 0; index < 400; index += 1) {
        insert.run(
          `aaaaaaaa-aaaa-4aaa-8aaa-${index.toString(16).padStart(12, '0')}`,
          `Projet fictif ${String(index)} ${'x'.repeat(150)}`,
          NOW,
          NOW,
        );
      }

      database.exec('PRAGMA wal_checkpoint(TRUNCATE)');
      database.close();

      // Écrase l'en-tête de plusieurs pages de données avec des octets fictifs.
      const descriptor = openSync(path, 'r+');

      for (let page = 3; page <= 8; page += 1) {
        writeSync(descriptor, Buffer.alloc(64, 0xa5), 0, 64, 4096 * (page - 1));
      }

      closeSync(descriptor);
      const before = sha(path);

      expect(failure(() => open(path, backups)).reason).toBe('CORRUPTED');
      expect(sha(path)).toBe(before);
    });
  });
});

describe('Migration interrompue (L04.02b)', () => {
  it('tuée pendant chaque migration : jamais à moitié, reprise au démarrage suivant', async () => {
    await withTempDirectory(async (directory) => {
      for (const step of migrations.map((migration) => migration.version)) {
        const path = join(directory, `base-${String(step)}.db`);
        const backups = join(directory, `copies-${String(step)}`);
        // Étape 1 : nouvelle base ; sinon base existante en version 1.
        const from = step === 1 ? 0 : 1;

        if (from === 1) {
          createDatabase(path, 1);
        }

        expectKilled(await runChild(path, backups, String(step)));

        // Ancienne version entière : la migration interrompue n'a rien laissé.
        expect(inspect(path).version).toBe(from);

        const result = open(path, backups);
        expect(result.schemaVersion).toBe(migrations.length);
        expect(result.applied).toEqual(
          migrations.map((migration) => migration.version).filter((version) => version > from),
        );
      }
    });
  }, 60_000);

  it('tuée pendant la copie : copie inachevée ignorée et refaite, puis migration', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'roman-studio.db');
      const backups = join(directory, 'sauvegardes-migration');
      createDatabase(path, 5);

      expectKilled(await runChild(path, backups, 'backup'));

      expect(readdirSync(backups).some((name) => name.endsWith('.partial'))).toBe(true);
      expect(listMigrationBackups(backups)).toEqual([]);
      expect(inspect(path)).toEqual({ version: 5, projects: 1 });

      const result = open(path, backups);
      expect(result.schemaVersion).toBe(LAST);
      expect(listMigrationBackups(backups)).toEqual([result.backup]);
      expect(readdirSync(backups).filter((name) => name.endsWith('.partial'))).toEqual([]);
    });
  }, 30_000);
});
