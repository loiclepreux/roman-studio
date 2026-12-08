/**
 * Campagne de performance POC-01B — PERF-001 à PERF-006 (TEST-255 à 260),
 * annulation TEST-261.
 *
 * Usage :
 *   pnpm --filter @roman-studio/poc-01b-docx-export bench         (protocole)
 *   pnpm --filter @roman-studio/poc-01b-docx-export bench:small   (essai rapide, non probant)
 *
 * Mesure (§ 21) : horloge monotone, de la préparation à la publication
 * validée, hors attente humaine et hors ouverture Word. 10 mesures à
 * froid (processus neuf) et 10 à chaud (même processus) par palier.
 * Résultats transmissibles (comptages et durées seulement) dans
 * fixtures/evidence/ (exclu de Git).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, platform, release, tmpdir, totalmem } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { NativeBuilder } from '../fixtures/generators/native.ts';
import { isExportError } from '../src/errors.ts';
import { confirmExport, prepareExport } from '../src/service.ts';
import type { SourceDocument } from '../src/source.ts';

const SMALL = process.argv.includes('--small');
const ONE = process.argv.indexOf('--one');
const SELF = fileURLToPath(import.meta.url);
const fs = new NodeFileSystem();

function print(line = ''): void {
  process.stdout.write(`${line}\n`);
}

/** Roman fictif de `words` mots : chapitres de 2 500 mots, scènes de 500, paragraphes de 50. */
export function novelOfWords(words: number, seed = 2601): SourceDocument {
  const builder = new NativeBuilder(seed, `Roman de ${String(words)} mots`);
  let remaining = words;
  let chapter = 0;
  while (remaining > 0) {
    chapter += 1;
    builder.chapter(`Chapitre ${String(chapter)}`);
    remaining -= 2;
    for (let scene = 0; scene < 5 && remaining > 0; scene += 1) {
      if (scene > 0) builder.newScene();
      for (let paragraph = 0; paragraph < 10 && remaining > 0; paragraph += 1) {
        const count = Math.min(50, remaining);
        builder.paragraph(builder.text.words(count));
        remaining -= count;
      }
    }
  }
  return builder.build('PERF').source;
}

interface Station {
  root: string;
  workspace: string;
  output: string;
  runtime: string;
}

function station(root: string): Station {
  const workspace = join(root, 'espace');
  const output = join(root, 'sorties');
  const runtime = join(root, 'runtime');
  for (const directory of [workspace, output, runtime]) mkdirSync(directory, { recursive: true });
  return { root, workspace, output, runtime };
}

let sequence = 0;

/** De la préparation à la publication validée (confirmation immédiate). */
async function measure(place: Station, document: unknown): Promise<number> {
  sequence += 1;
  const name = `mesure-${String(process.pid)}-${String(sequence)}.docx`;
  const start = performance.now();
  const prepared = await prepareExport({
    fs,
    runtime: place.runtime,
    workspace: place.workspace,
    allowedRoots: [place.output],
    source: { document },
    destination: { directory: place.output, name },
  });
  await confirmExport({
    fs,
    runtime: place.runtime,
    workspace: place.workspace,
    allowedRoots: [place.output],
    exportId: prepared.exportId,
    token: prepared.report.confirmationToken,
  });
  const ms = performance.now() - start;
  rmSync(join(place.output, name), { force: true });
  return ms;
}

// Mode enfant : une mesure à froid dans un processus neuf.
if (ONE >= 0) {
  const sourceFile = process.argv[ONE + 1] ?? '';
  const root = process.argv[ONE + 2] ?? '';
  const ms = await measure(station(root), JSON.parse(readFileSync(sourceFile, 'utf8')) as unknown);
  process.stdout.write(JSON.stringify({ ms }));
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
  ['PERF-001', 1_000, 2],
  ['PERF-002', 10_000, 5],
  ['PERF-003', 25_000, 10],
  ['PERF-004', 50_000, 15],
  ['PERF-005', 100_000, 30],
  ['PERF-006', 250_000, 90],
];

const root = mkdtempSync(join(tmpdir(), 'rs-poc01b-bench-'));
const place = station(root);
const runs = SMALL ? 2 : 10;
const rows: Record<string, unknown>[] = [];
let failures = 0;

print(
  `POC-01B — mesures ${SMALL ? '(réduites, non probantes)' : '(protocole : 10 à froid + 10 à chaud par palier)'}`,
);
print(
  `Machine : ${platform()} ${release()}, ${String(cpus().length)} cœurs, ${(totalmem() / 1024 ** 3).toFixed(1)} Gio, Node ${process.version}`,
);
print();

