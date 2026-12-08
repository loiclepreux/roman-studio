/**
 * CORPUS-012 (100 interruptions de sauvegarde) et CORPUS-013 (120 interruptions
 * de restauration). CRIT-067 à CRIT-092.
 *
 * Chaque interruption est un arrêt brutal d'un processus réel à un point
 * déterministe (aucun `finally`, aucun nettoyage). La reprise est ensuite
 * exécutée, puis l'état est contrôlé :
 * - aucune archive incomplète déclarée valide, aucune perte de sauvegarde
 *   protégée, aucune modification de la source ;
 * - en restauration : l'espace actif est EXACTEMENT l'ancien ou le nouvel
 *   état, jamais un mélange, conformément au point d'interruption.
 */
import { spawn } from 'node:child_process';
import { cpSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, test } from 'vitest';

import { openDatabase } from '../../poc-03a-sqlite/src/database/connection.ts';
import { ProjectService } from '../../poc-03a-sqlite/src/services/projectService.ts';
import { validateArchive } from '../src/archive/validator.ts';
import { DEFAULT_LIMITS, KEEP_SUFFIX } from '../src/config.ts';
import { BACKUP_POINTS, RESTORE_POINTS, type InterruptionPoint } from '../src/faults.ts';
import { recoverOperations } from '../src/recovery.ts';
import { backupOf, fingerprint, listFiles, seed, withSandbox, type Sandbox } from './helpers.ts';

const RUNNER = fileURLToPath(new URL('./fixtures/crashRunner.ts', import.meta.url));
const REPETITIONS = Number(process.env['POC05_REPETITIONS'] ?? 10);

function runChild(
  job: Record<string, unknown>,
): Promise<{ code: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve) => {
    const child = spawn(
      process.execPath,
      ['--experimental-strip-types', '--no-warnings', RUNNER, JSON.stringify(job)],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk: Buffer) => (stdout += chunk.toString()));
    child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
    child.on('exit', (code) => resolve({ code, stdout, stderr }));
  });
}

function jobFor(sandbox: Sandbox, extra: Record<string, unknown>): Record<string, unknown> {
  return {
    root: sandbox.root,
    workspace: sandbox.workspace,
    backups: sandbox.backups,
    runtime: sandbox.runtime,
    ...extra,
  };
}

async function archivesAreValid(sandbox: Sandbox): Promise<string[]> {
  const archives = listFiles(sandbox.backups).filter((name) => name.endsWith('.rsbackup'));

  for (const name of archives) {
    expect(listFiles(sandbox.backups)).toContain(`${name}.sha256`);
    const scratch = join(sandbox.root, 'verification');
    await sandbox.fs.mkdir(scratch);
    await validateArchive(sandbox.fs, join(sandbox.backups, name), {
      limits: DEFAULT_LIMITS,
      scratch,
    });
    rmSync(scratch, { recursive: true, force: true });
  }

  return archives;
}

describe('CORPUS-012 — interruptions de sauvegarde (10 points × 10)', () => {
  test.concurrent.each(BACKUP_POINTS.map((point) => [point]))(
    '%s : 10/10 récupérations conformes',
    async (point) => {
      await withSandbox(async (sandbox) => {
        await seed(sandbox, 'minimal', 0.05);
        const source = fingerprint(sandbox.workspace);

        // Sauvegarde protégée existante (CRIT-077).
        const protectedBackup = await backupOf(sandbox);
        writeFileSync(`${protectedBackup.archivePath}${KEEP_SUFFIX}`, '');

        let succeeded = 0;

        for (let run = 0; run < REPETITIONS; run += 1) {
          const before = listFiles(sandbox.backups).filter((name) =>
            name.endsWith('.rsbackup'),
          ).length;
          const result = await runChild(
            jobFor(sandbox, {
              mode: 'backup',
              crashAt: point,
              retention: point === 'backup:rotate',
            }),
          );

          expect(result.code, `arrêt brutal attendu au point ${point} : ${result.stderr}`).toBe(
            137,
          );

          await recoverOperations(sandbox.fs, sandbox.runtime);

          const archives = await archivesAreValid(sandbox);
          const after = archives.length;
          const published = ['backup:rotate', 'backup:cleanup'].includes(point);

          expect(listFiles(sandbox.backups).some((name) => name.endsWith('.partial'))).toBe(false);
          expect(archives).toContain(protectedBackup.archivePath.split(/[\\/]/u).at(-1));
          expect(after).toBe(published ? before + 1 : before);
          expect(fingerprint(sandbox.workspace)).toEqual(source);
          expect(listFiles(sandbox.workspace)).not.toContain('.capture.lock');
          expect(listFiles(join(sandbox.runtime, 'staging'))).toEqual([]);
          expect(listFiles(join(sandbox.runtime, 'operations'))).toEqual([]);
          succeeded += 1;
        }

        // Une nouvelle sauvegarde fonctionne après les reprises.
        await backupOf(sandbox);
        expect(succeeded).toBe(REPETITIONS);
      });
    },
    300000,
  );
});

