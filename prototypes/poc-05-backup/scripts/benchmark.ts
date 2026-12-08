/**
 * CAMP-012 — Mesures de performance POC-05 (CRIT-147 à CRIT-158).
 *
 * Usage :
 *   pnpm --filter @roman-studio/poc-05-backup bench            (volumes complets)
 *   pnpm --filter @roman-studio/poc-05-backup bench:small      (essai rapide)
 *   ... bench --profiles=minimal,standard                      (sélection)
 *
 * Corpus fictifs déterministes : 002 (minimal), 003 (standard),
 * 004 (illustré), 017 (volumineux, 5 000 ressources, 5 Go).
 * Espace temporaire nécessaire pour le corpus volumineux : environ 15 Go.
 * Le résultat est écrit dans fixtures/evidence/ (exclu de Git).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, platform, release, tmpdir, totalmem } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

import {
  generateWorkspace,
  PROFILES,
  type ProfileName,
} from '../fixtures/generators/workspaceCorpus.ts';
import { validateArchive } from '../src/archive/validator.ts';
import { createBackup } from '../src/backupService.ts';
import { DEFAULT_LIMITS } from '../src/config.ts';
import { NodeFileSystem } from '../src/fileSystem.ts';
import { restoreBackup } from '../src/restoreService.ts';

const SMALL = process.argv.includes('--small');
const SEED = 20261208;
const selected = process.argv
  .find((argument) => argument.startsWith('--profiles='))
  ?.slice('--profiles='.length)
  .split(',');

interface Target {
  profile: ProfileName;
  runs: number;
  backup: [string, number];
  restore: [string, number];
  verify?: [string, number];
}

/** Seuils du protocole (§ 15, CRIT-147 à CRIT-157), en secondes. */
const TARGETS: Target[] = [
  { profile: 'minimal', runs: 10, backup: ['CRIT-147', 5], restore: ['CRIT-148', 5] },
  {
    profile: 'standard',
    runs: 5,
    backup: ['CRIT-149', 15],
    restore: ['CRIT-150', 15],
    verify: ['CRIT-151', 10],
  },
  {
    profile: 'illustrated',
    runs: 3,
    backup: ['CRIT-152', 60],
    restore: ['CRIT-153', 60],
    verify: ['CRIT-154', 30],
  },
  {
    profile: 'large',
    runs: 1,
    backup: ['CRIT-155', 600],
    restore: ['CRIT-156', 600],
    verify: ['CRIT-157', 300],
  },
];

function print(line = ''): void {
  process.stdout.write(`${line}\n`);
}

function median(values: readonly number[]): number {
  const sorted = [...values].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2
    ? (sorted[middle] ?? 0)
    : ((sorted[middle - 1] ?? 0) + (sorted[middle] ?? 0)) / 2;
}

function seconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(2)} s`;
}

function mebibytes(bytes: number): string {
  return `${(bytes / 1024 ** 2).toFixed(1)} Mio`;
}

async function timed<T>(operation: () => Promise<T>): Promise<[T, number]> {
  const start = performance.now();
  const value = await operation();
  return [value, performance.now() - start];
}

interface Row {
  criterion: string;
  profile: string;
  operation: string;
  runs: number;
  medianMs: number;
  maxMs: number;
  thresholdS: number;
  conform: boolean;
}

const fs = new NodeFileSystem();
const rows: Row[] = [];
const sizes: {
  criterion: string;
  profile: string;
  sourceBytes: number;
  archiveBytes: number;
  ratio: number;
}[] = [];

print(`POC-05 — mesures ${SMALL ? '(réduites, non probantes)' : '(volumes du protocole)'}`);
print(
  `Machine : ${platform()} ${release()}, ${String(cpus().length)} cœurs, ${mebibytes(totalmem())} de mémoire`,
);
print(`Node ${process.version}`);
print();

for (const target of TARGETS) {
  if (selected && !selected.includes(target.profile)) {
    continue;
  }

  const root = mkdtempSync(join(tmpdir(), 'rs-poc05-bench-'));
  const workspace = join(root, 'active');
  const backups = join(root, 'backups');
  const runtime = join(root, 'runtime');
  mkdirSync(backups);
  mkdirSync(runtime);
  const runs = SMALL ? Math.min(target.runs, 2) : target.runs;

  try {
    const [, generation] = await timed(() =>
      generateWorkspace(fs, workspace, target.profile, {
        seed: SEED,
        assetScale: SMALL ? 0.05 : 1,
        structureScale: SMALL ? 0.3 : 1,
      }),
    );
    print(
      `${PROFILES[target.profile].name} (${target.profile}) — corpus généré en ${seconds(generation)}`,
    );

    const backupTimes: number[] = [];
    const verifyTimes: number[] = [];
    const restoreTimes: number[] = [];

    for (let run = 0; run < runs; run += 1) {
      const [result, backupMs] = await timed(() =>
        createBackup({
          fs,
          workspace,
          destination: backups,
          runtime,
          allowedRoots: [root],
          retention: { daily: 1, weekly: 0, monthly: 0 },
        }),
      );
      backupTimes.push(backupMs);

      if (run === 0) {
        sizes.push({
          criterion: 'CRIT-158',
          profile: target.profile,
          sourceBytes: result.sourceBytes,
          archiveBytes: result.archiveBytes,
          ratio: result.archiveBytes / Math.max(1, result.sourceBytes),
        });
      }

      if (target.verify) {
        const scratch = join(runtime, `verify-${String(run)}`);
        mkdirSync(scratch);
        const [, verifyMs] = await timed(() =>
          validateArchive(fs, result.archivePath, { limits: DEFAULT_LIMITS, scratch }),
        );
        verifyTimes.push(verifyMs);
        rmSync(scratch, { recursive: true, force: true });
      }

      const restored = join(root, `restored-${String(run)}`);
      const [, restoreMs] = await timed(() =>
        restoreBackup({
          fs,
          archive: result.archivePath,
          workspace: restored,
          runtime,
          allowedRoots: [root],
        }),
      );
      restoreTimes.push(restoreMs);
      rmSync(restored, { recursive: true, force: true });
      rmSync(join(runtime, 'recovery'), { recursive: true, force: true });
    }

    const record = (
      criterion: string,
      operation: string,
      times: number[],
      thresholdS: number,
    ): void => {
      const row: Row = {
        criterion,
        profile: target.profile,
        operation,
        runs: times.length,
        medianMs: median(times),
        maxMs: Math.max(...times),
        thresholdS,
        conform: Math.max(...times) <= thresholdS * 1000,
      };
      rows.push(row);
      print(
        `  ${criterion} ${operation.padEnd(12)} médiane ${seconds(row.medianMs).padStart(9)}  max ${seconds(row.maxMs).padStart(9)}  seuil ${String(thresholdS)} s  ${row.conform ? 'conforme' : 'NON CONFORME'}`,
      );
    };

    record(target.backup[0], 'sauvegarde', backupTimes, target.backup[1]);
    if (target.verify) {
      record(target.verify[0], 'vérification', verifyTimes, target.verify[1]);
    }
    record(target.restore[0], 'restauration', restoreTimes, target.restore[1]);

    const size = sizes.at(-1);
    if (size) {
      print(
        `  CRIT-158 taille      source ${mebibytes(size.sourceBytes)}  archive ${mebibytes(size.archiveBytes)}  (${(size.ratio * 100).toFixed(1)} %)`,
      );
    }
    print();
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const failures = rows.filter((row) => !row.conform);
print(
  failures.length === 0
    ? 'Résultat : tous les seuils mesurés sont respectés.'
    : `Résultat : ${String(failures.length)} seuil(s) dépassé(s).`,
);

const evidence = fileURLToPath(new URL('../fixtures/evidence/', import.meta.url));
mkdirSync(evidence, { recursive: true });
const file = join(evidence, `bench-${new Date().toISOString().replace(/[:.]/gu, '-')}.json`);
writeFileSync(
  file,
  `${JSON.stringify(
    {
      small: SMALL,
      seed: SEED,
      machine: {
        platform: platform(),
        release: release(),
        cpus: cpus().length,
        memory: totalmem(),
        node: process.version,
      },
      rows,
      sizes,
    },
    null,
    2,
  )}\n`,
);
print(`Rapport : ${file}`);
process.exitCode = failures.length === 0 || SMALL ? 0 : 1;
