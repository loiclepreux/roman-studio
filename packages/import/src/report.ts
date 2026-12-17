import { createHash } from 'node:crypto';

import { z } from 'zod';

import { blockPlainText } from '@roman-studio/shared';

import { analyzeDocx, type Analysis, type Anomaly, type Variant } from './analyze.ts';
import { DEFAULT_LIMITS, type ImportLimits } from './config.ts';
import { compareWithMammoth, type MammothComparison } from './mammothCheck.ts';
import { splitManuscript, type ImportedManuscript } from './structure.ts';
import { IMPORTABLE_IMAGES, upgradeToV2 } from './upgrade.ts';

/**
 * Analyse d'un document Word pour l'importation (L07.01 ; REQ-FUN-002.02,
 * 002.03, 031.01, 031.03) : manuscrit en RS-DOC v2 découpé en chapitres et
 * scènes, inventaire, pertes nommées, éléments exclus. Rien n'est écrit :
 * la création du roman, après confirmation, vient en L07.02.
 */

export const ANALYSIS_VERSION = 1;

/** Limites de l'application : document de 64 Mo, image de 25 Mo (comme L04.03). */
export const APP_LIMITS: ImportLimits = {
  ...DEFAULT_LIMITS,
  maxDocxBytes: 64 * 1024 * 1024,
  maxResourceBytes: 25 * 1024 * 1024,
};

/** Libellés français des pertes (texte gardé, mise en forme ou objet non repris). */
const LOSS_LABELS: Readonly<Record<string, string>> = {
  alignment: 'Alignement de paragraphe non repris',
  caps: 'Petites capitales ou majuscules de style',
  'cell-too-long': 'Case de tableau trop longue : paragraphes regroupés',
  'cell-break': 'Saut de page ou de scène dans un tableau',
  'cell-heading': 'Titre dans un tableau, devenu paragraphe',
  'cell-list': 'Liste dans un tableau, devenue paragraphes',
  color: 'Couleur de texte',
  'double-strike': 'Double barré, devenu barré simple',
  font: 'Police de caractères',
  'heading-indent': 'Retrait de titre',
  'heading-level': 'Titre de niveau supérieur à 6, ramené à 6',
  hidden: 'Texte masqué',
  'highlight-color': 'Couleur de surlignage inconnue',
  'image-external': 'Image liée à l’extérieur : jamais téléchargée',
  'image-format': 'Image dans un format non pris en charge (seuls PNG et JPEG)',
  'image-in-table': 'Image dans un tableau',
  'image-unanchored': 'Image sans position dans le texte',
  'image-without-alt': 'Image sans texte alternatif (à compléter)',
  'indent-approximated': 'Retrait arrondi',
  'indent-first-line': 'Retrait de première ligne',
  'indent-hanging': 'Retrait négatif',
  'line-spacing': 'Interligne',
  'list-alignment': 'Alignement de liste',
  'list-depth': 'Liste de plus de 10 niveaux',
  'nested-list-type': 'Liste imbriquée de type différent',
  'nested-table': 'Tableau dans un tableau, aplati',
  'note-break': 'Saut de page ou de scène dans une note',
  'note-heading': 'Titre dans une note, devenu paragraphe',
  'note-list': 'Liste dans une note, devenue paragraphes',
  'note-outside-paragraph': 'Note dans un titre, une liste ou une citation',
  'note-too-long': 'Note trop longue : paragraphes regroupés',
  size: 'Taille de caractères',
  spacing: 'Espacement avant ou après les paragraphes',
  'table-too-large': 'Tableau trop grand : texte gardé hors tableau',
  'title-format': 'Mise en forme des titres de chapitre ou de scène',
};

const lossSchema = z.strictObject({
  code: z.string(),
  label: z.string(),
  count: z.number().int().positive(),
});

const excludedSchema = z.strictObject({
  kind: z.enum([
    'macros',
    'ole',
    'external',
    'comments',
    'headers-footers',
    'textboxes',
    'equations',
    'fields',
    'links',
    'bookmarks',
    'shapes',
    'toc',
  ]),
  label: z.string(),
  count: z.number().int().positive(),
  names: z.array(z.string()).max(50),
});

const inventorySchema = z.strictObject({
  chapters: z.number().int(),
  scenes: z.number().int(),
  paragraphs: z.number().int(),
  headings: z.number().int(),
  lists: z.number().int(),
  tables: z.number().int(),
  images: z.number().int(),
  footnotes: z.number().int(),
  endnotes: z.number().int(),
  sceneBreaks: z.number().int(),
  sections: z.number().int(),
  comments: z.number().int(),
  trackedChanges: z.number().int(),
  characters: z.number().int(),
});

