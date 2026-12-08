/**
 * Rapport d'importation versionné (TECH-015, § 14.8), validé par Zod.
 * Disponible avant toute confirmation ; activationAllowed reste faux
 * tant qu'un contrôle bloquant n'est pas satisfait.
 */
import { z } from 'zod';

import type { Analysis, Variant } from './analyze.ts';
import { REPORT_SCHEMA_VERSION } from './config.ts';

const hex64 = z.string().regex(/^[0-9a-f]{64}$/u);
const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u);
const count = z.number().int().nonnegative();
const severity = z.enum(['blocking', 'major', 'minor', 'info']);
const level = z.enum(['N1', 'N2', 'N3', 'N4']);

const textCheck = z.strictObject({
  part: z.string(),
  equal: z.boolean(),
  missing: count,
  extra: count,
});

export const importReportSchema = z.strictObject({
  schemaVersion: z.literal(REPORT_SCHEMA_VERSION),
  importId: uuid,
  createdAt: z.string().refine((value) => !Number.isNaN(Date.parse(value))),
  source: z.strictObject({
    name: z.string().min(1),
    extension: z.string(),
    size: count,
    sha256: hex64,
    copySha256: hex64,
    mainContentType: z.string(),
    application: z.string().optional(),
  }),
  integrity: z.strictObject({
    copyIdentical: z.boolean(),
    sourceUnchanged: z.boolean(),
    rsdocValid: z.boolean(),
    textChecks: z.array(textCheck),
    mammoth: z.strictObject({ available: z.boolean(), missing: count, extra: count }).nullable(),
  }),
  archive: z.strictObject({
    entries: count,
    totalBytes: count,
    parts: z.array(z.strictObject({ name: z.string(), contentType: z.string(), size: count })),
  }),
  metadata: z.strictObject({
    core: z.record(z.string(), z.string()),
    custom: z.record(z.string(), z.string()),
    application: z.string().optional(),
    languages: z.array(z.string()),
  }),
  styles: z.strictObject({
    total: count,
    custom: count,
    paragraph: count,
    character: count,
    table: count,
    cycles: count,
  }),
  inventory: z.array(
    z.strictObject({
      element: z.string(),
      detected: count,
      converted: count,
      partial: count,
      notConverted: count,
      level,
    }),
  ),
  structure: z.strictObject({
    chapters: z.array(z.strictObject({ title: z.string(), scenes: count })),
    noChapter: z.boolean(),
    headings: count,
    potentialChapters: count,
    sceneBreaks: count,
    pageBreaks: count,
    sectionBreaks: count,
    lists: count,
    tables: count,
    blocks: count,
  }),
  losses: z.array(
    z.strictObject({ kind: z.string(), count, category: z.enum(['format', 'structure']) }),
  ),
  anomalies: z.array(
    z.strictObject({
      code: z.string(),
      severity,
      message: z.string(),
      location: z.strictObject({
        part: z.string().optional(),
        paragraph: count.optional(),
        blockId: uuid.optional(),
      }),
    }),
  ),
  trackedChanges: z.strictObject({
    present: z.boolean(),
    insertions: count,
    deletions: count,
    moves: count,
    formatting: count,
    authors: z.array(z.string()),
    policyRequired: z.boolean(),
  }),
  protection: z.strictObject({
    documentProtection: z.string().optional(),
    writeProtection: z.boolean(),
    trackRevisions: z.boolean(),
    macros: z.boolean(),
  }),
  metrics: z.record(z.string(), z.number().nonnegative()),
  activationAllowed: z.boolean(),
  blockingReasons: z.array(z.string()),
});

export type ImportReport = z.infer<typeof importReportSchema>;

const STRUCTURE_LOSSES = new Set([
  'nested-list-type',
  'list-depth',
  'heading-level',
  'heading-indent',
  'list-alignment',
]);

