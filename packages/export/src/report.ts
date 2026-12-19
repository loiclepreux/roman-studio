/**
 * Rapport avant exportation (L09.01 ; REQ-FUN-064.03) : ce qui passe tel
 * quel, ce qui est adapté, ce qui n'est pas exporté, et ce qui empêche
 * l'exportation. Des nombres et des libellés fixes : jamais de texte de
 * l'auteur.
 */
import { z } from 'zod';

import type { BlockNode, InlineNode } from '@roman-studio/shared';
import type { ImportAnnex, ManuscriptState } from '@roman-studio/writing';

import { exportPlan, hasForbiddenCharacter } from './plan.ts';

const entrySchema = z.strictObject({
  code: z.string(),
  label: z.string(),
  count: z.number().int().positive(),
});

export const exportReportSchema = z.strictObject({
  format: z.enum(['docx', 'pdf']),
  counts: z.strictObject({
    chapters: z.number().int(),
    scenes: z.number().int(),
    paragraphs: z.number().int(),
    tables: z.number().int(),
    images: z.number().int(),
    footnotes: z.number().int(),
    endnotes: z.number().int(),
    words: z.number().int(),
  }),
  adapted: z.array(entrySchema),
  notExported: z.array(entrySchema),
  blocking: z.array(entrySchema.extend({ chapters: z.array(z.number().int()) })),
  exportable: z.boolean(),
});

export type ExportReport = z.infer<typeof exportReportSchema>;

const WORD_HIGHLIGHTS = new Set([
  '#FFFF00',
  '#00FF00',
  '#00FFFF',
  '#FF00FF',
  '#0000FF',
  '#FF0000',
  '#000080',
  '#008080',
  '#008000',
  '#800080',
  '#800000',
  '#808000',
  '#808080',
  '#C0C0C0',
]);

/** Ce que l'annexe d'importation garde et que Word ne reçoit pas. */
const ANNEX_NOT_EXPORTED: [string, string][] = [
  ['comments', 'Commentaires de l’importation Word : non exportés'],
  ['headers', 'En-têtes de l’importation Word : non exportés'],
  ['footers', 'Pieds de page de l’importation Word : remplacés par les numéros de page'],
  ['textboxes', 'Zones de texte de l’importation Word : non exportées'],
  ['equations', 'Équations de l’importation Word : non exportées'],
  ['shapes', 'Formes de l’importation Word : non exportées'],
  ['ole', 'Objets intégrés de l’importation Word : non exportés'],
];

function sizeOf(value: unknown): number {
  if (Array.isArray(value)) return value.length;
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value;
  return 0;
}

export type ExportFormat = 'docx' | 'pdf';

export interface ReportOptions {
  readonly format?: ExportFormat;
  /** PDF : le caractère a un dessin dans la police incorporée. */
  readonly covers?: (codePoint: number) => boolean;
}

