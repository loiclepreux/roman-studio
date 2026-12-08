/**
 * TRX-001 à TRX-012 (10 répétitions) : publication conforme à
 * l'autorisation et état final cohérent.
 */
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { FaultyFileSystem, NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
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
} from './campaign.ts';
import { withBench } from './helpers.ts';

async function repeat(operation: () => Promise<void>): Promise<void> {
  for (let index = 0; index < REPETITIONS; index += 1) await operation();
}

/** Après un refus : rien publié, fichier préexistant intact, aucun résidu. */
function untouched(item: ReturnType<typeof station>, existing: boolean): void {
  expect(outputFiles(item)).toEqual(existing ? [item.name] : []);
  if (existing) expect(targetBytes(item)).toEqual(ORIGINAL);
  expect(locks(item)).toEqual([]);
}

describe('Transactions de publication', () => {
  it('TRX-001 : destination inexistante', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench);
        const result = await confirmOn(item, await prepareOn(item));
        expect(sha(readFileSync(item.target))).toBe(result.sha256);
        expect(outputFiles(item)).toEqual([item.name]);
        expect((await journalOf(item, result.exportId)).state).toBe('COMPLETED');
      }),
    );
  });

  it('TRX-002 : remplacement explicitement autorisé', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench, { existing: true });
        const result = await confirmOn(item, await prepareOn(item), { overwrite: true });
        expect(result.replaced).toBe(true);
        expect(sha(readFileSync(item.target))).toBe(result.sha256);
        expect(outputFiles(item)).toEqual([item.name]);
      }),
    );
  });

  it('TRX-003 : remplacement refusé', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench, { existing: true });
        const prepared = await prepareOn(item);
        await expect(confirmOn(item, prepared)).rejects.toMatchObject({
          code: 'DESTINATION_EXISTS',
        });
        untouched(item, true);
        expect((await journalOf(item, prepared.exportId)).state).toBe('AWAITING_CONFIRMATION');
      }),
    );
  });

  it('TRX-004 : confirmation absente', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench);
        const prepared = await prepareOn(item);
        await expect(confirmOn(item, prepared, { token: '' })).rejects.toMatchObject({
          code: 'NOT_CONFIRMED',
        });
        untouched(item, false);
      }),
    );
  });

  it('TRX-005 : confirmation invalidée (jeton d’un autre rapport, rapport altéré)', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench);
        const first = await prepareOn(item);
        const second = await prepareOn(item);
        await expect(
          confirmOn(item, first, { token: second.report.confirmationToken }),
        ).rejects.toMatchObject({ code: 'CONFIRMATION_INVALID' });
        const report = join(item.runtime, 'exports', second.exportId, 'report.json');
        writeFileSync(
          report,
          readFileSync(report, 'utf8').replace('"exportAllowed": true', '"exportAllowed": true '),
        );
        await expect(confirmOn(item, second)).rejects.toMatchObject({
          code: 'CONFIRMATION_INVALID',
        });
        untouched(item, false);
      }),
    );
  });

  it('TRX-006 : destination apparue après confirmation', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench);
        const prepared = await prepareOn(item);
        let written = false;
        await expect(
          confirmOn(item, prepared, {
            onState: (state) => {
              if (state === 'VALIDATING' && !written) {
                written = true;
                writeFileSync(item.target, ORIGINAL);
              }
            },
          }),
        ).rejects.toMatchObject({ code: 'DESTINATION_CHANGED' });
        untouched(item, true);
        expect((await journalOf(item, prepared.exportId)).state).toBe('FAILED');
      }),
    );
  });

  it('TRX-007 : destination modifiée après confirmation', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench, { existing: true });
        const prepared = await prepareOn(item);
        const altered = Buffer.from('modifié par un tiers');
        await expect(
          confirmOn(item, prepared, {
            overwrite: true,
            onState: (state) => {
              if (state === 'GENERATING') writeFileSync(item.target, altered);
            },
          }),
        ).rejects.toMatchObject({ code: 'DESTINATION_CHANGED' });
        expect(targetBytes(item)).toEqual(altered);
        expect(outputFiles(item)).toEqual([item.name]);
      }),
    );
  });

  it('TRX-008 : validation documentaire échouée', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench, { existing: true });
        const prepared = await prepareOn(item);
        await expect(
          confirmOn(item, prepared, { overwrite: true, fault: 'engine-divergent' }),
        ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
        untouched(item, true);
        expect((await journalOf(item, prepared.exportId)).state).toBe('FAILED');
      }),
    );
  });

  it('TRX-009 : empreinte temporaire incorrecte', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench);
        const prepared = await prepareOn(item);
        await expect(confirmOn(item, prepared, { fault: 'partial-tamper' })).rejects.toMatchObject({
          code: 'VALIDATION_FAILED',
          details: ['TRX-009'],
        });
        untouched(item, false);
      }),
    );
  });

  it('TRX-010 : échec du remplacement (fichier d’origine rétabli)', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const faulty = new FaultyFileSystem([
          { operation: 'rename', match: /\.partial$/u, code: 'EIO' },
        ]);
        const item = station(bench, { existing: true, fs: faulty });
        const prepared = await prepareOn(item);
        await expect(confirmOn(item, prepared, { overwrite: true })).rejects.toMatchObject({
          code: 'IO_ERROR',
        });
        untouched(item, true);
        expect((await journalOf(item, prepared.exportId)).state).toBe('FAILED');
      }),
    );
  });

  it('TRX-011 : échec de finalisation du journal, puis récupération', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        class FinalJournalFault extends NodeFileSystem {
          override async writeFileAtomic(path: string, data: string | Buffer): Promise<void> {
            if (path.endsWith('state.json') && String(data).includes('"state": "COMPLETED"'))
              throw Object.assign(new Error('EIO simulé'), { code: 'EIO' });
            return super.writeFileAtomic(path, data);
          }
        }
        const item = station(bench, { fs: new FinalJournalFault() });
        const prepared = await prepareOn(item);
        await expect(confirmOn(item, prepared)).rejects.toMatchObject({ code: 'IO_ERROR' });
        const actions = await recoverExports(new NodeFileSystem(), item.runtime);
        expect(actions.map((action) => action.to)).toEqual(['COMPLETED']);
        const journal = await journalOf({ ...item, fs: new NodeFileSystem() }, prepared.exportId);
        expect(journal.state).toBe('COMPLETED');
        expect(sha(readFileSync(item.target))).toBe(journal.result?.sha256);
        expect(outputFiles(item)).toEqual([item.name]);
        expect(locks(item)).toEqual([]);
      }),
    );
  });

  it('TRX-012 : nouvelle tentative après échec', async () => {
    await repeat(() =>
      withBench(async (bench) => {
        const item = station(bench);
        const lock = join(item.output, `~$${item.name}`);
        writeFileSync(lock, 'verrou Word fictif');
        const prepared = await prepareOn(item);
        await expect(confirmOn(item, prepared)).rejects.toMatchObject({ code: 'LOCKED' });
        rmSync(lock);
        const result = await confirmOn(item, prepared);
        expect(sha(readFileSync(item.target))).toBe(result.sha256);
        // Après un échec définitif : nouvelle préparation, puis succès.
        const failed = await prepareOn({
          ...item,
          name: 'second.docx',
          target: join(item.output, 'second.docx'),
        });
        await expect(confirmOn(item, failed, { fault: 'engine-throw' })).rejects.toMatchObject({
          code: 'GENERATION_FAILED',
        });
        const retry = await prepareOn({
          ...item,
          name: 'second.docx',
          target: join(item.output, 'second.docx'),
        });
        await confirmOn(item, retry);
        expect(outputFiles(item)).toEqual([item.name, 'second.docx']);
      }),
    );
  });
});
