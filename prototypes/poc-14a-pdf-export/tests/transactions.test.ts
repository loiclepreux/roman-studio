/**
 * TRX-001 à TRX-012 (10 répétitions, numérotation POC-14A) :
 * publication conforme à l'autorisation et état final cohérent.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { FaultyFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { workDirectory } from '../src/service.ts';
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

const LONG = 600_000;

async function repeat(operation: (index: number) => Promise<void>): Promise<void> {
  for (let index = 0; index < REPETITIONS; index += 1) await operation(index);
}

/** Après un refus : rien publié, fichier préexistant intact, aucun résidu. */
function untouched(item: Station, existing: boolean): void {
  expect(outputFiles(item)).toEqual(existing ? [item.name] : []);
  if (existing) expect(targetBytes(item)).toEqual(ORIGINAL);
  expect(locks(item)).toEqual([]);
}

function noWork(item: Station, exportId: string): void {
  expect(existsSync(workDirectory(item.runtime, exportId))).toBe(false);
}

describe('Transactions de publication PDF', () => {
  it(
    'TRX-001 : destination existante sans autorisation',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const item = station(bench, { existing: true });
          const prepared = await prepareOn(item);
          expect(prepared.report.destination.exists).toBe(true);
          await expect(confirmOn(item, prepared)).rejects.toMatchObject({
            code: 'DESTINATION_EXISTS',
            details: ['TRX-001'],
          });
          untouched(item, true);
          expect((await journalOf(item, prepared.exportId)).state).toBe('AWAITING_CONFIRMATION');
        }),
      );
    },
    LONG,
  );

  it(
    'TRX-002 : publication vers une destination absente',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const item = station(bench);
          const result = await confirmOn(item, await prepareOn(item));
          expect(sha(readFileSync(item.target))).toBe(result.sha256);
          expect(result.validation.valid).toBe(true);
          expect(outputFiles(item)).toEqual([item.name]);
          expect((await journalOf(item, result.exportId)).state).toBe('COMPLETED');
          noWork(item, result.exportId);
        }),
      );
    },
    LONG,
  );

  it(
    'TRX-003 : remplacement explicitement autorisé',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const item = station(bench, { existing: true });
          const result = await confirmOn(item, await prepareOn(item), { overwrite: true });
          expect(result.replaced).toBe(true);
          expect(sha(readFileSync(item.target))).toBe(result.sha256);
          expect(outputFiles(item)).toEqual([item.name]);
        }),
      );
    },
    LONG,
  );

  it(
    'TRX-004 : remplacement explicitement refusé',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const item = station(bench, { existing: true });
          const prepared = await prepareOn(item);
          await expect(confirmOn(item, prepared, { overwrite: false })).rejects.toMatchObject({
            code: 'DESTINATION_EXISTS',
          });
          untouched(item, true);
        }),
      );
    },
    LONG,
  );

  it(
    'TRX-005 : annulation avant génération (destination absente puis préexistante)',
    async () => {
      await repeat((index) =>
        withBench(async (bench) => {
          const existing = index % 2 === 1;
          const item = station(bench, { existing });
          const prepared = await prepareOn(item);
          const controller = new AbortController();
          await expect(
            confirmOn(item, prepared, {
              overwrite: existing,
              signal: controller.signal,
              onState: (state) => {
                if (state === 'CONVERTING') controller.abort();
              },
            }),
          ).rejects.toMatchObject({ code: 'CANCELLED' });
          untouched(item, existing);
          expect((await journalOf(item, prepared.exportId)).state).toBe('CANCELLED');
          noWork(item, prepared.exportId);
        }),
      );
    },
    LONG,
  );

  it(
    'TRX-006 : annulation avant publication',
    async () => {
      await repeat((index) =>
        withBench(async (bench) => {
          const existing = index % 2 === 1;
          const item = station(bench, { existing });
          const prepared = await prepareOn(item);
          const controller = new AbortController();
          await expect(
            confirmOn(item, prepared, {
              overwrite: existing,
              signal: controller.signal,
              onState: (state) => {
                if (state === 'VALIDATING') controller.abort();
              },
            }),
          ).rejects.toMatchObject({ code: 'CANCELLED' });
          untouched(item, existing);
          expect((await journalOf(item, prepared.exportId)).state).toBe('CANCELLED');
          noWork(item, prepared.exportId);
        }),
      );
    },
    LONG,
  );

  it(
    'TRX-007 : validation du fichier temporaire refusée',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const item = station(bench, { existing: true });
          const prepared = await prepareOn(item);
          await expect(
            confirmOn(item, prepared, { overwrite: true, fault: 'validator-reject' }),
          ).rejects.toMatchObject({ code: 'VALIDATION_FAILED' });
          untouched(item, true);
          expect((await journalOf(item, prepared.exportId)).state).toBe('FAILED');
        }),
      );
    },
    LONG,
  );

  it(
    'TRX-008 : destination modifiée après confirmation',
    async () => {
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
          ).rejects.toMatchObject({ code: 'DESTINATION_CHANGED', details: ['TRX-008'] });
          expect(targetBytes(item)).toEqual(altered);
          expect(outputFiles(item)).toEqual([item.name]);
        }),
      );
    },
    LONG,
  );

  it(
    'TRX-009 : destination créée pendant la génération',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const item = station(bench);
          const prepared = await prepareOn(item);
          await expect(
            confirmOn(item, prepared, {
              onState: (state) => {
                if (state === 'GENERATING') writeFileSync(item.target, ORIGINAL);
              },
            }),
          ).rejects.toMatchObject({ code: 'DESTINATION_CHANGED', details: ['TRX-009'] });
          untouched(item, true);
          expect((await journalOf(item, prepared.exportId)).state).toBe('FAILED');
        }),
      );
    },
    LONG,
  );

  it(
    'TRX-010 : échec de publication (fichier d’origine rétabli)',
    async () => {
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
    },
    LONG,
  );

  it(
    'TRX-011 : empreinte finale incorrecte (temporaire puis publié)',
    async () => {
      await repeat((index) =>
        withBench(async (bench) => {
          const existing = index % 2 === 1;
          const item = station(bench, { existing });
          const temporary = await prepareOn(item);
          await expect(
            confirmOn(item, temporary, { overwrite: existing, fault: 'partial-tamper' }),
          ).rejects.toMatchObject({
            code: 'VALIDATION_FAILED',
            details: ['TRX-011'],
          });
          untouched(item, existing);
          const published = await prepareOn(item);
          await expect(
            confirmOn(item, published, { overwrite: existing, fault: 'final-tamper' }),
          ).rejects.toMatchObject({
            code: 'VALIDATION_FAILED',
            details: ['TRX-011'],
          });
          untouched(item, existing);
          expect((await journalOf(item, published.exportId)).state).toBe('FAILED');
        }),
      );
    },
    LONG,
  );

  it(
    'TRX-012 : nettoyage après publication valide',
    async () => {
      await repeat(() =>
        withBench(async (bench) => {
          const item = station(bench, { existing: true });
          const result = await confirmOn(item, await prepareOn(item), { overwrite: true });
          expect(result.warnings).toEqual([]);
          expect(outputFiles(item)).toEqual([item.name]);
          expect(locks(item)).toEqual([]);
          noWork(item, result.exportId);
          const journal = await journalOf(item, result.exportId);
          expect(journal.publication?.step).toBe('cleaned');
          expect(existsSync(join(item.output, `${item.name}.${result.exportId}.previous`))).toBe(
            false,
          );
        }),
      );
    },
    LONG,
  );
});
