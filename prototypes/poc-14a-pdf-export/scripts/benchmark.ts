/**
 * Campagne de performance POC-14A — PERF-001 à PERF-006, annulation
 * (seuil 2 s), exportation validée de NAT-009 et NAT-010.
 *
 * Usage :
 *   pnpm --filter @roman-studio/poc-14a-pdf-export bench         (protocole)
 *   pnpm --filter @roman-studio/poc-14a-pdf-export bench:small   (essai rapide, non probant)
 *
 * Mesure : horloge monotone, de la préparation à la publication validée
 * (analyse, HTML, rendu Chromium, métadonnées, validation indépendante,
 * publication), hors attente humaine. 10 mesures à froid (processus
 * neuf) et 10 à chaud (même processus) par palier. Seuils approuvés :
 * 2 / 5 / 10 / 15 / 30 / 90 s ; annulation 2 s.
 * Résultats (comptages et durées seulement) dans fixtures/evidence/
 * (exclu de Git).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, platform, release, tmpdir, totalmem } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import type { SourceDocument } from '../../poc-01b-docx-export/src/source.ts';
import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { corpus, NativeBuilder, type NativeDocument } from '../fixtures/generators/pdf.ts';
import { isExportError } from '../src/errors.ts';
import { confirmExport, prepareExport, type CompletedExport } from '../src/service.ts';

const SMALL = process.argv.includes('--small');
/** `--palier PERF-001` … `PERF-006`, `NAT` ou `ANNULATION` : une seule partie de la campagne. */
const PALIER = process.argv.includes('--palier')
  ? (process.argv[process.argv.indexOf('--palier') + 1] ?? '')
  : null;
if (PALIER !== null && !/^(PERF-00[1-6]|NAT|ANNULATION)$/u.test(PALIER))
  throw new Error('Palier attendu : PERF-001 à PERF-006, NAT ou ANNULATION.');
const selected = (part: string): boolean => PALIER === null || PALIER === part;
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

function install(place: Station, document: NativeDocument): void {
  for (const file of document.files) {
    const path = join(place.workspace, file.path);
    mkdirSync(join(path, '..'), { recursive: true });
    writeFileSync(path, file.bytes);
  }
}

let sequence = 0;

/** De la préparation à la publication validée (confirmation immédiate). */
async function measure(
  place: Station,
  document: unknown,
): Promise<{ ms: number; result: CompletedExport }> {
  sequence += 1;
  const name = `mesure-${String(process.pid)}-${String(sequence)}.pdf`;
  const start = performance.now();
  const prepared = await prepareExport({
    fs,
    runtime: place.runtime,
    workspace: place.workspace,
    allowedRoots: [place.output],
    source: { document },
    destination: { directory: place.output, name },
  });
  const result = await confirmExport({
    fs,
    runtime: place.runtime,
    workspace: place.workspace,
    allowedRoots: [place.output],
    exportId: prepared.exportId,
    token: prepared.report.confirmationToken,
    acceptLimitations: true,
  });
  const ms = performance.now() - start;
  rmSync(join(place.output, name), { force: true });
  return { ms, result };
}

