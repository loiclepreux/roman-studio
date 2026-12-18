import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { BACKUP_POINTS, COPY_POINTS, type InterruptionPoint } from '../src/faults.ts';
import { recoverBackups } from '../src/recovery.ts';
import { fictiveWorkspace, type FictiveWorkspace } from './fixtures/workspace.ts';
import { backupOf, list, matchesChecksum, published, trialRestore } from './helpers.ts';

/**
 * Coupures (L08.03, repris du POC-05) : le processus qui sauvegarde est
 * réellement tué, à chaque étape puis à des instants quelconques. Après la
 * reprise du démarrage : jamais d'archive abîmée publiée, aucun reste, et
 * la sauvegarde précédente est intacte.
 */

const CHILD = fileURLToPath(new URL('./fixtures/backupChild.ts', import.meta.url));

let workspace: FictiveWorkspace;

afterEach(() => {
  workspace.dispose();
});

interface ChildRun {
  readonly code: number | null;
  readonly signal: NodeJS.Signals | null;
  readonly stderr: string;
}

function runChild(
  description: Record<string, unknown>,
  killWhen?: () => boolean,
): Promise<ChildRun> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [
        '--experimental-strip-types',
        '--no-warnings',
        CHILD,
        JSON.stringify({
          layout: workspace.layout,
          destination: workspace.destination,
          runtime: workspace.runtime,
          ...description,
        }),
      ],
      { stdio: ['ignore', 'ignore', 'pipe'] },
    );
    let stderr = '';
    child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
    child.on('error', reject);
    let watch: NodeJS.Timeout | undefined;
    child.on('exit', (code, signal) => {
      clearInterval(watch);
      resolve({ code, signal, stderr });
    });

    // Coupure dès que le moment observé est atteint.
    if (killWhen !== undefined) {
      watch = setInterval(() => {
        if (killWhen()) {
          clearInterval(watch);
          child.kill('SIGKILL');
        }
      }, 2);
    }
  });
}

/** Arrêt brutal : SIGKILL (Unix) ou code 1 (Windows). */
const killed = (run: ChildRun) => run.signal === 'SIGKILL' || run.code === 1;

async function withPrevious() {
  workspace = await fictiveWorkspace({ imageBytes: 4 * 1024 * 1024 });
  // Sauvegarde de la veille : la rotation la garde (une par jour).
  const previous = await backupOf(workspace, {
    trigger: 'daily',
    now: () => new Date(Date.now() - 24 * 60 * 60 * 1000),
  });
  const bytes = readFileSync(previous.archivePath);
  await workspace.edit('Texte écrit après la première sauvegarde.');
  return { name: previous.name, bytes };
}

/** Avant la reprise : toute archive publiée (avec empreinte) est exacte. */
function expectNoDamagedPublished() {
  for (const name of published(workspace.destination)) {
    expect(matchesChecksum(workspace.destination, name)).toBe(true);
  }
}

/** Après la reprise : ni archive provisoire, ni empreinte orpheline, ni copie, ni opération. */
function expectClean() {
  const names = list(workspace.destination);
  expect(names.filter((name) => name.endsWith('.partial'))).toEqual([]);
  for (const name of names.filter((entry) => entry.endsWith('.sha256'))) {
    expect(names).toContain(name.slice(0, -'.sha256'.length));
  }
  expect(names.filter((name) => name.endsWith('.rsbackup'))).toEqual(
    published(workspace.destination),
  );
  expect(list(join(workspace.runtime, 'staging'))).toEqual([]);
  expect(list(join(workspace.runtime, 'operations'))).toEqual([]);
}

/** Points après lesquels l'archive est déjà publiée. */
const AFTER_PUBLICATION: readonly InterruptionPoint[] = ['backup:rotate', 'backup:cleanup'];

