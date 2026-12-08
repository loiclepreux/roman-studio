/**
 * CORPUS-008 — Sauvegarde d'une base active (6 scénarios × 10), CRIT-105 à
 * CRIT-112 : copie cohérente, WAL validé inclus, transaction en cours
 * exclue, lectures et écritures concurrentes, cohérence base / ressources.
 */
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { describe, expect, test } from 'vitest';

import { openDatabase } from '../../poc-03a-sqlite/src/database/connection.ts';
import { ProjectService } from '../../poc-03a-sqlite/src/services/projectService.ts';
import { isBackupError } from '../src/errors.ts';
import { restoreBackup } from '../src/restoreService.ts';
import { addAsset, deleteAsset } from '../src/workspace/workspace.ts';
import { backupOf, fingerprint, seed, TEST_LIMITS, withSandbox, type Sandbox } from './helpers.ts';

const REPETITIONS = 10;
const results: Record<string, number> = {};

async function restoreTo(sandbox: Sandbox, archive: string, name: string): Promise<string> {
  const target = join(sandbox.root, name);
  await restoreBackup({
    fs: sandbox.fs,
    archive,
    workspace: target,
    runtime: sandbox.runtime,
    allowedRoots: [sandbox.root],
    limits: TEST_LIMITS,
  });
  return target;
}

function projectTitles(workspace: string): string[] {
  const database = new DatabaseSync(join(workspace, 'database', 'roman-studio.sqlite'), {
    readOnly: true,
  });
  const titles = database
    .prepare('SELECT title FROM projects ORDER BY title')
    .all()
    .map((row) => String(row['title']));
  database.close();
  return titles;
}

function connect(sandbox: Sandbox): DatabaseSync {
  return openDatabase(join(sandbox.workspace, 'database', 'roman-studio.sqlite'));
}

describe('CORPUS-008 — base active (6 × 10)', () => {
  test('CRIT-105 base ouverte sans modification', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');
      const idle = connect(sandbox);

      for (let run = 0; run < REPETITIONS; run += 1) {
        const backup = await backupOf(sandbox);
        expect(
          fingerprint(await restoreTo(sandbox, backup.archivePath, `r${String(run)}`)),
        ).toEqual(fingerprint(sandbox.workspace));
        results['ouverte'] = (results['ouverte'] ?? 0) + 1;
      }

      idle.close();
    });
  });

  test('CRIT-106 transactions validées présentes dans le WAL', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');
      const writer = connect(sandbox);
      writer.exec('PRAGMA wal_autocheckpoint = 0');
      const projects = new ProjectService(writer);

      for (let run = 0; run < REPETITIONS; run += 1) {
        const project = projects.createProject(`WAL ${String(run)}`);
        const backup = await backupOf(sandbox);
        expect(
          projectTitles(await restoreTo(sandbox, backup.archivePath, `r${String(run)}`)),
        ).toContain(project.title);
        results['wal'] = (results['wal'] ?? 0) + 1;
      }

      writer.close();
    });
  });

  test('CRIT-107 transaction non validée exclue', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');
      const writer = connect(sandbox);
      const projects = new ProjectService(writer);

      for (let run = 0; run < REPETITIONS; run += 1) {
        writer.exec('BEGIN');
        projects.createProject(`Non validé ${String(run)}`);
        const backup = await backupOf(sandbox);
        writer.exec('ROLLBACK');

        const titles = projectTitles(
          await restoreTo(sandbox, backup.archivePath, `r${String(run)}`),
        );
        expect(titles.some((title) => title.startsWith('Non validé'))).toBe(false);
        results['non-validee'] = (results['non-validee'] ?? 0) + 1;
      }

      writer.close();
    });
  });

  test('CRIT-108 lectures concurrentes pendant la sauvegarde', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'standard', 0.01, 0.3);
      const readers = Array.from({ length: 4 }, () => connect(sandbox));

      for (let run = 0; run < REPETITIONS; run += 1) {
        let reads = 0;
        const timer = setInterval(() => {
          for (const reader of readers) {
            reader.prepare('SELECT COUNT(*) FROM block_versions').get();
            reads += 1;
          }
        }, 1);

        const backup = await backupOf(sandbox);
        clearInterval(timer);

        expect(reads).toBeGreaterThan(0);
        expect(
          fingerprint(await restoreTo(sandbox, backup.archivePath, `r${String(run)}`)),
        ).toEqual(fingerprint(sandbox.workspace));
        results['lectures'] = (results['lectures'] ?? 0) + 1;
      }

      for (const reader of readers) {
        reader.close();
      }
    });
  });

  test('CRIT-109 écritures pendant la sauvegarde : état cohérent capturé', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'standard', 0.01, 0.3);
      const writer = connect(sandbox);
      const projects = new ProjectService(writer);

      for (let run = 0; run < REPETITIONS; run += 1) {
        const before = projectTitles(sandbox.workspace);
        let written = 0;
        const timer = setInterval(() => {
          projects.createProject(`Pendant ${String(run)}-${String(written)}`);
          written += 1;
        }, 1);

        const backup = await backupOf(sandbox);
        clearInterval(timer);
        const after = projectTitles(sandbox.workspace);
        const restored = projectTitles(
          await restoreTo(sandbox, backup.archivePath, `r${String(run)}`),
        );

        // CRIT-112 : la base source reste intègre.
        expect(fingerprint(sandbox.workspace).integrity).toBe('ok');
        // Un instantané : tout l'état antérieur, une partie cohérente des écritures.
        expect(before.every((title) => restored.includes(title))).toBe(true);
        expect(restored.every((title) => after.includes(title))).toBe(true);
        results['ecritures'] = (results['ecritures'] ?? 0) + 1;
      }

      writer.close();
    });
  });

  test('CRIT-110/111 modifications coordonnées base et ressources', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');
      const database = connect(sandbox);
      const projectId = String(database.prepare('SELECT id FROM projects').get()?.['id']);

      for (let run = 0; run < REPETITIONS; run += 1) {
        const victim = String(database.prepare('SELECT id FROM assets ORDER BY id').get()?.['id']);
        let finished = false;
        const backupPromise = backupOf(sandbox).finally(() => {
          finished = true;
        });

        // Ajouts de ressources (fichier puis ligne) pendant la capture, bornés.
        const additions = (async () => {
          for (let added = 0; added < 5 && !finished; added += 1) {
            await addAsset(
              sandbox.fs,
              sandbox.workspace,
              database,
              projectId,
              'images',
              Buffer.alloc(2048, run * 8 + added),
              'png',
            );
          }
        })();

        // Suppression refusée pendant la capture.
        await new Promise((resolve) => setTimeout(resolve, 5));
        const deletion = await deleteAsset(sandbox.fs, sandbox.workspace, database, victim).catch(
          (error: unknown) => error,
        );
        const [backup] = await Promise.all([backupPromise, additions]);

        if (deletion instanceof Error) {
          expect(isBackupError(deletion, 'LOCKED')).toBe(true);
        }

        // La restauration valide la cohérence base / ressources (aucune référence orpheline).
        const restored = await restoreTo(sandbox, backup.archivePath, `r${String(run)}`);
        expect(fingerprint(restored).integrity).toBe('ok');
        results['coordonnees'] = (results['coordonnees'] ?? 0) + 1;
      }

      database.close();
    });
  });

  test('CORPUS-008 — 60/60 scénarios conformes', () => {
    expect(results).toEqual({
      ouverte: 10,
      wal: 10,
      'non-validee': 10,
      lectures: 10,
      ecritures: 10,
      coordonnees: 10,
    });
  });
});
