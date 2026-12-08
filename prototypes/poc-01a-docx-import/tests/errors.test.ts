/**
 * CORPUS-025 — 10 erreurs techniques × 10 (CRIT-173 à 184).
 * Chaque erreur est typée, la source reste intacte, la préparation est
 * nettoyée et aucun manuscrit n'est activé partiellement (CRIT-182).
 */
import { appendFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, test } from 'vitest';

import { FaultyFileSystem, type FaultRule } from '../../poc-05-backup/src/fileSystem.ts';
import { corpusImages, corpusStructured } from '../fixtures/generators/corpus.ts';
import { buildDocx } from '../fixtures/generators/docxSpec.ts';
import { isImportError } from '../src/errors.ts';
import { prepareImport } from '../src/prepare.ts';
import {
  REPETITIONS,
  confirm,
  databaseState,
  prepare,
  sha256,
  withSandbox,
  writeDocument,
  type Sandbox,
} from './helpers.ts';

const results: Record<string, number> = {};
const SOURCE = corpusStructured(25, 2, 2, 4, 20);

function stagingEntries(sandbox: Sandbox): string[] {
  const directory = join(sandbox.runtime, 'imports');
  return existsSync(directory) ? readdirSync(directory) : [];
}

async function expectPrepareError(
  sandbox: Sandbox,
  code: string,
  options: {
    rules?: FaultRule[];
    available?: number;
    source?: string;
    workerFault?: 'crash' | 'throw';
  },
): Promise<void> {
  const source = options.source ?? writeDocument(sandbox, 'roman.docx', buildDocx(SOURCE));
  const original = existsSync(source) ? sha256(readFileSync(source)) : null;
  const fs = new FaultyFileSystem(options.rules ?? []);
  if (options.available !== undefined) fs.simulatedAvailableBytes = options.available;
  const before = databaseState(sandbox.database);
  const error = await prepareImport({
    fs,
    source,
    runtime: sandbox.runtime,
    compareMammoth: false,
    ...(options.workerFault ? { workerFault: options.workerFault } : {}),
  }).then(
    () => null,
    (failure: unknown) => failure,
  );
  expect(isImportError(error) ? error.code : error).toBe(code);
  expect(stagingEntries(sandbox)).toEqual([]); // CRIT-166
  expect(databaseState(sandbox.database)).toBe(before); // CRIT-182
  if (original !== null) expect(sha256(readFileSync(source))).toBe(original); // CRIT-012
}

function scenario(
  id: string,
  name: string,
  run: (sandbox: Sandbox, index: number) => Promise<void>,
): void {
  test(`${id} ${name}`, async () => {
    await withSandbox(async (sandbox) => {
      for (let index = 0; index < REPETITIONS; index += 1) {
        await run(sandbox, index);
        results[id] = (results[id] ?? 0) + 1;
      }
    });
  });
}

describe(`CORPUS-025 — erreurs techniques (10 × ${String(REPETITIONS)})`, () => {
  scenario('ERR-001', 'fichier absent', async (sandbox) => {
    await expectPrepareError(sandbox, 'NOT_FOUND', { source: join(sandbox.root, 'absent.docx') });
  });
  scenario('ERR-002', 'lecture interdite', async (sandbox) => {
    await expectPrepareError(sandbox, 'PERMISSION', {
      rules: [{ operation: 'access', match: /roman\.docx$/u, code: 'EACCES' }],
    });
  });
  scenario('ERR-003', 'fichier verrouillé', async (sandbox) => {
    await expectPrepareError(sandbox, 'LOCKED', {
      rules: [{ operation: 'read', match: /roman\.docx$/u, code: 'EBUSY' }],
    }); // CRIT-175
  });
  scenario('ERR-004', 'modification concurrente', async (sandbox) => {
    const source = writeDocument(sandbox, 'roman.docx', buildDocx(SOURCE));
    const prepared = await prepare(sandbox, source, {
      onState: (state) => {
        if (state === 'CONVERTING') appendFileSync(source, Buffer.from('modification'));
      },
    });
    expect(prepared.report.integrity.sourceUnchanged).toBe(false); // CRIT-011
    expect(prepared.report.activationAllowed).toBe(false);
    expect(prepared.report.blockingReasons).toContain('SOURCE_CHANGED');
    await expect(confirm(sandbox, prepared.importId)).rejects.toMatchObject({
      code: 'ACTIVATION_BLOCKED',
    });
    // Modification après une préparation saine : détectée à la confirmation.
    const second = writeDocument(sandbox, 'roman2.docx', buildDocx(SOURCE));
    const clean = await prepare(sandbox, second);
    appendFileSync(second, Buffer.from('x'));
    const before = databaseState(sandbox.database);
    await expect(confirm(sandbox, clean.importId)).rejects.toMatchObject({
      code: 'SOURCE_CHANGED',
    });
    expect(databaseState(sandbox.database)).toBe(before);
  });
  scenario('ERR-005', 'erreur de lecture', async (sandbox) => {
    await expectPrepareError(sandbox, 'IO_ERROR', {
      rules: [{ operation: 'read', match: /roman\.docx$/u, code: 'EIO', afterBytes: 2048 }],
    }); // CRIT-180
  });
  scenario('ERR-006', 'erreur d’écriture', async (sandbox, index) => {
    const target = index % 2 === 0 ? /source\.docx$/u : /package\.json$/u;
    await expectPrepareError(sandbox, 'IO_ERROR', {
      rules: [{ operation: 'write', match: target, code: 'EIO' }],
    }); // CRIT-181
  });
  scenario('ERR-007', 'espace disque insuffisant', async (sandbox, index) => {
    if (index % 2 === 0) await expectPrepareError(sandbox, 'NO_SPACE', { available: 1024 });
    else
      await expectPrepareError(sandbox, 'NO_SPACE', {
        rules: [{ operation: 'write', match: /report\.json$/u, code: 'ENOSPC' }],
      }); // CRIT-179
  });
  scenario('ERR-008', 'préparation inaccessible', async (sandbox) => {
    await expectPrepareError(sandbox, 'STAGING_UNAVAILABLE', {
      rules: [{ operation: 'mkdir', match: /imports/u, code: 'EACCES' }],
    });
  });
  scenario('ERR-009', 'destination indisponible', async (sandbox) => {
    const source = writeDocument(sandbox, 'roman.docx', corpusImages(9));
    const prepared = await prepare(sandbox, source);
    const before = databaseState(sandbox.database);
    const assetsBefore = readdirSync(join(sandbox.workspace, 'assets', 'images'));
    const fs = new FaultyFileSystem([
      { operation: 'write', match: /assets[\\/]images[\\/]/u, code: 'EACCES' },
    ]);
    await expect(confirm({ ...sandbox, fs }, prepared.importId)).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    expect(databaseState(sandbox.database)).toBe(before);
    expect(readdirSync(join(sandbox.workspace, 'assets', 'images'))).toEqual(assetsBefore);
    // La préparation reste disponible : nouvelle tentative réussie.
    await confirm(sandbox, prepared.importId);
  });
  scenario('ERR-010', 'arrêt inattendu du worker', async (sandbox, index) => {
    await expectPrepareError(sandbox, 'WORKER_FAILED', {
      workerFault: index % 2 === 0 ? 'crash' : 'throw',
    });
  });

  test(`CRIT-184 — 10 erreurs × ${String(REPETITIONS)} conformes`, () => {
    expect(Object.keys(results)).toHaveLength(10);
    expect(Object.values(results).every((value) => value === REPETITIONS)).toBe(true);
  });
});
