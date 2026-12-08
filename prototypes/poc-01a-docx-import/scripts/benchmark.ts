/**
 * CAMP performance POC-01A — CORPUS-026 (CRIT-213 à 220), complémentaires
 * CORPUS-027 et 028 (CRIT-231 à 237).
 *
 * Usage :
 *   pnpm --filter @roman-studio/poc-01a-docx-import bench                (protocole)
 *   pnpm --filter @roman-studio/poc-01a-docx-import bench:small          (essai rapide)
 *   ... bench --complementary                                            (1 M de mots, 500 images)
 *
 * Mesure : de la demande de préparation à la disponibilité du document
 * préparé et de son rapport (§ 21.4). 10 mesures à froid (processus
 * neuf) et 10 à chaud (même processus) par taille. Résultats dans
 * fixtures/evidence/ (exclu de Git).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { cpus, platform, release, tmpdir, totalmem } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { corpusNovel, corpusOfWords } from '../fixtures/generators/corpus.ts';
import { buildDocx, type DocSpec } from '../fixtures/generators/docxSpec.ts';
import { png } from '../fixtures/generators/media.ts';
import { isImportError } from '../src/errors.ts';
import { prepareImport, type ProgressEvent } from '../src/prepare.ts';

const SMALL = process.argv.includes('--small');
const COMPLEMENTARY = process.argv.includes('--complementary');
const ONE = process.argv.indexOf('--one');
const SELF = fileURLToPath(import.meta.url);
const fs = new NodeFileSystem();

function print(line = ''): void {
  process.stdout.write(`${line}\n`);
}

async function measure(
  source: string,
  runtime: string,
): Promise<{ ms: number; progress: ProgressEvent[]; rss: number }> {
  const progress: ProgressEvent[] = [];
  let rss = process.memoryUsage().rss;
  const sampler = setInterval(() => {
    rss = Math.max(rss, process.memoryUsage().rss);
  }, 20);
  const start = performance.now();
  const prepared = await prepareImport({
    fs,
    source,
    runtime,
    onProgress: (event) => progress.push(event),
  });
  const ms = performance.now() - start;
  clearInterval(sampler);
  rmSync(prepared.directory, { recursive: true, force: true });
  return { ms, progress, rss };
}

// Mode enfant : une mesure à froid dans un processus neuf.
if (ONE >= 0) {
  const source = process.argv[ONE + 1] ?? '';
  const runtime = process.argv[ONE + 2] ?? '';
  const result = await measure(source, runtime);
  process.stdout.write(JSON.stringify({ ms: result.ms }));
  process.exit(0);
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[middle] ?? 0)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

const seconds = (ms: number): string => `${(ms / 1000).toFixed(2)} s`;

const SIZES: [string, number, number][] = [
  ['CRIT-213', 1_000, 2],
  ['CRIT-214', 10_000, 5],
  ['CRIT-215', 25_000, 10],
  ['CRIT-216', 50_000, 15],
  ['CRIT-217', 100_000, 30],
  ['CRIT-218', 250_000, 90],
];

const root = mkdtempSync(join(tmpdir(), 'rs-poc01a-bench-'));
const runtime = join(root, 'runtime');
mkdirSync(runtime);
const runs = SMALL ? 2 : 10;
const rows: Record<string, unknown>[] = [];
let failures = 0;

print(
  `POC-01A — mesures ${SMALL ? '(réduites, non probantes)' : '(protocole : 10 à froid + 10 à chaud par taille)'}`,
);
print(
  `Machine : ${platform()} ${release()}, ${String(cpus().length)} cœurs, ${(totalmem() / 1024 ** 3).toFixed(1)} Gio, Node ${process.version}`,
);
print();

try {
  for (const [criterion, words, threshold] of SMALL ? SIZES.slice(0, 3) : SIZES) {
    const generationStart = performance.now();
    const source = join(root, `corpus-${String(words)}.docx`);
    writeFileSync(source, buildDocx(corpusOfWords(words)));
    const generationMs = performance.now() - generationStart;

    const cold: number[] = [];
    for (let run = 0; run < runs; run += 1) {
      const child = spawnSync(
        process.execPath,
        ['--experimental-strip-types', '--no-warnings', SELF, '--one', source, runtime],
        { encoding: 'utf8', maxBuffer: 1 << 20 },
      );
      cold.push((JSON.parse(child.stdout) as { ms: number }).ms);
    }
    const warm: number[] = [];
    let peak = 0;
    let monotonic = true;
    for (let run = 0; run < runs; run += 1) {
      const result = await measure(source, runtime);
      warm.push(result.ms);
      peak = Math.max(peak, result.rss);
      const percents = result.progress.map((event) => event.percent);
      monotonic &&=
        percents.every((value, index) => index === 0 || value > (percents[index - 1] ?? 0)) &&
        percents.at(-1) === 100;
    }
    const max = Math.max(...cold, ...warm);
    const conform = max <= threshold * 1000 && monotonic;
    if (!conform) failures += 1;
    rows.push({
      criterion,
      words,
      threshold,
      cold,
      warm,
      medianCold: median(cold),
      medianWarm: median(warm),
      max,
      sizeBytes: statSync(source).size,
      generationMs,
      peakRss: peak,
      monotonic,
      conform,
    });
    print(
      `${criterion} ${String(words).padStart(7)} mots  froid ${seconds(median(cold)).padStart(8)}  chaud ${seconds(median(warm)).padStart(8)}  max ${seconds(max).padStart(8)}  seuil ${String(threshold)} s  ${conform ? 'conforme' : 'NON CONFORME'}`,
    );
  }

  // CRIT-219 et 220 : progression cohérente, annulation hors phase critique.
  const big = join(root, 'annulation.docx');
  writeFileSync(big, buildDocx(corpusOfWords(SMALL ? 25_000 : 250_000)));
  const cancelDelays: number[] = [];
  for (let run = 0; run < (SMALL ? 2 : 10); run += 1) {
    const controller = new AbortController();
    let requested = 0;
    const outcome = await prepareImport({
      fs,
      source: big,
      runtime,
      signal: controller.signal,
      onState: (state) => {
        if (state === 'CONVERTING') {
          requested = performance.now();
          controller.abort();
        }
      },
    }).then(
      () => 'terminée',
      (error: unknown) => (isImportError(error) ? error.code : 'erreur'),
    );
    cancelDelays.push(performance.now() - requested);
    if (outcome !== 'CANCELLED') failures += 1;
  }
  const cancelMax = Math.max(...cancelDelays);
  if (cancelMax > 2000) failures += 1;
  rows.push({ criterion: 'CRIT-220', cancelDelays, max: cancelMax, conform: cancelMax <= 2000 });
  print(
    `CRIT-220 annulation pendant la conversion : max ${seconds(cancelMax)} (seuil 2 s) ${cancelMax <= 2000 ? 'conforme' : 'NON CONFORME'}`,
  );

  if (COMPLEMENTARY) {
    print();
    const complementary: [string, DocSpec][] = [
      ['CRIT-231 1 000 000 de mots (CORPUS-027)', corpusOfWords(1_000_000)],
      [
        'CRIT-232 500 images, 128 Mio (CORPUS-028)',
        (() => {
          const spec = corpusNovel(28, 1);
          spec.images = Array.from({ length: 500 }, (_, index) => ({
            part: `word/media/i${String(index)}.png`,
            bytes: png(180 + (index % 40), 180, index),
          }));
          spec.blocks.push(...spec.images.map((_, index) => ({ runs: [{ image: index }] })));
          return spec;
        })(),
      ],
    ];
    for (const [label, spec] of complementary) {
      const source = join(root, 'complementaire.docx');
      writeFileSync(source, buildDocx(spec));
      const cpu = process.cpuUsage();
      const result = await measure(source, runtime);
      const used = process.cpuUsage(cpu);
      rows.push({
        criterion: label,
        ms: result.ms,
        peakRss: result.rss,
        cpuUserMs: used.user / 1000,
        sizeBytes: statSync(source).size,
      });
      print(
        `${label} : ${seconds(result.ms)}, mémoire max ${(result.rss / 1024 ** 2).toFixed(0)} Mio (processus principal), CPU ${(used.user / 1e6).toFixed(1)} s, DOCX ${(statSync(source).size / 1024 ** 2).toFixed(1)} Mio`,
      );
    }
  }
} finally {
  rmSync(root, { recursive: true, force: true });
}

print();
print(
  failures === 0
    ? 'Résultat : tous les seuils mesurés sont respectés.'
    : `Résultat : ${String(failures)} seuil(s) non respecté(s).`,
);
const evidence = fileURLToPath(new URL('../fixtures/evidence/', import.meta.url));
mkdirSync(evidence, { recursive: true });
const file = join(evidence, `bench-${new Date().toISOString().replace(/[:.]/gu, '-')}.json`);
writeFileSync(
  file,
  `${JSON.stringify({ small: SMALL, machine: { platform: platform(), release: release(), cpus: cpus().length, memory: totalmem(), node: process.version }, rows }, null, 2)}\n`,
);
print(`Rapport : ${file}`);
process.exitCode = failures === 0 || SMALL ? 0 : 1;
