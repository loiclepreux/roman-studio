/**
 * Service d'exportation : préparation, confirmation, publication,
 * remplacement autorisé ou refusé (TRX-001 à TRX-009).
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { nat008 } from '../fixtures/generators/native.ts';
import { readJournal, exportDirectory } from '../src/lifecycle.ts';
import { confirmExport, prepareExport, sha256 } from '../src/service.ts';
import { withBench, type Bench } from './helpers.ts';

const fs = new NodeFileSystem();

function setup(bench: Bench): {
  runtime: string;
  output: string;
  document: ReturnType<typeof nat008>;
} {
  const document = nat008();
  for (const file of document.files) {
    mkdirSync(join(bench.workspace, file.path, '..'), { recursive: true });
    writeFileSync(join(bench.workspace, file.path), file.bytes);
  }
  const runtime = join(bench.root, 'runtime');
  const output = join(bench.root, 'sorties');
  mkdirSync(output, { recursive: true });
  return { runtime, output, document };
}

async function prepare(bench: Bench, name = 'roman.docx') {
  const { runtime, output, document } = setup(bench);
  const prepared = await prepareExport({
    fs,
    runtime,
    workspace: bench.workspace,
    allowedRoots: [output],
    source: { document: document.source },
    destination: { directory: output, name },
  });
  return { runtime, output, prepared };
}

describe('Service d’exportation', () => {
  it('TRX-001 : publication vers une destination inexistante', async () => {
    await withBench(async (bench) => {
      const { runtime, output, prepared } = await prepare(bench);
      expect(prepared.report.exportAllowed).toBe(true);
      const result = await confirmExport({
        fs,
        runtime,
        workspace: bench.workspace,
        allowedRoots: [output],
        exportId: prepared.exportId,
        token: prepared.report.confirmationToken,
      });
      expect(result.validation.valid).toBe(true);
      expect(sha256(readFileSync(join(output, 'roman.docx')))).toBe(result.sha256);
      expect(readdirSync(output)).toEqual(['roman.docx']);
      const journal = await readJournal(fs, exportDirectory(runtime, prepared.exportId));
      expect(journal.history).toEqual([
        'PREPARING',
        'ANALYZING',
        'AWAITING_CONFIRMATION',
        'CONVERTING',
        'GENERATING',
        'VALIDATING',
        'PUBLISHING',
        'COMPLETED',
      ]);
      expect(result.networkAttempts).toBe(0);
    });
  });

  it('TRX-002 / TRX-003 : remplacement autorisé ou refusé', async () => {
    await withBench(async (bench) => {
      const { output } = setup(bench);
      writeFileSync(join(output, 'roman.docx'), 'ancien contenu');
      const { runtime, prepared } = await prepare(bench);
      expect(prepared.report.destination.exists).toBe(true);
      const base = {
        fs,
        runtime,
        workspace: bench.workspace,
        allowedRoots: [output],
        exportId: prepared.exportId,
        token: prepared.report.confirmationToken,
      };
      await expect(confirmExport(base)).rejects.toMatchObject({ code: 'DESTINATION_EXISTS' });
      expect(readFileSync(join(output, 'roman.docx'), 'utf8')).toBe('ancien contenu');
      const result = await confirmExport({ ...base, overwrite: true });
      expect(result.replaced).toBe(true);
      expect(readdirSync(output)).toEqual(['roman.docx']);
      expect(sha256(readFileSync(join(output, 'roman.docx')))).toBe(result.sha256);
    });
  });

  it('TRX-004 / TRX-005 : confirmation absente ou invalide', async () => {
    await withBench(async (bench) => {
      const { runtime, output, prepared } = await prepare(bench);
      const base = {
        fs,
        runtime,
        workspace: bench.workspace,
        allowedRoots: [output],
        exportId: prepared.exportId,
      };
      await expect(confirmExport(base)).rejects.toMatchObject({ code: 'NOT_CONFIRMED' });
      await expect(confirmExport({ ...base, token: '0'.repeat(64) })).rejects.toMatchObject({
        code: 'CONFIRMATION_INVALID',
      });
      expect(existsSync(join(output, 'roman.docx'))).toBe(false);
      expect((await readJournal(fs, exportDirectory(runtime, prepared.exportId))).state).toBe(
        'AWAITING_CONFIRMATION',
      );
    });
  });

  it('TRX-006 / TRX-007 : destination apparue ou modifiée après confirmation', async () => {
    await withBench(async (bench) => {
      const { runtime, output, prepared } = await prepare(bench);
      writeFileSync(join(output, 'roman.docx'), 'écrit par un tiers');
      await expect(
        confirmExport({
          fs,
          runtime,
          workspace: bench.workspace,
          allowedRoots: [output],
          exportId: prepared.exportId,
          token: prepared.report.confirmationToken,
          overwrite: true,
        }),
      ).rejects.toMatchObject({ code: 'DESTINATION_CHANGED' });
      expect(readFileSync(join(output, 'roman.docx'), 'utf8')).toBe('écrit par un tiers');
      expect(readdirSync(output)).toEqual(['roman.docx']);
    });
  });
});