// Mode enfant : une mesure à froid dans un processus neuf.
if (ONE >= 0) {
  const sourceFile = process.argv[ONE + 1] ?? '';
  const root = process.argv[ONE + 2] ?? '';
  const { ms } = await measure(
    station(root),
    JSON.parse(readFileSync(sourceFile, 'utf8')) as unknown,
  );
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

const root = mkdtempSync(join(tmpdir(), 'rs-poc14a-bench-'));
const place = station(root);
const runs = SMALL ? 2 : 10;
const rows: Record<string, unknown>[] = [];
let failures = 0;

print(
  `POC-14A — mesures ${SMALL ? '(réduites, non probantes)' : '(protocole : 10 à froid + 10 à chaud par palier)'}`,
);
print(
  `Machine : ${platform()} ${release()}, ${String(cpus().length)} cœurs, ${(totalmem() / 1024 ** 3).toFixed(1)} Gio, Node ${process.version}`,
);
print();

try {
  for (const [variant, words, threshold] of (SMALL ? SIZES.slice(0, 3) : SIZES).filter(([id]) =>
    selected(id),
  )) {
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
        throw new Error(
          `Mesure à froid impossible (code ${String(child.status)}, signal ${String(child.signal)}, erreur ${String(child.error?.message)}) ; sortie : ${child.stdout.slice(0, 200)} ; erreurs : ${child.stderr.slice(0, 400)}`,
        );
      cold.push((JSON.parse(child.stdout) as { ms: number }).ms);
    }
    const warm: number[] = [];
    let peak = 0;
    let last: CompletedExport | null = null;
    for (let run = 0; run < runs; run += 1) {
      const { ms, result } = await measure(place, document);
      warm.push(ms);
      last = result;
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
      pages: last?.pages,
      cold,
      warm,
      min: Math.min(...all),
      medianCold: median(cold),
      medianWarm: median(warm),
      max,
      phases: last?.durations,
      peakRss: peak,
      conform,
    });
    print(
      `${variant} ${String(words).padStart(7)} mots ${String(last?.pages ?? 0).padStart(5)} p.  froid ${seconds(median(cold)).padStart(8)}  chaud ${seconds(median(warm)).padStart(8)}  max ${seconds(max).padStart(8)}  seuil ${String(threshold)} s  ${conform ? 'conforme' : 'NON CONFORME'}`,
    );
    if (last)
      print(
        `           phases (dernière mesure) : rendu ${seconds(last.durations.render)}, validation ${seconds(last.durations.validation)}, total ${seconds(last.durations.total)}`,
      );
  }

  // Fidélité sur les plus grands manuscrits de référence (exportation validée complète).
  for (const id of !selected('NAT') ? [] : SMALL ? ['NAT-007'] : ['NAT-009', 'NAT-010']) {
    const document = corpus(id);
    install(place, document);
    const { ms, result } = await measure(place, document.source);
    const valid =
      result.validation.valid &&
      (result.validation.counts['images'] ?? 0) === document.oracle.images.length;
    if (!valid) failures += 1;
    rows.push({
      variant: id,
      words: document.oracle.words,
      pages: result.pages,
      ms,
      valid,
      findings: result.validation.findings.map((finding) => finding.code),
    });
    print(
      `${id} ${String(document.oracle.words).padStart(7)} mots ${String(result.pages).padStart(5)} p.  ${seconds(ms)}  ${valid ? 'PDF validé' : 'NON VALIDE'}`,
    );
  }

  // Annulation hors phase critique : pendant le rendu et pendant la validation.
  const big = novelOfWords(SMALL ? 25_000 : 250_000, 2602);
  for (const phase of selected('ANNULATION') ? (['GENERATING', 'VALIDATING'] as const) : []) {
    const delays: number[] = [];
    for (let run = 0; run < (SMALL ? 2 : 10); run += 1) {
      const name = `annulation-${phase}-${String(run)}.pdf`;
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
          if (state === phase) {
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
    rows.push({
      variant: `ANNULATION-${phase}`,
      delays,
      max: cancelMax,
      conform: cancelMax <= 2000,
    });
    print(
      `Annulation pendant ${phase === 'GENERATING' ? 'le rendu' : 'la validation'} : max ${seconds(cancelMax)} (seuil 2 s) ${cancelMax <= 2000 ? 'conforme' : 'NON CONFORME'}`,
    );
  }

  const evidence = join(fileURLToPath(new URL('..', import.meta.url)), 'fixtures', 'evidence');
  mkdirSync(evidence, { recursive: true });
  const file = join(
    evidence,
    `perf-${SMALL ? 'reduit' : 'protocole'}-${platform()}${PALIER ? `-${PALIER}` : ''}.json`,
  );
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
