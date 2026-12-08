/**
 * Manuscrits fictifs NAT-001 à NAT-008 (§ 17.3) : exportation complète
 * validée par le validateur indépendant (texte, ordre, structure,
 * images, polices, géométrie, sécurité). NAT-009 et NAT-010 sont
 * exportés et validés par le banc de performances (PERF).
 */
import { describe, expect, it } from 'vitest';

import { NAT_TARGETS, PDF_NATIVE_DOCUMENTS } from '../fixtures/generators/pdf.ts';
import { installNative, produce, withBench } from './helpers.ts';

const IN_TESTS = [
  'NAT-001',
  'NAT-002',
  'NAT-003',
  'NAT-004',
  'NAT-005',
  'NAT-006',
  'NAT-007',
  'NAT-008',
];

describe('Manuscrits fictifs de référence', () => {
  it('nombres de mots effectifs conformes aux cibles (± 1 %)', () => {
    for (const [id, make] of Object.entries(PDF_NATIVE_DOCUMENTS)) {
      const target = NAT_TARGETS[id] ?? 0;
      expect(Math.abs(make().oracle.words - target) / target, id).toBeLessThanOrEqual(0.01);
    }
  });

  for (const id of IN_TESTS) {
    it(`${id} : PDF conforme à la source`, async () => {
      await withBench(async (bench) => {
        const document = (
          PDF_NATIVE_DOCUMENTS[id] as () => ReturnType<(typeof PDF_NATIVE_DOCUMENTS)[string]>
        )();
        const source = installNative(bench, document);
        const result = await produce(bench, source);
        expect(
          result.validation.findings,
          JSON.stringify(result.validation.findings.slice(0, 5)),
        ).toEqual([]);
        expect(result.validation.valid).toBe(true);
        expect(result.validation.counts['images'] ?? 0).toBe(document.oracle.images.length);
        expect(result.analysis.report.exportAllowed).toBe(true);
      });
    }, 300_000);
  }
});