export function exportReport(
  state: ManuscriptState,
  annex?: ImportAnnex,
  options: ReportOptions = {},
): ExportReport {
  const format = options.format ?? 'docx';
  const covers = options.covers;
  const counts = {
    chapters: state.chapters.length,
    scenes: 0,
    paragraphs: 0,
    tables: 0,
    images: 0,
    footnotes: 0,
    endnotes: 0,
    words: 0,
  };
  const adapted = new Map<string, { label: string; count: number }>();
  const forbidden = { count: 0, chapters: new Set<number>() };
  const missing = { count: 0, chapters: new Set<number>() };
  let chapterIndex = 0;

  const adapt = (code: string, label: string) => {
    const entry = adapted.get(code) ?? { label, count: 0 };
    entry.count += 1;
    adapted.set(code, entry);
  };

  const checkText = (text: string) => {
    if (hasForbiddenCharacter(text)) {
      forbidden.count += 1;
      forbidden.chapters.add(chapterIndex + 1);
    }

    // PDF : chaque caractère visible doit avoir son dessin dans Noto Serif.
    if (covers !== undefined) {
      for (const character of text) {
        const codePoint = character.codePointAt(0) ?? 0;

        if (codePoint > 0x20 && !covers(codePoint)) {
          missing.count += 1;
          missing.chapters.add(chapterIndex + 1);
          break;
        }
      }
    }

    counts.words += text.split(/\s+/u).filter((word) => word !== '').length;
  };

  const inlines = (content: readonly InlineNode[] | undefined) => {
    for (const inline of content ?? []) {
      if (inline.type === 'text') {
        checkText(inline.text);

        for (const mark of inline.marks ?? []) {
          if (
            format === 'docx' &&
            mark.type === 'highlight' &&
            !WORD_HIGHLIGHTS.has((mark.attrs?.color ?? '#FFFF00').toUpperCase())
          ) {
            adapt('HIGHLIGHT', 'Couleurs de surlignage : remplacées par la plus proche de Word');
          }
        }
      } else if (inline.type === 'note') {
        counts[inline.attrs.kind === 'footnote' ? 'footnotes' : 'endnotes'] += 1;

        for (const paragraph of inline.content) {
          inlines(paragraph.content);
        }
      }
    }
  };

  const block = (node: BlockNode) => {
    switch (node.type) {
      case 'paragraph':
        counts.paragraphs += 1;
        inlines(node.content);
        return;
      case 'heading':
        if (node.attrs.level < 3) {
          adapt('INNER_HEADING', 'Titres dans le texte d’une scène : exportés au niveau 3');
        }
        inlines(node.content);
        return;
      case 'blockquote':
        adapt('BLOCKQUOTE', 'Citations : exportées en paragraphes en retrait');
        for (const paragraph of node.content) {
          counts.paragraphs += 1;
          inlines(paragraph.content);
        }
        return;
      case 'bulletList':
      case 'orderedList':
        for (const item of node.content) {
          for (const paragraph of item.content) {
            counts.paragraphs += 1;
            inlines(paragraph.content);
          }
        }
        return;
      case 'table':
        counts.tables += 1;
        for (const row of node.content) {
          for (const cell of row.content) {
            for (const paragraph of cell.content) {
              inlines(paragraph.content);
            }
          }
        }
        return;
      case 'image':
        counts.images += 1;
        checkText(node.attrs.alt);
        checkText(node.attrs.caption ?? '');
        return;
      case 'sceneBreak':
      case 'pageBreak':
        return;
    }
  };

  for (const item of exportPlan(state)) {
    if (item.kind === 'chapter') {
      chapterIndex = item.index;
      checkText(item.title);

      if (state.chapters[item.index]?.title.trim() === '') {
        adapt('UNTITLED_CHAPTER', 'Chapitres sans titre : intitulés « Sans titre »');
      }
    } else if (item.kind === 'scene') {
      checkText(item.title);
    } else if (item.kind === 'separator') {
      adapt('SCENE_SEPARATOR', 'Scènes sans titre : séparées par « * * * »');
    } else {
      block(item.node);
    }
  }

  counts.scenes = state.chapters.reduce((total, chapter) => total + chapter.scenes.length, 0);

  const notExported: ExportReport['notExported'] = [];
  const content = (annex?.content ?? {}) as Record<string, unknown>;

  for (const [code, label] of ANNEX_NOT_EXPORTED) {
    const count = sizeOf(content[code]);

    if (count > 0) {
      notExported.push({ code: code.toUpperCase(), label, count });
    }
  }

  const links = sizeOf(content['links']);

  if (links > 0) {
    adapted.set('LINKS', {
      label: 'Liens de l’importation Word : texte gardé, adresse non exportée',
      count: links,
    });
  }

  if (format === 'pdf' && counts.footnotes > 0) {
    adapted.set('FOOTNOTES_CHAPTER_END', {
      label: 'Notes de bas de page : regroupées à la fin de leur chapitre',
      count: counts.footnotes,
    });
  }

  const sorted = (chapters: Set<number>) => [...chapters].sort((left, right) => left - right);
  const blocking: ExportReport['blocking'] = [];

  if (forbidden.count > 0) {
    blocking.push({
      code: 'FORBIDDEN_CHARACTER',
      label: 'Caractère invisible interdit dans un document : à retirer avant d’exporter',
      count: forbidden.count,
      chapters: sorted(forbidden.chapters),
    });
  }

  if (missing.count > 0) {
    blocking.push({
      code: 'GLYPH_MISSING',
      label: 'Caractère que la police du PDF ne sait pas afficher (émoji, autre écriture…)',
      count: missing.count,
      chapters: sorted(missing.chapters),
    });
  }

  return {
    format,
    counts,
    adapted: [...adapted].map(([code, entry]) => ({ code, ...entry })),
    notExported,
    blocking,
    exportable: blocking.length === 0,
  };
}