function inventory(analysis: Analysis, variant: Variant): ImportReport['inventory'] {
  const annex = variant.annex;
  const blocks = variant.blocks;
  const ofType = (type: string): number =>
    blocks.filter((block) => block.node.type === type).length;
  const images = annex.images;
  const row = (
    element: string,
    detected: number,
    values: { converted?: number; partial?: number; notConverted?: number },
    lvl: z.infer<typeof level>,
  ): ImportReport['inventory'][number] => ({
    element,
    detected,
    converted: values.converted ?? 0,
    partial: values.partial ?? 0,
    notConverted: values.notConverted ?? 0,
    level: lvl,
  });
  const listItems = blocks.reduce(
    (sum, block) =>
      sum +
      (block.node.type === 'bulletList' || block.node.type === 'orderedList'
        ? block.node.content.length
        : 0),
    0,
  );
  const nestedLoss = (variant.losses['nested-list-type'] ?? 0) > 0;
  const tc = analysis.trackedChanges;
  return [
    row('paragraphs', ofType('paragraph'), { converted: ofType('paragraph') }, 'N1'),
    row('headings', ofType('heading'), { converted: ofType('heading') }, 'N1'),
    row('sceneBreaks', ofType('sceneBreak'), { converted: ofType('sceneBreak') }, 'N1'),
    row(
      'pageBreaks',
      variant.structure.pageBreaks,
      { converted: variant.structure.pageBreaks },
      'N1',
    ),
    row(
      'listItems',
      listItems,
      nestedLoss ? { partial: listItems } : { converted: listItems },
      nestedLoss ? 'N2' : 'N1',
    ),
    row('tables', annex.tables.length, { partial: annex.tables.length }, 'N2'),
    row(
      'tableCells',
      annex.tables.reduce(
        (sum, table) => sum + table.rows.reduce((total, item) => total + item.cells.length, 0),
        0,
      ),
      {
        partial: annex.tables.reduce(
          (sum, table) => sum + table.rows.reduce((total, item) => total + item.cells.length, 0),
          0,
        ),
      },
      'N2',
    ),
    row(
      'images',
      images.length,
      {
        converted: images.filter((image) => image.status === 'extracted').length,
        partial: images.filter((image) => image.status === 'preserved').length,
        notConverted: images.filter(
          (image) => image.status !== 'extracted' && image.status !== 'preserved',
        ).length,
      },
      'N2',
    ),
    row(
      'footnotes',
      annex.notes.filter((note) => note.kind === 'footnote').length,
      { partial: annex.notes.filter((note) => note.kind === 'footnote').length },
      'N2',
    ),
    row(
      'endnotes',
      annex.notes.filter((note) => note.kind === 'endnote').length,
      { partial: annex.notes.filter((note) => note.kind === 'endnote').length },
      'N2',
    ),
    row('comments', annex.comments.length, { partial: annex.comments.length }, 'N2'),
    row('bookmarks', annex.bookmarks.length, { partial: annex.bookmarks.length }, 'N2'),
    row(
      'hyperlinks',
      annex.links.length,
      {
        partial: annex.links.filter((link) => link.safe).length,
        notConverted: annex.links.filter((link) => !link.safe).length,
      },
      'N2',
    ),
    row('fields', annex.fields.length, { partial: annex.fields.length }, 'N2'),
    row(
      'tableOfContents',
      annex.toc.length > 0 ? 1 : 0,
      { notConverted: annex.toc.length > 0 ? 1 : 0 },
      'N3',
    ),
    row('headers', annex.headers.length, { notConverted: annex.headers.length }, 'N3'),
    row('footers', annex.footers.length, { notConverted: annex.footers.length }, 'N3'),
    row('textBoxes', annex.textboxes.length, { partial: annex.textboxes.length }, 'N2'),
    row('equations', annex.equations.length, { notConverted: annex.equations.length }, 'N3'),
    row('shapes', annex.shapes, { notConverted: annex.shapes }, 'N3'),
    row('oleObjects', annex.ole.length, { notConverted: annex.ole.length }, 'N3'),
    row('macros', analysis.macros ? 1 : 0, { notConverted: analysis.macros ? 1 : 0 }, 'N3'),
    row(
      'trackedChanges',
      tc.insertions + tc.deletions + tc.moves + tc.formatting,
      { partial: tc.insertions + tc.deletions + tc.moves + tc.formatting },
      'N2',
    ),
    row(
      'sections',
      variant.structure.sectionBreaks,
      { partial: variant.structure.sectionBreaks },
      'N2',
    ),
    row(
      'contentControls',
      analysis.collected.contentControls,
      { partial: analysis.collected.contentControls },
      'N2',
    ),
    row(
      'hiddenText',
      analysis.collected.hiddenRuns,
      { partial: analysis.collected.hiddenRuns },
      'N2',
    ),
    row('symbols', analysis.collected.symbols, { partial: analysis.collected.symbols }, 'N2'),
    row('customStyles', analysis.styles.custom, { partial: analysis.styles.custom }, 'N2'),
  ];
}

