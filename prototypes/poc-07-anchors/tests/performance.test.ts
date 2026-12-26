/**
 * POC-07 — CRIT-06 : 1 000 ancres résolues après une frappe sur un
 * chapitre fictif de 20 000 mots, médiane de 10 frappes < 50 ms.
 */
import { describe, expect, it } from 'vitest';
import { runBenchmark } from '../src/benchmark.ts';

describe('POC-07 — performance', () => {
  it('médiane sous 50 ms, toutes les ancres restent attachées', () => {
    const result = runBenchmark(10);
    expect(result.words).toBe(20_000);
    expect(result.anchors).toBe(1000);
    expect(result.attachedAfter).toBe(1000);
    expect(result.medianMs).toBeLessThan(50);
  }, 60_000);
});
