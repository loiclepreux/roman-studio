import { describe, expect, it } from 'vitest';

import { cancelExport } from '../src/service.ts';
import { withBench } from './helpers.ts';
import {
  confirmOn,
  journalOf,
  locks,
  ORIGINAL,
  outputFiles,
  prepareOn,
  station,
  targetBytes,
} from './campaign.ts';

describe('service d’exportation PDF', () => {
  it('prépare, confirme, valide et publie un PDF', async () => {
    await withBench(async (bench) => {
      const item = station(bench);
      const prepared = await prepareOn(item);
      expect(prepared.report.exportAllowed).toBe(true);
      expect(outputFiles(item)).toEqual([]);
      const done = await confirmOn(item, prepared);
      expect(done.validation.valid).toBe(true);
      expect(outputFiles(item)).toEqual(['roman.pdf']);
      expect(targetBytes(item)?.subarray(0, 5).toString()).toBe('%PDF-');
      expect((await journalOf(item, prepared.exportId)).state).toBe('COMPLETED');
      expect(locks(item)).toEqual([]);
    });
  }, 120_000);

  it('refuse l’écrasement non autorisé et conserve le fichier', async () => {
    await withBench(async (bench) => {
      const item = station(bench, { existing: true });
      const prepared = await prepareOn(item);
      await expect(confirmOn(item, prepared)).rejects.toMatchObject({ code: 'DESTINATION_EXISTS' });
      expect(targetBytes(item)).toEqual(ORIGINAL);
      const done = await confirmOn(item, await prepareOn(item), { overwrite: true });
      expect(done.replaced).toBe(true);
      expect(outputFiles(item)).toEqual(['roman.pdf']);
    });
  }, 120_000);

  it('rejet du validateur : rien n’est publié', async () => {
    await withBench(async (bench) => {
      const item = station(bench, { existing: true });
      const prepared = await prepareOn(item);
      await expect(
        confirmOn(item, prepared, { overwrite: true, fault: 'validator-crash' }),
      ).rejects.toMatchObject({ code: 'WORKER_FAILED' });
      expect(targetBytes(item)).toEqual(ORIGINAL);
      expect(outputFiles(item)).toEqual(['roman.pdf']);
      expect((await journalOf(item, prepared.exportId)).state).toBe('FAILED');
    });
  }, 120_000);

  it('annulation avant confirmation', async () => {
    await withBench(async (bench) => {
      const item = station(bench);
      const prepared = await prepareOn(item);
      await cancelExport(item.fs, item.runtime, prepared.exportId);
      await expect(confirmOn(item, prepared)).rejects.toMatchObject({ code: 'CANCELLED' });
      expect(outputFiles(item)).toEqual([]);
    });
  }, 60_000);
});
