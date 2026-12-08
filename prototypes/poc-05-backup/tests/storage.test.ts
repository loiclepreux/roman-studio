/**
 * CORPUS-014 — Erreurs de stockage (10 types × 10), CRIT-093 à CRIT-104,
 * et destinations (CRIT-031 à CRIT-038), annulation (CRIT-161).
 *
 * Chaque erreur doit : produire une erreur typée (jamais silencieuse), ne
 * jamais modifier la source ni l'espace actif, ne laisser aucune archive
 * incomplète ou invalide publiée.
 */
import { mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, test } from 'vitest';

import { createBackup } from '../src/backupService.ts';
import { isBackupError, type BackupErrorCode } from '../src/errors.ts';
import { FaultyFileSystem, type FaultRule } from '../src/fileSystem.ts';
import { recoverOperations } from '../src/recovery.ts';
import { DEFAULT_RETENTION } from '../src/retention.ts';
import { restoreBackup } from '../src/restoreService.ts';
import {
  backupOf,
  fingerprint,
  listFiles,
  seed,
  TEST_LIMITS,
  withSandbox,
  type Sandbox,
} from './helpers.ts';

const REPETITIONS = 10;

interface Scenario {
  label: string;
  operation: 'backup' | 'restore';
  expected: BackupErrorCode[];
  rules?: FaultRule[];
  prepare?: (sandbox: Sandbox, faulty: FaultyFileSystem) => void;
  /** Appelé pendant l'opération (suppression de destination, annulation). */
  during?: (sandbox: Sandbox, percent: number) => void;
  abort?: boolean;
}

const SCENARIOS: Scenario[] = [
  {
    label: 'Espace disque insuffisant (contrôle préalable)',
    operation: 'backup',
    expected: ['NO_SPACE'],
    prepare: (_sandbox, faulty) => {
      faulty.simulatedAvailableBytes = 1000;
    },
  },
  {
    label: 'Disque plein pendant l’écriture',
    operation: 'backup',
    expected: ['NO_SPACE'],
    rules: [{ operation: 'write', match: /\.partial$/u, code: 'ENOSPC', afterBytes: 20_000 }],
  },
  {
    label: 'Erreur d’écriture',
    operation: 'backup',
    expected: ['IO_ERROR'],
    rules: [{ operation: 'write', match: /\.partial$/u, code: 'EIO', afterBytes: 5_000 }],
  },
  {
    label: 'Erreur de lecture d’une ressource',
    operation: 'backup',
    expected: ['IO_ERROR'],
    rules: [{ operation: 'read', match: /assets[\\/]/u, code: 'EIO', afterBytes: 1_000 }],
  },
  {
    label: 'Erreur de lecture de l’archive à restaurer',
    operation: 'restore',
    expected: ['IO_ERROR', 'INVALID_ARCHIVE'],
    rules: [{ operation: 'read', match: /\.rsbackup$/u, code: 'EIO' }],
  },
  {
    label: 'Destination inaccessible',
    operation: 'backup',
    expected: ['DESTINATION_UNAVAILABLE'],
    prepare: (sandbox) => rmSync(sandbox.backups, { recursive: true, force: true }),
  },
  {
    label: 'Destination supprimée pendant la sauvegarde',
    operation: 'backup',
    expected: ['DESTINATION_UNAVAILABLE', 'IO_ERROR'],
    during: (sandbox, percent) => {
      if (percent >= 60) {
        rmSync(sandbox.backups, { recursive: true, force: true });
      }
    },
  },
  {
    label: 'Permissions insuffisantes sur la destination',
    operation: 'backup',
    expected: ['PERMISSION'],
    rules: [{ operation: 'access', code: 'EACCES' }],
  },
  {
    label: 'Permissions insuffisantes pour l’espace isolé de restauration',
    operation: 'restore',
    expected: ['PERMISSION'],
    rules: [{ operation: 'mkdir', match: /staging/u, code: 'EACCES' }],
  },
  {
    label: 'Base verrouillée',
    operation: 'backup',
    expected: ['LOCKED'],
    rules: [{ operation: 'sqlite', code: 'EBUSY' }],
  },
  {
    label: 'Espace actif verrouillé au moment de la bascule',
    operation: 'restore',
    expected: ['LOCKED'],
    rules: [{ operation: 'rename', match: /active$/u, code: 'EBUSY', times: 1 }],
  },
  {
    label: 'Échec du renommage de publication',
    operation: 'backup',
    expected: ['PERMISSION'],
    rules: [{ operation: 'rename', match: /\.partial$/u, code: 'EPERM' }],
  },
  {
    label: 'Annulation pendant la compression',
    operation: 'backup',
    expected: ['CANCELLED'],
    abort: true,
  },
  {
    label: 'Annulation pendant l’extraction',
    operation: 'restore',
    expected: ['CANCELLED'],
    abort: true,
  },
];

