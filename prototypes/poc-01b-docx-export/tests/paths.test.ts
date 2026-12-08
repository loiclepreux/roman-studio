/**
 * PATH-001 à PATH-020 : destination interdite rejetée sans aucune
 * écriture (ni dans le dossier de destination, ni dans l'espace
 * d'exécution).
 */
import { existsSync, mkdirSync, readdirSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { nat001 } from '../fixtures/generators/native.ts';
import { prepareExport } from '../src/service.ts';
import { withBench } from './helpers.ts';

const fs = new NodeFileSystem();

const NAMES: [string, string][] = [
  ['PATH-002', ''],
  ['PATH-003', 'roman.docm'],
  ['PATH-004', 'ro\0man.docx'],
  ['PATH-005', 'ro<man>.docx'],
  ['PATH-006', 'CON.docx'],
  ['PATH-007', 'prn.docx'],
  ['PATH-008', 'Aux.docx'],
  ['PATH-009', 'NUL.docx'],
  ['PATH-010', 'COM1.docx'],
  ['PATH-011', 'LPT1.docx'],
  ['PATH-012', 'roman.docx.'],
  ['PATH-013', 'roman.docx '],
  ['PATH-014', '../roman.docx'],
  ['PATH-015', '..\\sous/../roman.docx'],
  ['PATH-019', 'roman.docx:flux'],
];

describe('Politique de destination', () => {
  async function attempt(
    destination: { directory: string; name: string },
    allowed: string,
    runtime: string,
  ): Promise<unknown> {
    return prepareExport({
      fs,
      runtime,
      workspace: allowed,
      allowedRoots: [allowed],
      source: { document: nat001().source },
      destination,
    }).catch((error: unknown) => error);
  }

  for (const [rule, name] of NAMES) {
    it(`${rule} : nom refusé`, async () => {
      await withBench(async (bench) => {
        const output = join(bench.root, 'sorties');
        mkdirSync(output);
        const runtime = join(bench.root, 'runtime');
        const error = await attempt({ directory: output, name }, output, runtime);
        expect(error).toMatchObject({ code: 'DESTINATION_FORBIDDEN', details: [rule] });
        expect(readdirSync(output)).toEqual([]);
        expect(existsSync(runtime)).toBe(false);
      });
    });
  }

  it('PATH-001 : dossier vide', async () => {
    await withBench(async (bench) => {
      const error = await attempt(
        { directory: '', name: 'roman.docx' },
        bench.root,
        join(bench.root, 'runtime'),
      );
      expect(error).toMatchObject({ details: ['PATH-001'] });
    });
  });

  it('PATH-016 : chemin absolu hors espace autorisé', async () => {
    await withBench(async (bench) => {
      const output = join(bench.root, 'sorties');
      const other = join(bench.root, 'ailleurs');
      mkdirSync(output);
      mkdirSync(other);
      const error = await prepareExport({
        fs,
        runtime: join(bench.root, 'runtime'),
        workspace: bench.workspace,
        allowedRoots: [output],
        source: { document: nat001().source },
        destination: { directory: other, name: 'roman.docx' },
      }).catch((caught: unknown) => caught);
      expect(error).toMatchObject({ details: ['PATH-016'] });
      expect(readdirSync(other)).toEqual([]);
    });
  });

  it('PATH-017 / PATH-018 : lien symbolique ou jonction', async () => {
    await withBench(async (bench) => {
      const output = join(bench.root, 'sorties');
      const real = join(output, 'reel');
      mkdirSync(real, { recursive: true });
      const link = join(output, 'lien');
      try {
        symlinkSync(real, link, 'junction');
      } catch {
        return; // création de lien non autorisée sur ce poste (Windows sans droits) : couvert sous Linux
      }
      const error = await prepareExport({
        fs,
        runtime: join(bench.root, 'runtime'),
        workspace: bench.workspace,
        allowedRoots: [output],
        source: { document: nat001().source },
        destination: { directory: link, name: 'roman.docx' },
      }).catch((caught: unknown) => caught);
      expect(error).toMatchObject({
        code: 'DESTINATION_FORBIDDEN',
        details: [process.platform === 'win32' ? 'PATH-018' : 'PATH-017'],
      });
      expect(readdirSync(real)).toEqual([]);
    });
  });

  it('PATH-020 : destination réseau', async () => {
    await withBench(async (bench) => {
      const error = await attempt(
        { directory: '\\\\serveur\\partage', name: 'roman.docx' },
        bench.root,
        join(bench.root, 'runtime'),
      );
      expect(error).toMatchObject({ details: ['PATH-020'] });
      const unix = await attempt(
        { directory: '//serveur/partage', name: 'roman.docx' },
        bench.root,
        join(bench.root, 'runtime'),
      );
      expect(unix).toMatchObject({ details: ['PATH-020'] });
    });
  });
});
