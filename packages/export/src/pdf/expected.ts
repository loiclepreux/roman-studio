/**
 * Texte attendu d'un PDF (L09.02) : ce que le lecteur doit trouver, dans
 * l'ordre, d'après le roman lui-même (et non d'après le HTML produit).
 * Sert au validateur indépendant, qui le compare au texte relu dans le
 * PDF par pdf.js.
 */
import type { BlockNode, InlineNode } from '@roman-studio/shared';
import type { ManuscriptState } from '@roman-studio/writing';

import { DEFAULT_STYLE, type ExportStyle } from '../config.ts';

export { DEFAULT_STYLE };
import { exportPlan } from '../plan.ts';
import { ENDNOTES_TITLE, listMarker, NOTES_TITLE, noteNumber } from './layout.ts';

export interface ExpectedPdf {
  /** Textes dans l'ordre de lecture. */
  readonly texts: readonly string[];
  /** Nombre de chapitres (titre 1), section des notes de fin comprise. */
  readonly sections: number;
  readonly images: number;
}

export function expectedPdf(
  state: ManuscriptState,
  style: ExportStyle = DEFAULT_STYLE,
): ExpectedPdf {
  const texts: string[] = [];
  let chapterNotes: string[] = [];
  const endnotes: string[] = [];
  let footnoteCount = 0;
  let endnoteCount = 0;
  let sections = 0;
  let images = 0;

  const inline = (content: readonly InlineNode[] | undefined): string =>
    (content ?? [])
      .map((node) => {
        if (node.type === 'text') return node.text;
        if (node.type === 'hardBreak') return '\n';

        const footnote = node.attrs.kind === 'footnote';
        const label = noteNumber(node.attrs.kind, footnote ? ++footnoteCount : ++endnoteCount);
        const body = node.content.map((paragraph) => inline(paragraph.content));
        (footnote ? chapterNotes : endnotes).push(`${label}.`, ...body);
        return label;
      })
      .join('');

  const block = (node: BlockNode) => {
    switch (node.type) {
      case 'paragraph':
      case 'heading':
        texts.push(inline(node.content));
        return;
      case 'blockquote':
        for (const paragraph of node.content) texts.push(inline(paragraph.content));
        return;
      case 'bulletList':
      case 'orderedList': {
        const start = node.type === 'orderedList' ? (node.attrs?.start ?? 1) : 1;
        node.content.forEach((item, index) => {
          item.content.forEach((paragraph, position) => {
            if (position === 0) texts.push(listMarker(node.type, start + index));
            texts.push(inline(paragraph.content));
          });
        });
        return;
      }
      case 'sceneBreak':
        texts.push(style.sceneSeparator);
        return;
      case 'pageBreak':
        return;
      case 'table':
        for (const row of node.content) {
          for (const cell of row.content) {
            for (const paragraph of cell.content) texts.push(inline(paragraph.content));
          }
        }
        return;
      case 'image':
        images += 1;
        texts.push(node.attrs.caption ?? '');
        return;
    }
  };

  const closeChapter = () => {
    if (chapterNotes.length > 0) texts.push(NOTES_TITLE, ...chapterNotes);
    chapterNotes = [];
  };

  for (const item of exportPlan(state)) {
    if (item.kind === 'chapter') {
      if (sections > 0) closeChapter();
      sections += 1;
      texts.push(item.title);
    } else if (item.kind === 'scene') {
      texts.push(item.title);
    } else if (item.kind === 'separator') {
      texts.push(style.sceneSeparator);
    } else {
      block(item.node);
    }
  }

  closeChapter();

  if (endnotes.length > 0) {
    sections += 1;
    texts.push(ENDNOTES_TITLE, ...endnotes);
  }

  return { texts, sections, images };
}

/** Forme comparable : Unicode normalisé (NFC), sans aucun espace ni retour. */
export function comparable(text: string): string {
  return text.normalize('NFC').replace(/\s+/gu, '');
}