async function runScenario(
  sandbox: Sandbox,
  scenario: Scenario,
  archive: string,
): Promise<{ error: unknown; ms: number }> {
  const faulty = new FaultyFileSystem(scenario.rules ?? []);
  scenario.prepare?.(sandbox, faulty);
  const controller = new AbortController();
  let abortedAt = 0;

  const onProgress = (event: { percent: number }): void => {
    scenario.during?.(sandbox, event.percent);

    if (scenario.abort && event.percent >= 15 && !controller.signal.aborted) {
      abortedAt = performance.now();
      controller.abort();
    }
  };

  try {
    if (scenario.operation === 'backup') {
      await createBackup({
        fs: faulty,
        workspace: sandbox.workspace,
        destination: sandbox.backups,
        runtime: sandbox.runtime,
        allowedRoots: [sandbox.root],
        limits: TEST_LIMITS,
        onProgress,
        control: { signal: controller.signal },
      });
    } else {
      await restoreBackup({
        fs: faulty,
        archive,
        workspace: sandbox.workspace,
        runtime: sandbox.runtime,
        allowedRoots: [sandbox.root],
        limits: TEST_LIMITS,
        onProgress,
        control: { signal: controller.signal },
      });
    }
    return { error: null, ms: 0 };
  } catch (error) {
    return { error, ms: abortedAt ? performance.now() - abortedAt : 0 };
  }
}

