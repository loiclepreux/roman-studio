import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import { EXPORT_POINTS, type ExportPoint } from '../src/faults.ts';
import { NodeExportFileSystem } from '../src/fileSystem.ts';
import { recoverExports } from '../src/publish.ts';
import { folders, type Folders } from './fixtures/folders.ts';

/**
 * CA-064.04, coupures : le processus qui exporte est réellement tué, à
 * chaque étape puis à des instants observés. Après la reprise du démarrage,
 * la destination est soit l'ancien fichier intact, soit le nouveau complet,
 * et il ne reste rien d'autre.
 */

const CHILD = fileURLToPath(new URL('./fixtures/publishChild.ts', import.meta.url));
const SIZE = 3 * 1024 * 1024;
const OLD = Buffer.from('ancien document fictif, à préserver');
const NEW = Buffer.alloc(SIZE, 0x4e);

let place: Folders;

afterEach(() => {
  place.dispose();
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
          destination: place.destination,
          journal: place.journal,
          size: SIZE,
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

async function prepare(replace: boolean) {
  place = folders();

  if (!replace) return null;

  writeFileSync(place.destination, OLD);
  return new NodeExportFileSystem().fingerprint(place.destination);
}

/** Avant comme après la reprise : jamais un document partiel sous le nom final. */
function destinationIsWhole(replace: boolean): 'old' | 'new' | 'none' {
  // L'ancien fichier reste visible sous son nom tout au long du remplacement.
  if (!existsSync(place.destination)) {
    expect(replace).toBe(false);
    return 'none';
  }

  const content = readFileSync(place.destination);

  if (content.equals(NEW)) return 'new';
  expect(content.equals(OLD)).toBe(true);
  return 'old';
}

async function recoverAndCheck(replace: boolean) {
  destinationIsWhole(replace);
  await recoverExports(new NodeExportFileSystem(), place.journal);

  const state = destinationIsWhole(replace);
  expect(place.listing()).toEqual(state === 'none' ? [] : ['Roman fictif.docx']);
  expect(existsSync(place.journal) ? readdirSync(place.journal) : []).toEqual([]);

  // Une seconde reprise ne change plus rien.
  await recoverExports(new NodeExportFileSystem(), place.journal);
  expect(destinationIsWhole(replace)).toBe(state);
  return state;
}

describe.each([
  { replace: false, label: 'nouveau fichier' },
  { replace: true, label: 'remplacement accordé' },
])('Coupures, $label (CA-064.04)', ({ replace }) => {
  const points = EXPORT_POINTS.filter(
    (point) => replace || (point !== 'export:aside' && point !== 'export:cleanup'),
  );

  it.each(points)('coupure à %s', { timeout: 30_000 }, async (point: ExportPoint) => {
    const expected = await prepare(replace);
    const run = await runChild({ replace, expected, crashAt: point });

    expect(killed(run), run.stderr).toBe(true);

    const state = await recoverAndCheck(replace);
    const published = point === 'export:publish' || point === 'export:cleanup';
    expect(state).toBe(published ? 'new' : replace ? 'old' : 'none');
  });

  it('coupure pendant la validation (moment observé)', { timeout: 30_000 }, async () => {
    const expected = await prepare(replace);
    const run = await runChild({ replace, expected, validateDelayMs: 2000 }, () =>
      place.listing().some((name) => name.endsWith('.partial')),
    );

    expect(killed(run), run.stderr).toBe(true);
    expect(await recoverAndCheck(replace)).toBe(replace ? 'old' : 'none');
  });

  it('sans coupure, le nouveau fichier est publié', { timeout: 30_000 }, async () => {
    const expected = await prepare(replace);
    const run = await runChild({ replace, expected });

    expect(run.code, run.stderr).toBe(0);
    expect(await recoverAndCheck(replace)).toBe('new');
  });
});

describe('Coupure pendant la reprise', () => {
  it('une reprise interrompue est reprise sans perte', { timeout: 30_000 }, async () => {
    const expected = await prepare(true);
    await runChild({ replace: true, expected, crashAt: 'export:aside' });
    expect(place.listing()).toContain('Roman fictif.docx.0123abcd.previous');

    // Reprise tuée dans un enfant, juste après la remise en place.
    const recovery = fileURLToPath(new URL('./fixtures/recoverChild.ts', import.meta.url));
    const run = await new Promise<ChildRun>((resolve) => {
      const child = spawn(
        process.execPath,
        ['--experimental-strip-types', '--no-warnings', recovery, place.journal],
        { stdio: ['ignore', 'ignore', 'pipe'] },
      );
      let stderr = '';
      child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
      child.on('exit', (code, signal) => resolve({ code, signal, stderr }));
    });

    expect(killed(run), run.stderr).toBe(true);
    expect(await recoverAndCheck(true)).toBe('old');
  });
});
