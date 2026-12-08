/**
 * ERR-001 à ERR-012 (10 répétitions, numérotation POC-14A) : erreur
 * détectée, état cohérent, aucune réussite déclarée à tort, fichier
 * préexistant jamais perdu, aucun résidu.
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
import { workDirectory, type ServiceFault } from '../src/service.ts';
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

interface Scenario {
  rule: string;
  label: string;
  /** Pannes actives seulement pendant la confirmation. */
  faults?: FaultRule[];
  fault?: ServiceFault;
  available?: number;
  existing?: boolean;
  /** Altération de l'instantané RS-DOC conservé. */
  corruptSnapshot?: boolean;
  code: string;
  /** État attendu du journal après l'échec. */
  state: string;
}

const SCENARIOS: Scenario[] = [
  {
    rule: 'ERR-001',
    label: 'lecture de la source figée',
    faults: [{ operation: 'read', match: /source\.json$/u, code: 'EIO' }],
    code: 'IO_ERROR',
    state: 'AWAITING_CONFIRMATION',
  },
  {
    rule: 'ERR-002',
    label: 'lecture de ressource',
    faults: [{ operation: 'read', match: /assets[\\/]images/u, code: 'EIO' }],
    code: 'SOURCE_CHANGED',
    state: 'FAILED',
  },
  {
    rule: 'ERR-003',
    label: 'validation RS-DOC',
    corruptSnapshot: true,
    code: 'SOURCE_INVALID',
    state: 'AWAITING_CONFIRMATION',
  },
  {
    rule: 'ERR-004',
    label: 'construction HTML',
    fault: 'html',
    code: 'HTML_FAILED',
    state: 'FAILED',
  },
  {
    rule: 'ERR-005',
    label: 'moteur Chromium',
    fault: 'render-crash',
    code: 'RENDER_FAILED',
    state: 'FAILED',
  },
  {
    rule: 'ERR-006',
    label: 'génération PDF',
    fault: 'pdf-corrupt',
    code: 'GENERATION_FAILED',
    state: 'FAILED',
  },
  {
    rule: 'ERR-007',
    label: 'écriture temporaire',
    faults: [{ operation: 'write', match: /\.partial$/u, code: 'EIO' }],
    code: 'IO_ERROR',
    state: 'FAILED',
  },
  {
    rule: 'ERR-008',
    label: 'espace disque insuffisant',
    available: 100,
    code: 'NO_SPACE',
    state: 'FAILED',
  },
  {
    rule: 'ERR-009',
    label: 'destination verrouillée',
    existing: true,
    faults: [{ operation: 'rename', match: /roman\.pdf$/u, code: 'EBUSY' }],
    code: 'LOCKED',
    state: 'FAILED',
  },
  {
    rule: 'ERR-010',
    label: 'validateur indépendant',
    fault: 'validator-throw',
    code: 'VALIDATION_FAILED',
    state: 'FAILED',
  },
  {
    rule: 'ERR-011',
    label: 'publication',
    faults: [{ operation: 'rename', match: /roman\.pdf$/u, code: 'EACCES' }],
    code: 'PERMISSION',
    state: 'FAILED',
  },
];

function corruptSnapshot(item: Station, exportId: string): void {
  const path = join(item.runtime, 'exports', exportId, 'source.json');
  const document = JSON.parse(readFileSync(path, 'utf8')) as { blocks: unknown[] };
  document.blocks = 'pas une liste' as unknown as unknown[];
  writeFileSync(path, JSON.stringify(document));
}

describe('Erreurs système', () => {
  for (const scenario of SCENARIOS) {
    it(`${scenario.rule} : ${scenario.label} (${scenario.code})`, async () => {
      for (let index = 0; index < REPETITIONS; index += 1) {
        await withBench(async (bench) => {
          const faulty = new FaultyFileSystem([]);
          const existing = scenario.existing ?? index % 2 === 1;
          const item = station(bench, { existing, fs: faulty });
          const prepared = await prepareOn(item);
          faulty.rules.push(...(scenario.faults ?? []).map((rule) => ({ ...rule })));
          if (scenario.available !== undefined) faulty.simulatedAvailableBytes = scenario.available;
          if (scenario.corruptSnapshot) corruptSnapshot(item, prepared.exportId);
          await expect(
            confirmOn(item, prepared, {
              overwrite: existing,
              ...(scenario.fault ? { fault: scenario.fault } : {}),
            }),
          ).rejects.toMatchObject({ code: scenario.code });
          const journal = await journalOf({ ...item, fs: new NodeFileSystem() }, prepared.exportId);
          expect(journal.state).toBe(scenario.state);
          expect(journal.result).toBeUndefined();
          expect(outputFiles(item)).toEqual(existing ? [item.name] : []);
          if (existing) expect(targetBytes(item)).toEqual(ORIGINAL);
          expect(locks(item)).toEqual([]);
          expect(existsSync(workDirectory(item.runtime, prepared.exportId))).toBe(false);
        });
      }
    }, 600_000);
  }

  it('ERR-012 : erreur de nettoyage (publication valide, résidu récupéré)', async () => {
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
        expect(
          (await journalOf({ ...item, fs: new NodeFileSystem() }, prepared.exportId)).state,
        ).toBe('COMPLETED');
      });
    }
  }, 600_000);
});