export interface ReportInput {
  importId: string;
  createdAt: string;
  source: ImportReport['source'];
  copyIdentical: boolean;
  sourceUnchanged: boolean;
  rsdocValid: boolean;
  mammoth: ImportReport['integrity']['mammoth'];
  analysis: Analysis;
  metrics: Record<string, number>;
}

export function buildReport(input: ReportInput): ImportReport {
  const { analysis } = input;
  const variant = analysis.variants.final;
  const anomalies = [
    ...analysis.anomalies,
    ...variant.anomalies,
    ...(analysis.variants.original?.anomalies.filter(
      (anomaly) => anomaly.severity === 'blocking',
    ) ?? []),
  ];
  const tc = analysis.trackedChanges;
  const blockingReasons: string[] = [];
  if (!input.copyIdentical) blockingReasons.push('COPY_MISMATCH');
  if (!input.sourceUnchanged) blockingReasons.push('SOURCE_CHANGED');
  if (!input.rsdocValid) blockingReasons.push('RSDOC_INVALID');
  for (const check of analysis.textChecks)
    if (!check.equal) blockingReasons.push(`TEXT_DIVERGENCE:${check.part}`);
  for (const anomaly of anomalies)
    if (
      anomaly.severity === 'blocking' &&
      !blockingReasons.includes(anomaly.code) &&
      anomaly.code !== 'TEXT_DIVERGENCE'
    )
      blockingReasons.push(anomaly.code);

  const report: ImportReport = {
    schemaVersion: REPORT_SCHEMA_VERSION,
    importId: input.importId,
    createdAt: input.createdAt,
    source: input.source,
    integrity: {
      copyIdentical: input.copyIdentical,
      sourceUnchanged: input.sourceUnchanged,
      rsdocValid: input.rsdocValid,
      textChecks: analysis.textChecks,
      mammoth: input.mammoth,
    },
    archive: analysis.archive,
    metadata: analysis.metadata,
    styles: analysis.styles,
    inventory: inventory(analysis, variant),
    structure: {
      chapters: variant.chapters,
      noChapter: variant.noChapter,
      headings: variant.structure.headings.length,
      potentialChapters: variant.structure.potentialChapters.length,
      sceneBreaks: variant.structure.sceneBreaks,
      pageBreaks: variant.structure.pageBreaks,
      sectionBreaks: variant.structure.sectionBreaks,
      lists: variant.structure.lists.length,
      tables: variant.annex.tables.length,
      blocks: variant.blocks.length,
    },
    losses: Object.entries(variant.losses).map(([kind, value]) => ({
      kind,
      count: value,
      category: STRUCTURE_LOSSES.has(kind) ? 'structure' : 'format',
    })),
    anomalies,
    trackedChanges: {
      present: tc.insertions + tc.deletions + tc.moves + tc.formatting > 0,
      insertions: tc.insertions,
      deletions: tc.deletions,
      moves: tc.moves,
      formatting: tc.formatting,
      authors: tc.authors,
      policyRequired: tc.insertions + tc.deletions + tc.moves > 0,
    },
    protection: { ...analysis.protection, macros: analysis.macros },
    metrics: input.metrics,
    activationAllowed: blockingReasons.length === 0,
    blockingReasons,
  };
  return importReportSchema.parse(report);
}
