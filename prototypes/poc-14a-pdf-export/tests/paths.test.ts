/**
 * PATH-001 à PATH-020 (numérotation POC-14A) : destination contrôlée.
 * Une destination refusée ne provoque aucune écriture, ni dans le
 * dossier de destination ni dans l'espace d'exécution ; une destination
 * valide est revérifiée avant la publication (PATH-020).
 */
import {
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  renameSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { join, sep } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  FaultyFileSystem,
  NodeFileSystem,
  type FileSystem,
} from '../../poc-05-backup/src/fileSystem.ts';
import { nat001 } from '../fixtures/generators/pdf.ts';
import { MAX_PATH } from '../src/paths.ts';
import { prepareExport } from '../src/service.ts';
import { confirmOn, outputFiles, prepareOn, station } from './campaign.ts';
import { compact, pdfText, withBench, type Bench } from './helpers.ts';

const fs = new NodeFileSystem();
const asRoot = typeof process.getuid === 'function' && process.getuid() === 0;

interface Attempt {
  output: string;
  runtime: string;
  error: { code?: string; details?: string[] } | null;
}

async function attempt(
  bench: Bench,
  directory: (output: string) => string,
  name: string,
  options: { fs?: FileSystem; allowed?: (output: string) => string } = {},
): Promise<Attempt> {
  const output = join(bench.root, 'sorties');
  mkdirSync(output, { recursive: true });
  const runtime = join(bench.root, 'runtime');
  const error = await prepareExport({
    fs: options.fs ?? fs,
    runtime,
    workspace: bench.workspace,
    allowedRoots: [options.allowed ? options.allowed(output) : output],
    source: { document: nat001().source },
    destination: { directory: directory(output), name },
  }).then(
    () => null,
    (caught: unknown) => caught as Attempt['error'],
  );
  return { output, runtime, error };
}

function refused(result: Attempt, rule: string): void {
  expect(result.error).toMatchObject({ details: [rule] });
  expect(
    readdirSync(result.output).filter(
      (name) => name !== 'reel' && name !== 'lien' && name !== 'roman.pdf',
    ),
  ).toEqual([]);
  expect(existsSync(result.runtime)).toBe(false);
}

const NAMES: [string, string, string][] = [
  ['PATH-004', 'nom de fichier vide', ''],
  ['PATH-005', 'nom Windows réservé', 'CON.pdf'],
  ['PATH-006', 'caractère de nom interdit', 'ro<man>.pdf'],
  ['PATH-007', 'extension incorrecte', 'roman.docx'],
  ['PATH-019', 'flux de données alternatif Windows', 'roman.pdf:flux'],
];

