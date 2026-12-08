/**
 * CORPUS-024 — 10 points d'interruption × 10 (CRIT-177, 178, 183).
 * Le processus est réellement arrêté (process.exit(137) dans un
 * processus enfant), puis la reprise est exécutée et l'état vérifié.
 */
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, test } from 'vitest';

import { corpusImages } from '../fixtures/generators/corpus.ts';
import { buildDocx } from '../fixtures/generators/docxSpec.ts';
import { readJournal } from '../src/lifecycle.ts';
import { recoverImports } from '../src/recovery.ts';
import {
  REPETITIONS,
  confirm,
  databaseState,
  sha256,
  withSandbox,
  writeDocument,
  type Sandbox,
} from './helpers.ts';

const RUNNER = fileURLToPath(new URL('./fixtures/crashRunner.ts', import.meta.url));
const results: Record<string, number> = {};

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

function job(
  sandbox: Sandbox,
  source: string,
  extra: Record<string, unknown>,
): Record<string, unknown> {
  return {
    source,
    runtime: sandbox.runtime,
    workspace: sandbox.workspace,
    projectId: sandbox.projectId,
    ...extra,
  };
}

function imports(sandbox: Sandbox): string[] {
  const directory = join(sandbox.runtime, 'imports');
  return existsSync(directory) ? readdirSync(directory) : [];
}

function assetFiles(sandbox: Sandbox): string[] {
  return readdirSync(join(sandbox.workspace, 'assets', 'images')).sort();
}

const PREPARATION: [string, string][] = [
  ['INT-001', 'read-source'],
  ['INT-002', 'inspect-zip'],
  ['INT-003', 'inspect-xml'],
  ['INT-004', 'extract'],
  ['INT-005', 'mammoth'],
  ['INT-006', 'convert'],
  ['INT-007', 'report'],
];

describe(`CORPUS-024 — interruptions (10 × ${String(REPETITIONS)})`, () => {
  test.each(PREPARATION)(
    '%s interruption pendant la préparation (%s)',
    async (id, point) => {
      await withSandbox(async (sandbox) => {
        const source = writeDocument(sandbox, 'roman.docx', buildDocx(corpusImages(24)));
        const original = sha256(readFileSync(source));
        for (let run = 0; run < REPETITIONS; run += 1) {
          const before = databaseState(sandbox.database);
          const child = await runChild(job(sandbox, source, { mode: 'prepare', crashAt: point }));
          expect(child.code, child.stderr).toBe(137);
          const outcomes = await recoverImports(sandbox.fs, sandbox.runtime, sandbox.workspace);
          expect([...outcomes.values()]).toEqual(['cleaned']);
          expect(imports(sandbox)).toEqual([]);
          expect(databaseState(sandbox.database)).toBe(before);
          expect(sha256(readFileSync(source))).toBe(original);
          results[id] = (results[id] ?? 0) + 1;
        }
      });
    },
    300_000,
  );

  test('INT-008 interruption pendant l’attente de confirmation', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', buildDocx(corpusImages(24)));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const child = await runChild(
          job(sandbox, source, { mode: 'prepare', crashAt: 'awaiting' }),
        );
        expect(child.code, child.stderr).toBe(137);
        const [importId] = imports(sandbox);
        const outcomes = await recoverImports(sandbox.fs, sandbox.runtime, sandbox.workspace);
        expect(outcomes.get(importId ?? '')).toBe('kept');
        const result = await confirm(sandbox, importId ?? '');
        expect(result.assets).toBe(30);
        results['INT-008'] = (results['INT-008'] ?? 0) + 1;
      }
    });
  }, 300_000);

  test('INT-009 interruption avant validation transactionnelle', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', buildDocx(corpusImages(24)));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await runChild(job(sandbox, source, { mode: 'prepare' }));
        const { importId } = JSON.parse(prepared.stdout) as { importId: string };
        const before = databaseState(sandbox.database);
        const files = assetFiles(sandbox);
        const child = await runChild(
          job(sandbox, source, { mode: 'confirm', importId, crashAt: 'commit-before' }),
        );
        expect(child.code, child.stderr).toBe(137);
        const outcomes = await recoverImports(sandbox.fs, sandbox.runtime, sandbox.workspace);
        expect(outcomes.get(importId)).toBe('rolled-back');
        expect(databaseState(sandbox.database)).toBe(before); // aucune activation partielle
        expect(assetFiles(sandbox)).toEqual(files); // fichiers prévus retirés
        expect(
          (await readJournal(sandbox.fs, join(sandbox.runtime, 'imports', importId))).state,
        ).toBe('AWAITING_CONFIRMATION');
        await confirm(sandbox, importId);
        results['INT-009'] = (results['INT-009'] ?? 0) + 1;
      }
    });
  }, 300_000);

  test('INT-010 interruption après validation transactionnelle', async () => {
    await withSandbox(async (sandbox) => {
      const source = writeDocument(sandbox, 'roman.docx', buildDocx(corpusImages(24)));
      for (let run = 0; run < REPETITIONS; run += 1) {
        const prepared = await runChild(job(sandbox, source, { mode: 'prepare' }));
        const { importId } = JSON.parse(prepared.stdout) as { importId: string };
        const child = await runChild(
          job(sandbox, source, { mode: 'confirm', importId, crashAt: 'commit-after' }),
        );
        expect(child.code, child.stderr).toBe(137);
        const outcomes = await recoverImports(sandbox.fs, sandbox.runtime, sandbox.workspace);
        expect(outcomes.get(importId)).toBe('completed');
        expect(imports(sandbox)).toEqual([]);
        const row = sandbox.database
          .prepare('SELECT manuscript_id FROM imports WHERE id = ?')
          .get(importId);
        expect(row).toBeDefined();
        // Cohérence base / ressources : chaque ressource référencée existe et correspond.
        for (const asset of sandbox.database
          .prepare(
            'SELECT a.path, a.sha256 FROM assets a JOIN import_assets i ON i.asset_id = a.id WHERE i.import_id = ?',
          )
          .all(importId)) {
          expect(sha256(readFileSync(join(sandbox.workspace, String(asset['path']))))).toBe(
            asset['sha256'],
          );
        }
        results['INT-010'] = (results['INT-010'] ?? 0) + 1;
      }
    });
  }, 300_000);

  test(`CRIT-183 — 10 interruptions × ${String(REPETITIONS)} conformes`, () => {
    expect(Object.keys(results)).toHaveLength(10);
    expect(Object.values(results).every((value) => value === REPETITIONS)).toBe(true);
  });
});
