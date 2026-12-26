/**
 * POC-07 — Essai de propriété (protocole, § 13 ; risque R09).
 *
 * 10 000 séquences de 20 modifications aléatoires à graines fixes
 * (1 à 10 000). Après chaque modification, le modèle témoin vérifie :
 * I1 — une ancre attachée désigne exactement sa citation ;
 * I2 — jamais de rattachement à un passage qui existait déjà ailleurs,
 *      ni ailleurs que sur l'original resté intact ;
 * I3 — pas de fausse alerte quand le passage n'a pas été touché ;
 * I4 — l'état est toujours l'un des quatre.
 * En cas d'échec, le message donne la graine et la séquence.
 */
import { describe, expect, it } from 'vitest';
import { runSequence, type SequenceStats, type Violation } from './oracle.ts';

const SEQUENCES = 10_000;
const LENGTH = 20;
const BATCHES = 4;

function batch(index: number): { violations: Violation[]; totals: SequenceStats } {
  const totals: SequenceStats = {
    ops: 0,
    states: {},
    i3Checks: 0,
    ambiguous: 0,
    reattached: 0,
    relocated: 0,
  };
  const violations: Violation[] = [];
  const size = SEQUENCES / BATCHES;
  for (let seed = index * size + 1; seed <= (index + 1) * size; seed += 1) {
    const { violations: found, stats } = runSequence(seed, LENGTH);
    violations.push(...found);
    totals.ops += stats.ops;
    totals.i3Checks += stats.i3Checks;
    totals.ambiguous += stats.ambiguous;
    totals.reattached += stats.reattached;
    totals.relocated += stats.relocated;
  }
  return { violations, totals };
}

describe('POC-07 — propriété : 10 000 séquences de 20 modifications', () => {
  for (let index = 0; index < BATCHES; index += 1) {
    const size = SEQUENCES / BATCHES;
    it(`graines ${index * size + 1} à ${(index + 1) * size} : aucune violation`, () => {
      const { violations, totals } = batch(index);
      expect(violations.slice(0, 3)).toEqual([]);
      // Le générateur doit réellement exercer chaque chemin.
      expect(totals.ops).toBeGreaterThan(size * LENGTH * 0.8);
      expect(totals.i3Checks).toBeGreaterThan(0);
      expect(totals.ambiguous).toBeGreaterThan(0);
      expect(totals.reattached).toBeGreaterThan(0);
      expect(totals.relocated).toBeGreaterThan(0);
    }, 120_000);
  }
});
