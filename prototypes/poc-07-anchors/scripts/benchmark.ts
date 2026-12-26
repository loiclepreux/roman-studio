/**
 * POC-07 — `pnpm --filter @roman-studio/poc-07-anchors run bench`
 * Affiche la mesure CRIT-06 (données fictives).
 */
import { runBenchmark } from '../src/benchmark.ts';

const result = runBenchmark(10);
process.stdout.write(
  `POC-07 CRIT-06 : ${result.anchors} ancres, ${result.words} mots, ` +
    `${result.repetitions} frappes — médiane ${result.medianMs.toFixed(2)} ms, ` +
    `maximum ${result.maxMs.toFixed(2)} ms (seuil : médiane < 50 ms)\n`,
);