describe('CORPUS-014 — erreurs de stockage', () => {
  test.concurrent.each(SCENARIOS.map((scenario) => [scenario.label, scenario] as const))(
    '%s : 10/10 erreurs maîtrisées',
    async (_label, scenario) => {
      await withSandbox(async (sandbox) => {
        await seed(sandbox, 'standard', 0.01, 0.2);
        const reference = await backupOf(sandbox);
        const archive = join(sandbox.root, 'reference.rsbackup');
        const { copyFileSync } = await import('node:fs');
        copyFileSync(reference.archivePath, archive);
        const source = fingerprint(sandbox.workspace);
        const existing = listFiles(sandbox.backups);

        for (let run = 0; run < REPETITIONS; run += 1) {
          mkdirSync(sandbox.backups, { recursive: true });
          const { error, ms } = await runScenario(sandbox, scenario, archive);

          // Erreur typée, jamais silencieuse (CRIT-103).
          expect(isBackupError(error), `erreur typée attendue : ${String(error)}`).toBe(true);
          expect(scenario.expected).toContain((error as { code: BackupErrorCode }).code);

          // Annulation rapide hors phase critique (CRIT-161 : 5 s).
          expect(ms).toBeLessThan(5000);

          // Source et espace actif intacts (CRIT-104, CRIT-051).
          expect(fingerprint(sandbox.workspace)).toEqual(source);

          // Aucune archive incomplète ou supplémentaire publiée.
          if (
            scenario.label.startsWith('Destination supprimée') ||
            scenario.label.startsWith('Destination inaccessible')
          ) {
            expect(listFiles(sandbox.backups).every((name) => existing.includes(name))).toBe(true);
          } else {
            expect(listFiles(sandbox.backups)).toEqual(existing);
          }

          await recoverOperations(sandbox.fs, sandbox.runtime);
          expect(listFiles(join(sandbox.runtime, 'staging'))).toEqual([]);
          expect(listFiles(join(sandbox.runtime, 'operations'))).toEqual([]);
          expect(listFiles(sandbox.workspace)).not.toContain('.capture.lock');
        }
      });
    },
    300000,
  );

  test('Échec de suppression au nettoyage : sauvegarde valide, nettoyage repris (10/10)', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');

      for (let run = 0; run < REPETITIONS; run += 1) {
        const faulty = new FaultyFileSystem([
          { operation: 'rm', match: /staging/u, code: 'EPERM', times: 1 },
        ]);
        const result = await createBackup({
          fs: faulty,
          workspace: sandbox.workspace,
          destination: sandbox.backups,
          runtime: sandbox.runtime,
          allowedRoots: [sandbox.root],
          limits: TEST_LIMITS,
        });

        expect(result.cleanupPending).toBe(true);
        expect(listFiles(sandbox.backups)).toContain(result.archivePath.split(/[\\/]/u).at(-1));

        const reports = await recoverOperations(sandbox.fs, sandbox.runtime);
        expect(reports.map((report) => report.outcome)).toEqual(['kept-published']);
        expect(listFiles(join(sandbox.runtime, 'staging'))).toEqual([]);
      }
    });
  });

  test('Échec de suppression pendant la rotation : sauvegarde valide, aucune autre perte (10/10)', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');
      // Archives anciennes à faire tourner.
      for (let index = 0; index < 3; index += 1) {
        await backupOf(sandbox);
      }

      for (let run = 0; run < REPETITIONS; run += 1) {
        const before = listFiles(sandbox.backups);
        const faulty = new FaultyFileSystem([{ operation: 'unlink', code: 'EPERM' }]);
        const result = await createBackup({
          fs: faulty,
          workspace: sandbox.workspace,
          destination: sandbox.backups,
          runtime: sandbox.runtime,
          allowedRoots: [sandbox.root],
          limits: TEST_LIMITS,
          retention: { daily: 1, weekly: 0, monthly: 0 },
        });

        expect(result.rotationError).toBe('PERMISSION');
        expect(before.every((name) => listFiles(sandbox.backups).includes(name))).toBe(true);
      }

      // Sans erreur, la rotation reprend normalement.
      const result = await backupOf(sandbox, { retention: DEFAULT_RETENTION });
      expect(result.rotationError).toBeUndefined();
    });
  });
});

describe('Destinations (CRIT-031 à CRIT-038)', () => {
  test('Destination hors des emplacements autorisés refusée, rien n’est écrit', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');
      const { mkdtempSync } = await import('node:fs');
      const { tmpdir } = await import('node:os');
      const outside = mkdtempSync(join(tmpdir(), 'rs-poc05-dest-'));

      try {
        const error = await backupOf(sandbox, { destination: outside }).catch(
          (caught: unknown) => caught,
        );
        expect(isBackupError(error, 'DESTINATION_FORBIDDEN')).toBe(true);
        expect(listFiles(outside)).toEqual([]);
      } finally {
        rmSync(outside, { recursive: true, force: true });
      }
    });
  });

  test('Destination dans l’espace sauvegardé refusée', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');
      const inside = join(sandbox.workspace, 'metadata');
      const error = await backupOf(sandbox, { destination: inside }).catch(
        (caught: unknown) => caught,
      );
      expect(isBackupError(error, 'DESTINATION_FORBIDDEN')).toBe(true);
    });
  });

  test('Stockage externe simulé (autre racine autorisée)', async () => {
    await withSandbox(async (sandbox) => {
      await seed(sandbox, 'minimal');
      const external = join(sandbox.root, 'disque-externe', 'Roman Studio');
      mkdirSync(external, { recursive: true });
      const result = await backupOf(sandbox, { destination: external });
      expect(listFiles(external)).toContain(result.archivePath.split(/[\\/]/u).at(-1));
    });
  });
});