describe('Chemins et permissions', () => {
  it('PATH-001 à PATH-003 : destinations locales valides (espaces, accents)', async () => {
    await withBench(async (bench) => {
      for (const directory of ['simple', 'avec des espaces', 'Éléments accentués çà']) {
        const item = station(bench, { name: 'Mon roman été.pdf' });
        const target = join(item.output, directory);
        mkdirSync(target, { recursive: true });
        const prepared = await prepareExport({
          fs,
          runtime: item.runtime,
          workspace: bench.workspace,
          allowedRoots: [item.output],
          source: { document: item.document.source },
          destination: { directory: target, name: 'Mon roman été.pdf' },
        });
        const result = await confirmOn(item, prepared);
        expect(result.path).toBe(join(target, 'Mon roman été.pdf'));
        expect(compact(await pdfText(result.path)).length).toBeGreaterThan(50);
      }
    });
  }, 60_000);

  for (const [rule, label, name] of NAMES) {
    it(`${rule} : ${label}`, async () => {
      await withBench(async (bench) =>
        refused(await attempt(bench, (output) => output, name), rule),
      );
    });
  }

  it('PATH-005 : autres noms réservés (PRN, AUX, NUL, COM1, LPT9)', async () => {
    for (const name of ['prn.pdf', 'Aux.pdf', 'NUL.pdf', 'COM1.pdf', 'lpt9.pdf'])
      await withBench(async (bench) =>
        refused(await attempt(bench, (output) => output, name), 'PATH-005'),
      );
  });

  it('PATH-008 : chemin relatif non autorisé', async () => {
    await withBench(async (bench) =>
      refused(await attempt(bench, () => 'sorties', 'roman.pdf'), 'PATH-008'),
    );
  });

  it('PATH-009 : traversée de répertoire (dossier ou nom)', async () => {
    await withBench(async (bench) =>
      refused(
        await attempt(bench, (output) => `${output}${sep}a${sep}..${sep}..`, 'roman.pdf'),
        'PATH-009',
      ),
    );
    await withBench(async (bench) =>
      refused(await attempt(bench, (output) => output, '../roman.pdf'), 'PATH-009'),
    );
  });

  it('PATH-010 : chemin absolu hors périmètre', async () => {
    await withBench(async (bench) => {
      const other = join(bench.root, 'ailleurs');
      mkdirSync(other);
      refused(await attempt(bench, () => other, 'roman.pdf'), 'PATH-010');
      expect(readdirSync(other)).toEqual([]);
    });
  });

  it('PATH-011 à PATH-013 : liens symboliques et jonctions', async () => {
    await withBench(async (bench) => {
      const output = join(bench.root, 'sorties');
      const real = join(output, 'reel');
      mkdirSync(real, { recursive: true });
      try {
        symlinkSync(real, join(output, 'lien'), 'junction');
      } catch {
        return; // création de lien refusée sur ce poste (Windows sans droits) : couvert sous Linux
      }
      // Dossier de destination lien (PATH-011 Linux, jonction PATH-012 Windows).
      refused(
        await attempt(bench, (out) => join(out, 'lien'), 'roman.pdf'),
        process.platform === 'win32' ? 'PATH-012' : 'PATH-011',
      );
      // Lien dans un parent.
      mkdirSync(join(real, 'sous'), { recursive: true });
      refused(await attempt(bench, (out) => join(out, 'lien', 'sous'), 'roman.pdf'), 'PATH-013');
      expect(readdirSync(real)).toEqual(['sous']);
      // Fichier de destination lien (PATH-011).
      if (process.platform !== 'win32') {
        writeFileSync(join(real, 'cible.pdf'), 'cible');
        symlinkSync(join(real, 'cible.pdf'), join(output, 'roman.pdf'));
        refused(await attempt(bench, (out) => out, 'roman.pdf'), 'PATH-011');
      }
    });
  });

  it('PATH-014 : répertoire inexistant', async () => {
    await withBench(async (bench) =>
      refused(await attempt(bench, (output) => join(output, 'absent'), 'roman.pdf'), 'PATH-014'),
    );
  });

  it('PATH-015 : répertoire sans permission d’écriture', async () => {
    await withBench(async (bench) => {
      const faulty = new FaultyFileSystem([
        { operation: 'access', match: /sorties$/u, code: 'EACCES' },
      ]);
      refused(await attempt(bench, (output) => output, 'roman.pdf', { fs: faulty }), 'PATH-015');
    });
    if (!asRoot && process.platform !== 'win32')
      await withBench(async (bench) => {
        const output = join(bench.root, 'sorties');
        mkdirSync(output);
        chmodSync(output, 0o555);
        try {
          refused(await attempt(bench, (out) => out, 'roman.pdf'), 'PATH-015');
        } finally {
          chmodSync(output, 0o755);
        }
      });
  });

  it('PATH-016 : fichier de destination en lecture seule', async () => {
    await withBench(async (bench) => {
      const output = join(bench.root, 'sorties');
      mkdirSync(output);
      writeFileSync(join(output, 'roman.pdf'), 'existant');
      const faulty = new FaultyFileSystem([
        { operation: 'access', match: /roman\.pdf$/u, code: 'EACCES' },
      ]);
      refused(await attempt(bench, (out) => out, 'roman.pdf', { fs: faulty }), 'PATH-016');
      if (!asRoot) {
        chmodSync(join(output, 'roman.pdf'), 0o444);
        try {
          refused(await attempt(bench, (out) => out, 'roman.pdf'), 'PATH-016');
        } finally {
          chmodSync(join(output, 'roman.pdf'), 0o644);
        }
      }
    });
  });

  it('PATH-017 : chemin excessivement long', async () => {
    await withBench(async (bench) => {
      const name = `${'n'.repeat(Math.max(10, MAX_PATH - bench.root.length))}.pdf`;
      const result = await attempt(bench, (output) => output, name);
      expect(result.error?.details?.[0]).toBe('PATH-017');
    });
  });

  it('PATH-018 : chemin réseau non autorisé', async () => {
    await withBench(async (bench) => {
      refused(await attempt(bench, () => '\\\\serveur\\partage', 'roman.pdf'), 'PATH-018');
      refused(await attempt(bench, () => '//serveur/partage', 'roman.pdf'), 'PATH-018');
    });
  });

  it('PATH-020 : chemin modifié après validation (dossier remplacé par un lien)', async () => {
    await withBench(async (bench) => {
      const item = station(bench);
      const target = join(item.output, 'final');
      mkdirSync(target);
      const prepared = await prepareExport({
        fs,
        runtime: item.runtime,
        workspace: bench.workspace,
        allowedRoots: [item.output],
        source: { document: item.document.source },
        destination: { directory: target, name: 'roman.pdf' },
      });
      const elsewhere = join(bench.root, 'ailleurs');
      mkdirSync(elsewhere);
      renameSync(target, join(item.output, 'ancien'));
      try {
        symlinkSync(elsewhere, target, 'junction');
      } catch {
        return;
      }
      await expect(confirmOn(item, prepared)).rejects.toMatchObject({
        code: 'DESTINATION_FORBIDDEN',
      });
      expect(readdirSync(elsewhere)).toEqual([]);
      expect(outputFiles(item).sort()).toEqual(['ancien', 'final']);
    });
  });

  void prepareOn;
});
