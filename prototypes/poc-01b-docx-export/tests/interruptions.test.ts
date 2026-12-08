/**
 * INT-001 à INT-012 (10 répétitions) : arrêt brutal du processus à un
 * point déterminé, puis récupération. Aucune publication invalide, aucune
 * perte du fichier préexistant, aucun résidu, état final explicite.
 * Une répétition sur deux remplace un fichier existant.
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { CRASH_POINTS, TERMINAL_STATES } from '../src/lifecycle.ts';
import { recoverExports } from '../src/recovery.ts';
import {
  ORIGINAL,
  REPETITIONS,
  confirmOn,
  journalOf,
  locks,
  outputFiles,
  prepareOn,
  sha,
  station,
  targetBytes,
  type Station,
} from './campaign.ts';
import { withBench } from './helpers.ts';

const RUNNER = fileURLToPath(new URL('./fixtures/crashRunner.ts', import.meta.url));
const fs = new NodeFileSystem();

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

function job(item: Station, extra: Record<string, unknown>): Record<string, unknown> {
  return {
    runtime: item.runtime,
    workspace: item.bench.workspace,
    output: item.output,
    name: item.name,
    ...extra,
  };
}

/** Invariants après récupération. */
async function consistent(item: Station, existing: boolean): Promise<void> {
  const files = outputFiles(item);
  expect(files.filter((name) => /\.(partial|previous)$/u.test(name))).toEqual([]);
  expect(locks(item)).toEqual([]);
  const bytes = targetBytes(item);
  const root = join(item.runtime, 'exports');
  const journals = await Promise.all((await fs.readdir(root)).map((id) => journalOf(item, id)));
  const completed = journals.find((journal) => journal.state === 'COMPLETED');
  if (completed) {
    expect(bytes && sha(bytes)).toBe(completed.result?.sha256);
  } else if (existing) {
    expect(bytes).toEqual(ORIGINAL);
  } else {
    expect(bytes).toBeNull();
  }
  for (const journal of journals)
    expect([...TERMINAL_STATES, 'AWAITING_CONFIRMATION']).toContain(journal.state);
}

const PREPARATION = ['INT-001', 'INT-002', 'INT-003'] as const;
const CONFIRMATION = [
  'INT-004',
  'INT-005',
  'INT-006',
  'INT-007',
  'INT-008',
  'INT-009',
  'INT-010',
  'INT-011',
] as const;

describe('Interruptions', () => {
  for (const rule of PREPARATION) {
    it(`${rule} : ${CRASH_POINTS[rule]}`, async () => {
      for (let index = 0; index < REPETITIONS; index += 1) {
        await withBench(async (bench) => {
          const existing = index % 2 === 1;
          const item = station(bench, { existing });
          const sourceFile = join(bench.root, 'source.json');
          writeFileSync(sourceFile, JSON.stringify(item.document.source));
          const child = await runChild(
            job(item, { mode: 'prepare', sourceFile, crashAt: CRASH_POINTS[rule] }),
          );
          expect(child.code).toBe(137);
          const actions = await recoverExports(fs, item.runtime);
          expect(actions.map((action) => action.to)).toEqual(['FAILED']);
          await consistent(item, existing);
          // Une nouvelle exportation reste possible.
          const prepared = await prepareOn(item);
          await confirmOn(item, prepared, { overwrite: existing });
          await consistent(item, existing);
        });
      }
    });
  }

  for (const rule of CONFIRMATION) {
    it(`${rule} : ${CRASH_POINTS[rule]}`, async () => {
      for (let index = 0; index < REPETITIONS; index += 1) {
        await withBench(async (bench) => {
          const existing = index % 2 === 1;
          const item = station(bench, { existing });
          const prepared = await prepareOn(item);
          const child = await runChild(
            job(item, {
              mode: 'confirm',
              exportId: prepared.exportId,
              token: prepared.report.confirmationToken,
              overwrite: existing,
              crashAt: CRASH_POINTS[rule],
            }),
          );
          expect(child.code, child.stderr).toBe(137);
          await recoverExports(fs, item.runtime);
          await consistent(item, existing);
          const journal = await journalOf(item, prepared.exportId);
          if (rule === 'INT-011') expect(journal.state).toBe('COMPLETED');
          if (rule === 'INT-004') {
            // Arrêt avant toute transition : la confirmation reste possible.
            expect(journal.state).toBe('AWAITING_CONFIRMATION');
            await confirmOn(item, prepared, { overwrite: existing });
            await consistent(item, existing);
          }
        });
      }
    });
  }

  it('INT-012 : interruption pendant la récupération', async () => {
    for (let index = 0; index < REPETITIONS; index += 1) {
      await withBench(async (bench) => {
        const existing = index % 2 === 1;
        const item = station(bench, { existing });
        const prepared = await prepareOn(item);
        const crash = await runChild(
          job(item, {
            mode: 'confirm',
            exportId: prepared.exportId,
            token: prepared.report.confirmationToken,
            overwrite: existing,
            crashAt: 'publish-during',
          }),
        );
        expect(crash.code).toBe(137);
        const interrupted = await runChild(job(item, { mode: 'recover', crashAt: 'recovery' }));
        expect(interrupted.code).toBe(137);
        expect((await journalOf(item, prepared.exportId)).state).toBe('RECOVERY');
        await recoverExports(fs, item.runtime);
        await consistent(item, existing);
      });
    }
  });
});