try {
  for (const [variant, words, threshold] of SMALL ? SIZES.slice(0, 3) : SIZES) {
    const document = novelOfWords(words);
    const sourceFile = join(root, `source-${String(words)}.json`);
    writeFileSync(sourceFile, JSON.stringify(document));

    const cold: number[] = [];
    for (let run = 0; run < runs; run += 1) {
      const child = spawnSync(
        process.execPath,
        ['--experimental-strip-types', '--no-warnings', SELF, '--one', sourceFile, root],
        { encoding: 'utf8', maxBuffer: 1 << 20 },
      );
      if (child.status !== 0)
        throw new Error(`Mesure à froid impossible : ${child.stderr.slice(0, 400)}`);
      cold.push((JSON.parse(child.stdout) as { ms: number }).ms);
    }
    const warm: number[] = [];
    let peak = 0;
    for (let run = 0; run < runs; run += 1) {
      warm.push(await measure(place, document));
      peak = Math.max(peak, process.memoryUsage().rss);
    }
    const all = [...cold, ...warm];
    const max = Math.max(...all);
    const conform = max <= threshold * 1000;
    if (!conform) failures += 1;
    rows.push({
      variant,
      words,
      threshold,
      cold,
      warm,
      min: Math.min(...all),
      medianCold: median(cold),
      medianWarm: median(warm),
      max,
      peakRss: peak,
      conform,
    });
    print(
      `${variant} ${String(words).padStart(7)} mots  froid ${seconds(median(cold)).padStart(8)}  chaud ${seconds(median(warm)).padStart(8)}  max ${seconds(max).padStart(8)}  seuil ${String(threshold)} s  ${conform ? 'conforme' : 'NON CONFORME'}`,
    );
  }

  // TEST-261 : annulation effective en 2 s maximum hors phase critique.
  const big = novelOfWords(SMALL ? 25_000 : 250_000, 2602);
  const delays: number[] = [];
  for (let run = 0; run < (SMALL ? 2 : 10); run += 1) {
    const name = `annulation-${String(run)}.docx`;
    const prepared = await prepareExport({
      fs,
      runtime: place.runtime,
      workspace: place.workspace,
      allowedRoots: [place.output],
      source: { document: big },
      destination: { directory: place.output, name },
    });
    const controller = new AbortController();
    let requested = 0;
    const outcome = await confirmExport({
      fs,
      runtime: place.runtime,
      workspace: place.workspace,
      allowedRoots: [place.output],
      exportId: prepared.exportId,
      token: prepared.report.confirmationToken,
      signal: controller.signal,
      onState: (state) => {
        if (state === 'GENERATING') {
          requested = performance.now();
          controller.abort();
        }
      },
    }).then(
      () => 'terminée',
      (error: unknown) => (isExportError(error) ? error.code : 'erreur'),
    );
    delays.push(performance.now() - requested);
    if (outcome !== 'CANCELLED') failures += 1;
  }
  const cancelMax = Math.max(...delays);
  if (cancelMax > 2000) failures += 1;
  rows.push({ variant: 'TEST-261', delays, max: cancelMax, conform: cancelMax <= 2000 });
  print(
    `TEST-261 annulation pendant la génération : max ${seconds(cancelMax)} (seuil 2 s) ${cancelMax <= 2000 ? 'conforme' : 'NON CONFORME'}`,
  );

  const evidence = join(fileURLToPath(new URL('..', import.meta.url)), 'fixtures', 'evidence');
  mkdirSync(evidence, { recursive: true });
  const file = join(evidence, `perf-${SMALL ? 'reduit' : 'protocole'}-${platform()}.json`);
  writeFileSync(
    file,
    `${JSON.stringify({ machine: { platform: platform(), release: release(), cpus: cpus().length, memoryGiB: Math.round(totalmem() / 1024 ** 3), node: process.version }, small: SMALL, rows }, null, 2)}\n`,
  );
  print();
  print(
    failures === 0
      ? 'Résultat : toutes les mesures sont conformes.'
      : `Résultat : ${String(failures)} mesure(s) non conforme(s).`,
  );
  print(`Preuves : fixtures/evidence/${file.split(/[\\/]/u).at(-1) ?? ''}`);
} finally {
  rmSync(root, { recursive: true, force: true });
}
process.exit(failures === 0 ? 0 : 1);
