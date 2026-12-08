/**
 * RSD-001 à RSD-020 : toute source invalide est rejetée avant analyse,
 * donc avant toute génération et toute publication.
 */
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { canonicalJson, sha256 } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import { nat006, nat007 } from '../fixtures/generators/native.ts';
import { DEFAULT_LIMITS } from '../src/config.ts';
import { exportDirectory, readJournal } from '../src/lifecycle.ts';
import { prepareExport } from '../src/service.ts';
import {
  loadSourceFile,
  manifestDigest,
  validateSource,
  type SourceDocument,
} from '../src/source.ts';
import { withBench } from './helpers.ts';

type Mutable = Record<string, unknown> & SourceDocument;

function base(): Mutable {
  return JSON.parse(JSON.stringify(nat007().source)) as Mutable;
}

/** Recalcule empreintes de blocs et manifeste après une mutation ciblée. */
function reseal(document: Mutable): Mutable {
  for (const entry of document.blocks) entry.hash = sha256(canonicalJson(entry.block));
  document.manifest = {
    blockCount: document.blocks.length,
    sha256: manifestDigest(document.blocks),
  };
  return document;
}

const OTHER = '11111111-2222-4333-8444-555555555555';

const CASES: [string, (document: Mutable) => unknown][] = [
  ['RSD-003', (document) => ({ ...document, version: 2 })],
  [
    'RSD-004',
    (document) => {
      const copy: Record<string, unknown> = { ...document };
      delete copy['title'];
      return copy;
    },
  ],
  ['RSD-005', (document) => ({ ...document, title: 42 })],
  ['RSD-006', (document) => ({ ...document, projectId: 'projet-1' })],
  ['RSD-007', (document) => ({ ...document, manuscriptId: 'manuscrit' })],
  ['RSD-008', (document) => ({ ...document, revision: { ...document.revision, id: 'r1' } })],
  [
    'RSD-009',
    (document) => {
      const first = document.blocks[0];
      if (first) document.blocks.push({ ...first });
      return reseal(document);
    },
  ],
  [
    'RSD-010',
    (document) => {
      document.chapters[0]?.scenes[0]?.blockIds.push(OTHER);
      return document;
    },
  ],
  [
    'RSD-011',
    (document) => {
      const resource = document.resources[0];
      if (resource) resource.projectId = OTHER;
      return document;
    },
  ],
  [
    'RSD-012',
    (document) => {
      const block = document.blocks[1];
      if (block) block.manuscriptId = OTHER;
      return document;
    },
  ],
  [
    'RSD-013',
    (document) => {
      const [a, b] = document.blocks;
      if (a && b) document.blocks.splice(0, 2, b, a);
      return reseal(document);
    },
  ],
  [
    'RSD-015',
    (document) => {
      const copy: Record<string, unknown> = { ...document };
      delete copy['manifest'];
      return copy;
    },
  ],
  [
    'RSD-016',
    (document) => ({
      ...document,
      manifest: { ...document.manifest, blockCount: document.manifest.blockCount - 1 },
    }),
  ],
  [
    'RSD-017',
    (document) => {
      const block = document.blocks[2] as
        { block: { node: { content: { text: string }[] } } } | undefined;
      const inline = block?.block.node.content[0];
      if (inline) inline.text = `${inline.text} altéré`;
      return document;
    },
  ],
  [
    'RSD-018',
    (document) => ({ ...document, manifest: { ...document.manifest, sha256: '0'.repeat(64) } }),
  ],
  [
    'RSD-019',
    (document) => ({ ...document, revision: { ...document.revision, manuscriptId: OTHER } }),
  ],
  [
    'RSD-020',
    (document) => {
      const block = document.blocks[2] as { block: { node: { type: string } } } | undefined;
      if (block) block.block.node.type = 'table';
      return reseal(document);
    },
  ],
];

describe('Source RS-DOC', () => {
  it('source de référence valide', () => {
    expect(validateSource(base(), DEFAULT_LIMITS).order.length).toBeGreaterThan(0);
  });

  for (const [rule, mutate] of CASES) {
    it(`${rule} : rejet contrôlé`, () => {
      expect(() => validateSource(mutate(base()), DEFAULT_LIMITS)).toThrow(
        expect.objectContaining({ details: [rule] }) as Error,
      );
    });
  }

  it('RSD-014 : cycle structurel (tableau parent de lui-même)', () => {
    const document = JSON.parse(JSON.stringify(nat006().source)) as Mutable;
    const annex = document.annex as unknown as {
      tables: { parent?: { table: number; row: number; cell: number } }[];
    };
    const first = annex.tables[0];
    const second = annex.tables[1];
    if (first && second) {
      first.parent = { table: 1, row: 0, cell: 0 };
      second.parent = { table: 0, row: 0, cell: 0 };
    }
    expect(() => validateSource(document, DEFAULT_LIMITS)).toThrow(
      expect.objectContaining({ details: ['RSD-014'] }) as Error,
    );
  });

  it('RSD-001 / RSD-002 : fichier absent ou JSON mal formé', async () => {
    await withBench(async (bench) => {
      await expect(
        loadSourceFile(join(bench.root, 'absent.json'), DEFAULT_LIMITS),
      ).rejects.toMatchObject({ code: 'SOURCE_NOT_FOUND', details: ['RSD-001'] });
      writeFileSync(join(bench.root, 'casse.json'), '{"schema": "rs-doc-source",');
      await expect(
        loadSourceFile(join(bench.root, 'casse.json'), DEFAULT_LIMITS),
      ).rejects.toMatchObject({ details: ['RSD-002'] });
    });
  });

  it('source invalide : aucune publication, journal FAILED', async () => {
    await withBench(async (bench) => {
      const output = join(bench.root, 'sorties');
      mkdirSync(output);
      const runtime = join(bench.root, 'runtime');
      const fs = new NodeFileSystem();
      await expect(
        prepareExport({
          fs,
          runtime,
          workspace: bench.workspace,
          allowedRoots: [output],
          source: { document: { ...base(), version: 9 } },
          destination: { directory: output, name: 'roman.docx' },
        }),
      ).rejects.toMatchObject({ code: 'SOURCE_INVALID' });
      expect(readdirSync(output)).toEqual([]);
      const [exportId] = readdirSync(join(runtime, 'exports'));
      const journal = await readJournal(fs, exportDirectory(runtime, exportId ?? ''));
      expect(journal.state).toBe('FAILED');
    });
  });
});