export const importReportSchema = z.strictObject({
  version: z.literal(ANALYSIS_VERSION),
  source: z.strictObject({
    sha256: z.string(),
    size: z.number().int(),
    title: z.string().optional(),
  }),
  inventory: inventorySchema,
  losses: z.array(lossSchema),
  excluded: z.array(excludedSchema),
  trackedChanges: z.strictObject({
    insertions: z.number().int(),
    deletions: z.number().int(),
    moves: z.number().int(),
    formatting: z.number().int(),
    authors: z.array(z.string()),
  }),
  noChapter: z.boolean(),
  textChecks: z.array(
    z.strictObject({
      part: z.string(),
      equal: z.boolean(),
      missing: z.number(),
      extra: z.number(),
    }),
  ),
  mammoth: z.strictObject({ available: z.boolean(), missing: z.number(), extra: z.number() }),
  anomalies: z.array(
    z.strictObject({
      code: z.string(),
      severity: z.enum(['blocking', 'major', 'minor', 'info']),
      message: z.string(),
    }),
  ),
  /** Faux tant qu'une anomalie bloquante (texte divergent…) existe. */
  activationAllowed: z.boolean(),
});

export type ImportReport = z.infer<typeof importReportSchema>;

export interface ImportedImage {
  readonly sha256: string;
  readonly mediaType: 'image/png' | 'image/jpeg';
  readonly bytes: Buffer;
}

export interface ImportAnalysis {
  readonly report: ImportReport;
  /** Manuscrit final (modifications suivies acceptées) ; `original` si elles existent. */
  readonly manuscripts: {
    readonly final: ImportedManuscript;
    readonly original?: ImportedManuscript;
  };
  /** Images à stocker, par empreinte (seulement celles du texte). */
  readonly images: readonly ImportedImage[];
  /** Annexe d'importation : ce que RS-DOC ne représente pas (stockée en L07.02). */
  readonly annex: Variant['annex'];
}

function lossesOf(...maps: ReadonlyMap<string, number>[]): ImportReport['losses'] {
  const total = new Map<string, number>();

  for (const map of maps) {
    for (const [code, count] of map) {
      total.set(code, (total.get(code) ?? 0) + count);
    }
  }

  return [...total]
    .filter(([, count]) => count > 0)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([code, count]) => ({
      code,
      label: LOSS_LABELS[code] ?? `Élément non repris (${code})`,
      count,
    }));
}

function excludedOf(analysis: Analysis, variant: Variant): ImportReport['excluded'] {
  const { annex } = variant;
  const entries: ImportReport['excluded'] = [];
  const add = (
    kind: ImportReport['excluded'][number]['kind'],
    label: string,
    count: number,
    names: string[] = [],
  ) => {
    if (count > 0) {
      entries.push({ kind, label, count, names: names.slice(0, 50) });
    }
  };

  add('macros', 'Macros : exclues, jamais exécutées', analysis.macros ? 1 : 0, ['vbaProject']);
  add(
    'ole',
    'Objets intégrés (OLE) : exclus, jamais ouverts ni exécutés',
    annex.ole.length,
    annex.ole.map((item) => (item.progId === '' ? 'objet sans nom' : item.progId)),
  );
  add(
    'external',
    'Ressources externes : inventoriées, jamais téléchargées',
    analysis.anomalies.filter(
      (item) => item.code === 'EXTERNAL_RESOURCE' || item.code === 'IMAGE_EXTERNAL',
    ).length,
  );
  add(
    'comments',
    'Commentaires : gardés dans l’annexe d’importation',
    annex.comments.length,
    annex.comments.map((comment) => comment.author),
  );
  add(
    'headers-footers',
    'En-têtes et pieds de page : gardés dans l’annexe',
    annex.headers.length + annex.footers.length,
  );
  add('textboxes', 'Zones de texte : gardées dans l’annexe', annex.textboxes.length);
  add('equations', 'Équations : gardées dans l’annexe', annex.equations.length);
  add(
    'fields',
    'Champs (numéros de page, références…) : résultat gardé comme texte',
    annex.fields.length,
    [...new Set(annex.fields.map((field) => field.type))],
  );
  add('links', 'Liens : texte gardé, adresse dans l’annexe', annex.links.length);
  add('bookmarks', 'Signets : gardés dans l’annexe', annex.bookmarks.length);
  add('shapes', 'Formes dessinées : non reprises', annex.shapes);
  add('toc', 'Table des matières : texte dans l’annexe (recalculée à l’export)', annex.toc.length);
  return entries;
}