/** Résultat attendu après reprise, selon le point d'interruption. */
const RESTORE_EXPECTATION: Record<(typeof RESTORE_POINTS)[number], 'old' | 'new'> = {
  'restore:prepare': 'old',
  'restore:manifest': 'old',
  'restore:extract-sqlite': 'old',
  'restore:extract-assets': 'old',
  'restore:verify-hashes': 'old',
  'restore:verify-logic': 'old',
  'restore:recovery-copy': 'old',
  'restore:before-switch': 'old',
  'restore:switch': 'old',
  'restore:after-commit': 'new',
  'restore:cleanup': 'new',
  'recovery:run': 'old',
};

describe('CORPUS-013 — interruptions de restauration (12 points × 10)', () => {
  test.concurrent.each(RESTORE_POINTS.map((point) => [point]))(
    '%s : 10/10 états cohérents (ancien ou nouveau, jamais hybride)',
    async (point) => {
      await withSandbox(async (sandbox) => {
        await seed(sandbox, 'minimal', 0.05);
        const archived = fingerprint(sandbox.workspace);
        const backup = await backupOf(sandbox);

        // L'espace actif évolue : il diffère de l'archive.
        const database = openDatabase(join(sandbox.workspace, 'database', 'roman-studio.sqlite'));
        new ProjectService(database).createProject('Travail après la sauvegarde');
        database.close();
        const current = fingerprint(sandbox.workspace);
        const template = join(sandbox.root, 'modele-actif');
        cpSync(sandbox.workspace, template, { recursive: true });

        const expected =
          RESTORE_EXPECTATION[point as InterruptionPoint & keyof typeof RESTORE_EXPECTATION];

        for (let run = 0; run < REPETITIONS; run += 1) {
          rmSync(sandbox.workspace, { recursive: true, force: true });
          cpSync(template, sandbox.workspace, { recursive: true });

          if (point === 'recovery:run') {
            // Interruption de la reprise elle-même, au pire moment.
            const first = await runChild(
              jobFor(sandbox, {
                mode: 'restore',
                crashAt: 'restore:before-switch',
                archive: backup.archivePath,
              }),
            );
            expect(first.code).toBe(137);
            const second = await runChild(
              jobFor(sandbox, { mode: 'recover', crashAt: 'recovery:run' }),
            );
            expect(second.code, second.stderr).toBe(137);
          } else {
            const result = await runChild(
              jobFor(sandbox, { mode: 'restore', crashAt: point, archive: backup.archivePath }),
            );
            expect(result.code, `arrêt brutal attendu au point ${point} : ${result.stderr}`).toBe(
              137,
            );
          }

          await recoverOperations(sandbox.fs, sandbox.runtime);

          const state = fingerprint(sandbox.workspace);
          expect(state).toEqual(expected === 'old' ? current : archived);
          expect(listFiles(join(sandbox.runtime, 'staging'))).toEqual([]);
          expect(listFiles(join(sandbox.runtime, 'recovery'))).toEqual([]);
          expect(listFiles(join(sandbox.runtime, 'operations'))).toEqual([]);
        }
      });
    },
    300000,
  );
});
