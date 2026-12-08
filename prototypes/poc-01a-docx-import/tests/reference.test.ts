/**
 * Les dix documents DOCX fictifs de référence (§ 17.14, CRIT-049, REC-002 à 005).
 * Chaque document est préparé, confirmé, puis relu depuis SQLite ; le
 * contenu ACTIVÉ est comparé exactement à l'oracle indépendant.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, test } from 'vitest';

import { buildDocx } from '../fixtures/generators/docxSpec.ts';
import { REFERENCE_DOCUMENTS, UNICODE_FAMILIES } from '../fixtures/generators/corpus.ts';
import { editDistance, oracleOf, type Oracle } from '../fixtures/generators/oracle.ts';
import { importReportSchema } from '../src/report.ts';
import type { Variant } from '../src/analyze.ts';
import type { Streams } from '../src/streams.ts';
import { activated, confirm, prepare, sha256, withSandbox, writeDocument } from './helpers.ts';

interface Imported {
  oracle: Oracle;
  variant: Variant;
  streams: Streams;
  chapters: { title: string; scenes: number }[];
  report: ReturnType<typeof importReportSchema.parse>;
  sourceIntact: boolean;
  assets: { path: string; sha256: string }[];
  files: Map<string, string>;
}

const conform: string[] = [];

async function importReference(id: string): Promise<Imported> {
  const spec = REFERENCE_DOCUMENTS[id]?.();
  if (!spec) throw new Error(id);
  return withSandbox(async (sandbox) => {
    const bytes = buildDocx(spec);
    const path = writeDocument(sandbox, `${id}.docx`, bytes);
    const prepared = await prepare(sandbox, path, { compareMammoth: true });
    const report = importReportSchema.parse(prepared.report);
    const result = await confirm(sandbox, prepared.importId);
    const read = activated(sandbox.database, result.manuscriptId);
    const assets = sandbox.database
      .prepare('SELECT path, sha256 FROM assets ORDER BY path')
      .all()
      .map((row) => ({ path: String(row['path']), sha256: String(row['sha256']) }));
    const files = new Map(
      assets.map((asset) => [
        asset.path,
        sha256(readFileSync(join(sandbox.workspace, asset.path))),
      ]),
    );
    return {
      oracle: oracleOf(spec),
      ...read,
      report,
      sourceIntact: sha256(readFileSync(path)) === sha256(bytes),
      assets,
      files,
    };
  });
}

function expandMarks(segments: { text: string; marks: string }[]): string[] {
  return segments.flatMap((segment) =>
    [...segment.text].map((character) => `${character}|${segment.marks}`),
  );
}

function checkText(imported: Imported): void {
  const { streams, oracle } = imported;
  expect(streams.main).toEqual(oracle.main); // CRIT-028, 029, 030
  expect(editDistance(streams.main.join(' '), oracle.main.join(' '))).toBe(0); // CRIT-048
  expect(streams.cells).toEqual(oracle.cells); // CRIT-083, 084
  expect(imported.sourceIntact).toBe(true); // CRIT-010, 012
  expect(imported.report.activationAllowed).toBe(true);
  expect(imported.report.integrity.copyIdentical).toBe(true); // CRIT-009
  expect(imported.report.integrity.textChecks.every((check) => check.equal)).toBe(true);
  expect(imported.report.source.sha256).toMatch(/^[0-9a-f]{64}$/u); // CRIT-007
}

describe('Documents de référence (CRIT-049 : 10/10)', () => {
  test('CORPUS-001 document minimal', async () => {
    const imported = await importReference('CORPUS-001');
    checkText(imported);
    expect(imported.streams.main[0]?.split(' ')).toHaveLength(100);
    expect(imported.report.metadata.core['title']).toBe('Document minimal fictif'); // CRIT-021
    conform.push('CORPUS-001');
  });

  test('CORPUS-002 texte français et Unicode (CRIT-031 à 045)', async () => {
    const imported = await importReference('CORPUS-002');
    checkText(imported);
    const text = imported.streams.main.join('\n');
    for (const family of Object.values(UNICODE_FAMILIES)) expect(text).toContain(family);
    expect(text.normalize('NFC')).not.toBe(text); // caractères combinés non normalisés (CRIT-034)
    conform.push('CORPUS-002');
  });

  test('CORPUS-003 manuscrit structuré (CRIT-050 à 055)', async () => {
    const imported = await importReference('CORPUS-003');
    checkText(imported);
    expect(
      imported.variant.annex.blocks.filter((block) => block.provenance.kind === 'heading'),
    ).toHaveLength(imported.oracle.headings.length);
    const headings = imported.variant.blocks
      .filter((block) => block.node.type === 'heading')
      .map((block) => ({
        level: block.node.type === 'heading' ? block.node.attrs.level : 0,
        text:
          imported.streams.main[0] === undefined
            ? ''
            : block.node.type === 'heading'
              ? (block.node.content ?? [])
                  .map((inline) => (inline.type === 'text' ? inline.text : '\n'))
                  .join('')
              : '',
      }));
    expect(headings).toEqual(imported.oracle.headings);
    expect(imported.chapters.map((chapter) => chapter.title)).toEqual(imported.oracle.chapters);
    expect(imported.chapters.every((chapter) => chapter.scenes === 5)).toBe(true);
    expect(
      imported.variant.blocks.filter((block) => block.node.type === 'sceneBreak'),
    ).toHaveLength(imported.oracle.sceneBreaks);
    expect(imported.report.structure.potentialChapters).toBe(0); // CRIT-063
    conform.push('CORPUS-003');
  });

  test('CORPUS-004 typographie (CRIT-064 à 081)', async () => {
    const imported = await importReference('CORPUS-004');
    checkText(imported);
    const actual = imported.streams.marks.map(expandMarks);
    const expected = imported.oracle.marks.map(expandMarks);
    expect(actual).toEqual(expected);
    const losses = new Map(imported.report.losses.map((loss) => [loss.kind, loss.count]));
    for (const kind of ['font', 'size', 'color', 'spacing', 'line-spacing'])
      expect(losses.get(kind) ?? 0).toBeGreaterThan(0); // aucune limitation silencieuse
    expect(imported.report.styles.custom).toBeGreaterThanOrEqual(20); // CRIT-078
    const aligned = imported.variant.blocks.filter(
      (block) => block.node.type === 'paragraph' && block.node.attrs?.textAlign !== undefined,
    );
    expect(aligned.length).toBeGreaterThan(0); // CRIT-074
    expect(
      imported.variant.blocks.some(
        (block) => block.node.type === 'paragraph' && block.node.attrs?.indent === 1,
      ),
    ).toBe(true); // CRIT-075
    conform.push('CORPUS-004');
  });

  test('CORPUS-005 listes (CRIT-056 à 059)', async () => {
    const imported = await importReference('CORPUS-005');
    checkText(imported);
    const lists = imported.variant.blocks.flatMap((block) =>
      block.node.type === 'bulletList' || block.node.type === 'orderedList' ? [block.node] : [],
    );
    const summary = lists.map((node) => {
      const depth = Math.max(0, ...node.content.map((item) => item.content[0]?.attrs?.indent ?? 0));
      return node.type === 'orderedList'
        ? {
            type: node.type,
            items: node.content.length,
            maxDepth: depth,
            start: node.attrs?.start ?? 1,
          }
        : { type: node.type, items: node.content.length, maxDepth: depth };
    });
    expect(summary).toEqual(imported.oracle.lists);
    expect(lists.reduce((sum, node) => sum + node.content.length, 0)).toBe(301);
    conform.push('CORPUS-005');
  });

  test('CORPUS-006 tableaux (CRIT-082 à 091)', async () => {
    const imported = await importReference('CORPUS-006');
    checkText(imported);
    const tables = imported.variant.annex.tables;
    expect(tables).toHaveLength(25);
    expect(tables.filter((table) => table.parent)).toHaveLength(5); // CRIT-088
    expect(
      tables
        .flatMap((table) => table.rows.flatMap((row) => row.cells))
        .filter((cell) => cell.gridSpan > 1),
    ).toHaveLength(5); // CRIT-087
    expect(
      tables
        .flatMap((table) => table.rows.flatMap((row) => row.cells))
        .filter((cell) => cell.vMerge !== undefined),
    ).toHaveLength(25);
    expect(tables.every((table) => table.styleId === 'TableGrid')).toBe(true); // CRIT-089
    expect(tables.slice(0, 1).map((table) => [table.rows.length, table.grid])).toEqual([[5, 6]]); // CRIT-085, 086
    const physical = tables.reduce(
      (sum, table) => sum + table.rows.reduce((count, row) => count + row.cells.length, 0),
      0,
    );
    expect(physical).toBe(imported.oracle.cells.reduce((sum, cells) => sum + cells.length, 0));
    conform.push('CORPUS-006');
  });

  test('CORPUS-007 images (CRIT-092 à 103)', async () => {
    const spec = REFERENCE_DOCUMENTS['CORPUS-007']?.();
    const imported = await importReference('CORPUS-007');
    checkText(imported);
    const images = imported.variant.annex.images;
    expect(images).toHaveLength(30);
    expect(images.every((image) => image.status === 'extracted')).toBe(true);
    expect(images.map((image) => image.format)).toEqual([
      ...Array(10).fill('png'),
      ...Array(10).fill('jpeg'),
      ...Array(5).fill('gif'),
      ...Array(5).fill('svg'),
    ]);
    const expected = (spec?.images ?? []).map((image) => sha256(image.svgBytes ?? image.bytes));
    expect(images.map((image) => image.sha256)).toEqual(expected); // CRIT-095
    expect(images.slice(0, 2).map((image) => [image.width, image.height])).toEqual([
      [10, 8],
      [11, 9],
    ]); // CRIT-096
    expect(images[10]?.width).toBe(320);
    expect(images.every((image) => image.alt.length > 0)).toBe(true); // CRIT-098
    expect(images.filter((image) => image.caption !== undefined)).toHaveLength(20); // CRIT-099
    expect(images.every((image) => image.position !== undefined)).toBe(true); // CRIT-097, 100
    for (const asset of imported.assets) expect(imported.files.get(asset.path)).toBe(asset.sha256);
    conform.push('CORPUS-007');
  });

  test('CORPUS-008 notes et annotations (CRIT-104 à 117)', async () => {
    const imported = await importReference('CORPUS-008');
    checkText(imported);
    const annex = imported.variant.annex;
    const notes = (kind: string): Map<number, string> =>
      new Map(
        annex.notes
          .filter((note) => note.kind === kind)
          .map((note) => [Number(note.id), note.text]),
      );
    expect(notes('footnote')).toEqual(imported.oracle.footnotes);
    expect(notes('endnote')).toEqual(imported.oracle.endnotes);
    expect(annex.notes.every((note) => note.referenced && note.position !== undefined)).toBe(true); // CRIT-108, 109
    expect(
      new Map(
        annex.comments.map((comment) => [
          Number(comment.id),
          { author: comment.author, text: comment.text },
        ]),
      ),
    ).toEqual(imported.oracle.comments);
    expect(
      annex.comments.every((comment) => comment.start && comment.end && comment.reference),
    ).toBe(true); // CRIT-113
    expect(new Set(annex.comments.map((comment) => comment.author)).size).toBe(5); // CRIT-112
    expect(annex.bookmarks.filter((bookmark) => bookmark.name.startsWith('signet_'))).toHaveLength(
      20,
    ); // CRIT-114
    expect(
      annex.fields.filter((field) => field.type === 'REF').length +
        annex.links.filter((link) => link.anchor !== undefined).length,
    ).toBe(20); // CRIT-115
    const main = imported.streams.main.join('\n');
    for (const text of [
      ...imported.oracle.footnotes.values(),
      ...[...imported.oracle.comments.values()].map((comment) => comment.text),
    ])
      expect(main).not.toContain(text); // CRIT-116
    conform.push('CORPUS-008');
  });

  test('CORPUS-009 structures Word avancées (CRIT-060, 061, 118 à 123)', async () => {
    const imported = await importReference('CORPUS-009');
    checkText(imported);
    const annex = imported.variant.annex;
    expect(annex.headers).toHaveLength(5);
    expect(annex.footers).toHaveLength(5);
    expect(annex.headers.map((header) => header.text)).toEqual(imported.oracle.headers);
    expect([...annex.headers, ...annex.footers].every((item) => item.pageNumber)).toBe(true); // CRIT-120
    expect(annex.fields.length).toBeGreaterThanOrEqual(30); // CRIT-121
    expect(annex.toc).toEqual(imported.oracle.toc); // CRIT-122 : hors du flux principal
    expect(annex.links.filter((link) => link.external)).toHaveLength(20); // CRIT-123
    expect(
      imported.streams.main.filter((token) => token === '⟨PAGE⟩').length,
    ).toBeGreaterThanOrEqual(20);
    expect(imported.streams.main.filter((token) => token.startsWith('⟨SECTION'))).toHaveLength(9);
    expect(imported.report.inventory.find((row) => row.element === 'tableOfContents')?.level).toBe(
      'N3',
    );
    conform.push('CORPUS-009');
  });

  test('CORPUS-010 roman fictif complet', async () => {
    const imported = await importReference('CORPUS-010');
    checkText(imported);
    expect(imported.chapters).toHaveLength(40);
    expect(imported.chapters.reduce((sum, chapter) => sum + chapter.scenes, 0)).toBe(200);
    expect(
      imported.streams.main.join(' ').split(/\s+/u).filter(Boolean).length,
    ).toBeGreaterThanOrEqual(99_000);
    expect(imported.variant.annex.images).toHaveLength(50);
    expect(imported.variant.annex.tables).toHaveLength(20);
    expect(imported.variant.annex.notes).toHaveLength(100);
    expect(imported.variant.annex.comments).toHaveLength(50);
    expect(imported.variant.annex.sections.count).toBe(10); // 10 sections : 9 sauts + section finale
    expect(imported.report.structure.sectionBreaks).toBe(9);
    expect(imported.report.integrity.mammoth?.available).toBe(true);
    conform.push('CORPUS-010');
  }, 120_000);

  test('CRIT-049 — 10/10 documents de référence conformes', () => {
    expect(conform).toHaveLength(10);
  });
});