function inventoryOf(
  manuscript: ImportedManuscript,
  variant: Variant,
  analysis: Analysis,
  upgraded: { tables: number; images: number },
) {
  const blocks = manuscript.chapters.flatMap((chapter) =>
    chapter.scenes.flatMap((scene) => scene.blocks),
  );
  const count = (type: string) => blocks.filter((block) => block.node.type === type).length;
  const { trackedChanges } = analysis;
  return {
    chapters: manuscript.chapters.length,
    scenes: manuscript.chapters.reduce((total, chapter) => total + chapter.scenes.length, 0),
    paragraphs: count('paragraph'),
    headings: variant.structure.headings.length,
    lists: count('bulletList') + count('orderedList'),
    tables: upgraded.tables,
    images: upgraded.images,
    footnotes: variant.annex.notes.filter((note) => note.kind === 'footnote').length,
    endnotes: variant.annex.notes.filter((note) => note.kind === 'endnote').length,
    sceneBreaks: variant.structure.sceneBreaks,
    sections: variant.annex.sections.count,
    comments: variant.annex.comments.length,
    trackedChanges:
      trackedChanges.insertions +
      trackedChanges.deletions +
      trackedChanges.moves +
      trackedChanges.formatting,
    characters: blocks.reduce((total, block) => total + blockPlainText(block.node).length, 0),
  };
}

function prepareVariant(variant: Variant, media: ReadonlySet<string>) {
  const upgrade = upgradeToV2(variant.blocks, variant.annex, media);
  const manuscript = splitManuscript(upgrade.blocks);
  return { upgrade, manuscript };
}

const publicAnomaly = (anomaly: Anomaly) => ({
  code: anomaly.code,
  severity: anomaly.severity,
  message: anomaly.message,
});

/**
 * Analyse un document Word reçu en mémoire. Aucune écriture, aucun accès
 * au réseau ni au disque : prévu pour le worker isolé.
 */
export async function analyzeDocument(
  bytes: Buffer,
  limits: ImportLimits = APP_LIMITS,
): Promise<ImportAnalysis> {
  const analysis = await analyzeDocx(bytes, limits);
  const importable = analysis.media.filter((file) => IMPORTABLE_IMAGES[file.format] !== undefined);
  const media = new Set(importable.map((file) => file.sha256));
  const final = prepareVariant(analysis.variants.final, media);
  const original =
    analysis.variants.original === undefined
      ? undefined
      : prepareVariant(analysis.variants.original, media);
  const variant = analysis.variants.final;
  const producedText = final.manuscript.chapters
    .flatMap((chapter) => [
      chapter.title,
      ...chapter.scenes.flatMap((scene) => [
        scene.title,
        ...scene.blocks.map((block) => blockPlainText(block.node)),
      ]),
    ])
    .join('');
  const mammoth: MammothComparison = await compareWithMammoth(bytes, producedText);
  const anomalies = [...analysis.anomalies, ...variant.anomalies];
  const titleLosses = new Map([['title-format', final.manuscript.formattedTitles]]);
  const documentTitle = (analysis.metadata.core['title'] ?? '').trim();

  const report = importReportSchema.parse({
    version: ANALYSIS_VERSION,
    source: {
      sha256: createHash('sha256').update(bytes).digest('hex'),
      size: bytes.length,
      ...(documentTitle === '' ? {} : { title: documentTitle.slice(0, 200) }),
    },
    inventory: inventoryOf(final.manuscript, variant, analysis, final.upgrade.counts),
    losses: lossesOf(new Map(Object.entries(variant.losses)), final.upgrade.losses, titleLosses),
    excluded: excludedOf(analysis, variant),
    trackedChanges: analysis.trackedChanges,
    noChapter: final.manuscript.noChapter,
    textChecks: analysis.textChecks,
    mammoth,
    anomalies: anomalies.map(publicAnomaly),
    activationAllowed: !anomalies.some((anomaly) => anomaly.severity === 'blocking'),
  } satisfies ImportReport);

  return {
    report,
    manuscripts:
      original === undefined
        ? { final: final.manuscript }
        : { final: final.manuscript, original: original.manuscript },
    images: importable.map((file) => ({
      sha256: file.sha256,
      mediaType: IMPORTABLE_IMAGES[file.format] ?? 'image/png',
      bytes: file.bytes,
    })),
    annex: variant.annex,
  };
}
