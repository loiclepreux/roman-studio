/**
 * ERR-001 à ERR-012 (10 répétitions) : erreur détectée, état cohérent,
 * aucune réussite déclarée à tort, fichier préexistant jamais perdu.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  FaultyFileSystem,
  NodeFileSystem,
  type FaultRule,
} from '../../poc-05-backup/src/fileSystem.ts';
import { recoverExports } from '../src/recovery.ts';
import type { ServiceFault } from '../src/worker.ts';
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

interface Scenario {
  rule: string;
  /** Pannes actives seulement pendant la confirmation. */
  faults?: FaultRule[];
  fault?: ServiceFault;
  available?: number;
  existing?: boolean;
  wordLock?: boolean;
  code: string;
  /** État attendu du journal après l'échec. */
  state: string;
}

const SCENARIOS: Scenario[] = [
  {
    rule: 'ERR-001',
    faults: [{ operation: 'read', match: /source\.json$/u, code: 'EIO' }],
    code: 'IO_ERROR',
    state: 'AWAITING_CONFIRMATION',
  },
  {
    rule: 'ERR-002',
    faults: [{ operation: 'read', match: /assets[\\/]images/u, code: 'EIO' }],
    code: 'SOURCE_CHANGED',
    state: 'FAILED',
  },
  {
    rule: 'ERR-003',
    faults: [{ operation: 'write', match: /\.partial$/u, code: 'EACCES' }],
    code: 'PERMISSION',
    state: 'FAILED',
  },
  {
    rule: 'ERR-004',
    faults: [{ operation: 'write', match: /\.partial$/u, code: 'EIO' }],
    code: 'IO_ERROR',
    state: 'FAILED',
  },
  { rule: 'ERR-005', available: 100, code: 'NO_SPACE', state: 'FAILED' },
  {
    rule: 'ERR-006',
    faults: [{ operation: 'read', match: /source\.json$/u, code: 'EACCES' }],
    code: 'PERMISSION',
    state: 'AWAITING_CONFIRMATION',
  },
  {
    rule: 'ERR-007',
    faults: [{ operation: 'rename', match: /roman\.docx$/u, code: 'EACCES' }],
    code: 'PERMISSION',
    state: 'FAILED',
  },
  {
    rule: 'ERR-008',
    existing: true,
    wordLock: true,
    code: 'LOCKED',
    state: 'AWAITING_CONFIRMATION',
  },
  { rule: 'ERR-009', fault: 'engine-throw', code: 'GENERATION_FAILED', state: 'FAILED' },
  { rule: 'ERR-010', fault: 'validator-throw', code: 'VALIDATION_FAILED', state: 'FAILED' },
  { rule: 'ERR-011', fault: 'engine-crash', code: 'WORKER_FAILED', state: 'FAILED' },
];

describe('Erreurs système', () => {
  for (const scenario of SCENARIOS) {
    it(`${scenario.rule} : ${scenario.code}`, async () => {
      for (let index = 0; index < REPETITIONS; index += 1) {
        await withBench(async (bench) => {
          const faulty = new FaultyFileSystem([]);
          const existing = scenario.existing ?? index % 2 === 1;
          const item = station(bench, { existing, fs: faulty });
          const prepared = await prepareOn(item);
          faulty.rules.push(...(scenario.faults ?? []).map((rule) => ({ ...rule })));
          if (scenario.available !== undefined) faulty.simulatedAvailableBytes = scenario.available;
          if (scenario.wordLock) writeFileSync(join(item.output, `~$${item.name}`), 'verrou');
          await expect(
            confirmOn(item, prepared, {
              overwrite: existing,
              ...(scenario.fault ? { fault: scenario.fault } : {}),
            }),
          ).rejects.toMatchObject({ code: scenario.code });
          const journal = await journalOf({ ...item, fs: new NodeFileSystem() }, prepared.exportId);
          expect(journal.state).toBe(scenario.state);
          expect(journal.result).toBeUndefined();
          const expected = [
            ...(existing ? [item.name] : []),
            ...(scenario.wordLock ? [`~$${item.name}`] : []),
          ].sort();
          expect(outputFiles(item)).toEqual(expected);
          if (existing) expect(targetBytes(item)).toEqual(ORIGINAL);
          expect(locks(item)).toEqual([]);
        });
      }
    });
  }

  it('ERR-012 : erreur de nettoyage temporaire (publication valide, résidu récupéré)', async () => {
    for (let index = 0; index < REPETITIONS; index += 1) {
      await withBench(async (bench) => {
        const faulty = new FaultyFileSystem([]);
        const existing = index % 2 === 1;
        const item = station(bench, { existing, fs: faulty });
        const prepared = await prepareOn(item);
        faulty.rules.push({ operation: 'unlink', match: /\.(partial|previous)$/u, code: 'EBUSY' });
        const result = await confirmOn(item, prepared, { overwrite: existing });
        expect(result.warnings.length).toBeGreaterThan(0);
        expect(sha(readFileSync(item.target))).toBe(result.sha256);
        expect(outputFiles(item).length).toBeGreaterThan(1);
        const recovered = await recoverExports(new NodeFileSystem(), item.runtime);
        expect(recovered.length).toBe(1);
        expect(outputFiles(item)).toEqual([item.name]);
        expect(existsSync(item.target)).toBe(true);
        expect(
          (await journalOf({ ...item, fs: new NodeFileSystem() }, prepared.exportId)).state,
        ).toBe('COMPLETED');
      });
    }
  });
});