describe('Coupure à chaque étape de la sauvegarde', () => {
  for (const point of BACKUP_POINTS) {
    it(`coupure à « ${point} »`, async () => {
      const previous = await withPrevious();

      const run = await runChild({ crashAt: point });
      expect(run.stderr).toBe('');
      expect(killed(run)).toBe(true);
      expectNoDamagedPublished();

      const report = await recoverBackups({
        runtime: workspace.runtime,
        destinations: [workspace.destination],
      });
      expectClean();

      // La sauvegarde précédente est intacte.
      expect(readFileSync(join(workspace.destination, previous.name)).equals(previous.bytes)).toBe(
        true,
      );
      expect(matchesChecksum(workspace.destination, previous.name)).toBe(true);

      const archives = published(workspace.destination);

      if (AFTER_PUBLICATION.includes(point)) {
        // Publiée avant la coupure : gardée, et restaurable.
        expect(report.kept).toBe(1);
        const latest = archives.find((name) => name !== previous.name) ?? '';
        const restored = await trialRestore(join(workspace.destination, latest));
        expect(restored.text).toBe('Texte écrit après la première sauvegarde.');
      } else {
        expect(archives).toEqual([previous.name]);
      }

      // Une nouvelle sauvegarde fonctionne normalement après la reprise.
      const next = await backupOf(workspace, { retention: null });
      expect(matchesChecksum(workspace.destination, next.name)).toBe(true);
    }, 60_000);
  }

  it('coupure pendant la reprise elle-même, puis reprise relancée', async () => {
    const previous = await withPrevious();
    expect(killed(await runChild({ crashAt: 'backup:verify' }))).toBe(true);
    expect(killed(await runChild({ recover: true, crashAt: 'recovery:run' }))).toBe(true);
    expectNoDamagedPublished();

    await recoverBackups({ runtime: workspace.runtime, destinations: [workspace.destination] });
    expectClean();
    expect(published(workspace.destination)).toEqual([previous.name]);
  }, 60_000);
});

describe('Coupure à des instants observés', () => {
  /** Taille du fichier provisoire, ou -1 s'il n'existe pas (ou plus). */
  const partialSize = () => {
    const name = list(workspace.destination).find((entry) => entry.endsWith('.partial'));

    try {
      return name === undefined ? -1 : statSync(join(workspace.destination, name)).size;
    } catch {
      return -1;
    }
  };
  const staging = () => join(workspace.runtime, 'staging');

  const moments: readonly [string, () => boolean][] = [
    ['copie de la base en cours', () => list(staging()).length > 0],
    ['archive provisoire créée', () => partialSize() >= 0],
    ['archive écrite à 1 Mo', () => partialSize() >= 1024 * 1024],
    ['archive écrite à 6 Mo', () => partialSize() >= 6 * 1024 * 1024],
    [
      'relecture en cours',
      () => list(staging()).some((id) => existsSync(join(staging(), id, 'verification'))),
    ],
  ];

  it('processus tué à cinq moments de la sauvegarde', async () => {
    const previous = await withPrevious();
    let interrupted = 0;

    for (const [, reached] of moments) {
      const run = await runChild({}, reached);
      expect(run.stderr).toBe('');
      expect(killed(run) || run.code === 4).toBe(true);
      interrupted += killed(run) ? 1 : 0;
      expectNoDamagedPublished();

      await recoverBackups({ runtime: workspace.runtime, destinations: [workspace.destination] });
      expectClean();
      expect(matchesChecksum(workspace.destination, previous.name)).toBe(true);
      expect(published(workspace.destination)).toContain(previous.name);
    }

    // Les coupures tombent bien pendant la sauvegarde.
    expect(interrupted).toBeGreaterThanOrEqual(3);
  }, 120_000);
});

describe('Coupure pendant la copie vers le second dossier (L08.04)', () => {
  for (const point of COPY_POINTS) {
    it(`coupure à « ${point} » : rien d’abîmé publié, la copie locale intacte`, async () => {
      workspace = await fictiveWorkspace({ imageBytes: 256 * 1024 });
      const local = await backupOf(workspace);
      const localBytes = readFileSync(local.archivePath);
      const folder = join(workspace.root, 'cle-usb');
      mkdirSync(folder, { recursive: true });

      const run = await runChild({
        crashAt: point,
        copy: { archivePath: local.archivePath, name: local.name, folder },
      });
      expect(run.stderr).toBe('');
      expect(killed(run)).toBe(true);
      expect(published(folder)).toEqual([]);

      await recoverBackups({
        runtime: workspace.runtime,
        destinations: [workspace.destination, folder],
      });
      expect(list(folder)).toEqual([]);
      expect(readFileSync(local.archivePath).equals(localBytes)).toBe(true);
      expect(matchesChecksum(workspace.destination, local.name)).toBe(true);
    }, 60_000);
  }
});
