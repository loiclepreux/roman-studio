/**
 * Document HTML du PDF (L09.02, repris du POC-14A ; REQ-FUN-064.01).
 *
 * Même mise en page que le Word (manuscrit A4) :
 * - page A4, marges de 25 mm, numéro de page centré en bas ;
 * - Noto Serif 12, interligne 1,5 ; chapitre sur une nouvelle page ;
 * - chapitres en titre 1, scènes en titre 2, séparateur « * * * » ;
 * - notes de bas de page regroupées à la fin de leur chapitre (Chromium
 *   ne sait pas les placer en bas de page ; choix de l'auteur du
 *   2026-12-18), notes de fin à la fin du document.
 *
 * Sécurité : tout texte est échappé ; aucun script ; politique de
 * sécurité du contenu qui n'admet que les URL de données (polices,
 * images). Rien ne vient de l'extérieur du roman.
 */
import type { BlockNode, InlineNode } from '@roman-studio/shared';
import type { ManuscriptState } from '@roman-studio/writing';

import { DEFAULT_STYLE, type ExportStyle } from '../config.ts';
import type { ExportImage } from '../build.ts';
import { ExportError } from '../errors.ts';
import { exportPlan, hasForbiddenCharacter, innerHeadingLevel } from '../plan.ts';
import { PDF_FONT_FAMILY, type PdfFonts } from './fonts.ts';
import { listMarker, NOTES_TITLE, ENDNOTES_TITLE, noteNumber } from './layout.ts';

export interface PdfHtmlInput {
  readonly title: string;
  readonly state: ManuscriptState;
  readonly images: ReadonlyMap<string, ExportImage>;
  readonly fonts: PdfFonts;
  readonly style?: ExportStyle;
}

/** Marge de la page, en millimètres (25 mm, comme le Word). */
export const PDF_MARGIN_MM = 25;

export function escapeHtml(text: string): string {
  if (hasForbiddenCharacter(text)) {
    throw new ExportError('BLOCKED', 'Caractère interdit dans le document.');
  }

  return text.replace(
    /[&<>"']/gu,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ??
      character,
  );
}

const ALIGN = new Set(['left', 'center', 'right', 'justify']);
const COLOR = /^#[0-9a-fA-F]{6}$/u;

type Paragraphish = {
  readonly attrs?:
    | {
        readonly textAlign?: string | undefined;
        readonly indent?: number | undefined;
        readonly keepWithNext?: boolean | undefined;
      }
    | undefined;
  readonly content?: readonly InlineNode[] | undefined;
};

function paragraphStyle(attrs: Paragraphish['attrs']): string {
  let style = '';
  if (attrs?.textAlign !== undefined && ALIGN.has(attrs.textAlign)) {
    style += `text-align:${attrs.textAlign};`;
  }
  if (attrs?.indent !== undefined && attrs.indent > 0) {
    style += `margin-left:${String(attrs.indent * 12.7)}mm;`;
  }
  return style === '' ? '' : ` style="${style}"`;
}

const keep = (attrs: Paragraphish['attrs']) => (attrs?.keepWithNext === true ? ' keep' : '');

export function buildPdfHtml(input: PdfHtmlInput): string {
  const style = input.style ?? DEFAULT_STYLE;
  let footnotes = 0;
  let endnotes = 0;
  /** Notes de bas de page du chapitre en cours, et notes de fin du document. */
  let chapterNotes: string[] = [];
  const endnoteList: string[] = [];

  const inlines = (content: readonly InlineNode[] | undefined): string =>
    (content ?? [])
      .map((inline) => {
        if (inline.type === 'hardBreak') return '<br>';

        if (inline.type === 'note') {
          const footnote = inline.attrs.kind === 'footnote';
          const number = footnote ? (footnotes += 1) : (endnotes += 1);
          const label = noteNumber(inline.attrs.kind, number);
          const body = inline.content
            .map((paragraph, index) => {
              const text = inlines(paragraph.content);
              return `<p class="note"${paragraphStyle(paragraph.attrs)}>${index === 0 ? `<span class="label">${label}.</span> ` : ''}${text}</p>`;
            })
            .join('');
          (footnote ? chapterNotes : endnoteList).push(
            body === '' ? `<p class="note"><span class="label">${label}.</span></p>` : body,
          );
          return `<sup class="call">${label}</sup>`;
        }

        let html = escapeHtml(inline.text);

        for (const mark of inline.marks ?? []) {
          if (mark.type === 'bold') html = `<b>${html}</b>`;
          else if (mark.type === 'italic') html = `<i>${html}</i>`;
          else if (mark.type === 'underline') html = `<u>${html}</u>`;
          else if (mark.type === 'strike') html = `<s>${html}</s>`;
          else if (mark.type === 'superscript') html = `<sup>${html}</sup>`;
          else if (mark.type === 'subscript') html = `<sub>${html}</sub>`;
          else if (mark.type === 'highlight') {
            const color = mark.attrs?.color ?? '#FFFF00';
            html = `<mark style="background:${COLOR.test(color) ? color : '#FFFF00'}">${html}</mark>`;
          }
        }

        return html;
      })
      .join('');

  const paragraph = (node: Paragraphish, className = 'p') =>
    `<p class="${className}${keep(node.attrs)}"${paragraphStyle(node.attrs)}>${inlines(node.content) || '&#160;'}</p>`;

  const image = (node: Extract<BlockNode, { type: 'image' }>) => {
    const asset = input.images.get(node.attrs.asset);

    if (asset === undefined) {
      throw new ExportError('SOURCE_CHANGED', 'Image du roman introuvable.');
    }

    const width =
      node.attrs.width === undefined ? '' : ` style="width:${String(node.attrs.width)}%"`;
    const caption =
      node.attrs.caption === undefined || node.attrs.caption === ''
        ? ''
        : `<figcaption>${escapeHtml(node.attrs.caption)}</figcaption>`;
    return `<figure><img alt="${escapeHtml(node.attrs.alt)}"${width} src="data:${asset.mediaType};base64,${asset.bytes.toString('base64')}">${caption}</figure>`;
  };

  const block = (node: BlockNode): string => {
    switch (node.type) {
      case 'paragraph':
        return paragraph(node);
      case 'heading': {
        const level = String(innerHeadingLevel(node.attrs.level));
        return `<h${level} class="${keep(node.attrs).trim()}"${paragraphStyle(node.attrs)}>${inlines(node.content)}</h${level}>`;
      }
      case 'blockquote':
        return node.content.map((quoted) => paragraph(quoted, 'p quote')).join('');
      case 'bulletList':
      case 'orderedList': {
        const start = node.type === 'orderedList' ? (node.attrs?.start ?? 1) : 1;
        return node.content
          .map((item, index) =>
            item.content
              .map((itemParagraph, position) => {
                const marker =
                  position === 0 ? escapeHtml(listMarker(node.type, start + index)) : '';
                return `<div class="li${keep(itemParagraph.attrs)}"><span class="marker">${marker}</span><span class="item">${inlines(itemParagraph.content) || '&#160;'}</span></div>`;
              })
              .join(''),
          )
          .join('');
      }
      case 'sceneBreak':
        return `<p class="scene">${escapeHtml(style.sceneSeparator)}</p>`;
      case 'pageBreak':
        return '<div class="page-break"></div>';
      case 'table': {
        const rows = node.content
          .map((row, rowIndex) => {
            const tag = rowIndex === 0 && node.attrs?.headerRow === true ? 'th' : 'td';
            const cells = row.content
              .map((cell) => {
                const colspan = cell.attrs?.colspan ?? 1;
                const rowspan = cell.attrs?.rowspan ?? 1;
                const body =
                  cell.content.map((cellParagraph) => paragraph(cellParagraph)).join('') ||
                  '<p class="p">&#160;</p>';
                return `<${tag}${colspan > 1 ? ` colspan="${String(colspan)}"` : ''}${rowspan > 1 ? ` rowspan="${String(rowspan)}"` : ''}>${body}</${tag}>`;
              })
              .join('');
            return `<tr>${cells}</tr>`;
          })
          .join('');
        return `<table><tbody>${rows}</tbody></table>`;
      }
      case 'image':
        return image(node);
    }
  };

  const chapters: string[] = [];
  let current: string[] | undefined;

  const closeChapter = () => {
    if (current === undefined) return;
    if (chapterNotes.length > 0) {
      current.push(
        `<section class="notes"><p class="notes-title">${NOTES_TITLE}</p>${chapterNotes.join('')}</section>`,
      );
    }
    chapters.push(`<section class="chapter">${current.join('\n')}</section>`);
    chapterNotes = [];
  };

  for (const item of exportPlan(input.state)) {
    if (item.kind === 'chapter') {
      closeChapter();
      current = [`<h1>${escapeHtml(item.title)}</h1>`];
    } else if (item.kind === 'scene') {
      current?.push(`<h2>${escapeHtml(item.title)}</h2>`);
    } else if (item.kind === 'separator') {
      current?.push(`<p class="scene">${escapeHtml(style.sceneSeparator)}</p>`);
    } else {
      current?.push(block(item.node));
    }
  }

  closeChapter();

  if (endnoteList.length > 0) {
    chapters.push(
      `<section class="chapter endnotes"><h1>${ENDNOTES_TITLE}</h1>${endnoteList.join('')}</section>`,
    );
  }

  const fontFaces = input.fonts.faces
    .map(
      (face) =>
        `@font-face{font-family:'${PDF_FONT_FAMILY}';font-weight:${String(face.weight)};font-style:${face.style};src:url(data:font/woff2;base64,${face.bytes.toString('base64')}) format('woff2');unicode-range:${face.ranges.map(([low, high]) => (low === high ? `U+${low.toString(16)}` : `U+${low.toString(16)}-${high.toString(16)}`)).join(',')}}`,
    )
    .join('\n');
  const footer = style.pageNumbers
    ? `@bottom-center{content:counter(page);font-family:'${PDF_FONT_FAMILY}';font-size:${String(style.size - 2)}pt}`
    : '';
  const css = `${fontFaces}
@page{size:210mm 297mm;margin:${String(PDF_MARGIN_MM)}mm;${footer}}
html,body{margin:0;padding:0;background:#fff;color:#000}
body{font-family:'${PDF_FONT_FAMILY}';font-size:${String(style.size)}pt;line-height:${String(style.lineSpacing)};font-variant-ligatures:none;font-kerning:normal;hyphens:manual;orphans:2;widows:2;tab-size:4}
p,h1,h2,h3,h4,h5,h6,.li{white-space:pre-wrap;overflow-wrap:anywhere;margin:0 0 6pt 0}
h1,h2,h3,h4,h5,h6{font-weight:700;break-after:avoid;break-inside:avoid;line-height:1.25}
h1{font-size:${String(style.chapterTitleSize)}pt;margin:0 0 18pt 0}
h2{font-size:${String(style.sceneTitleSize)}pt;margin:12pt 0 9pt 0}
h3,h4,h5,h6{font-size:${String(style.size + 1)}pt;margin:9pt 0 6pt 0}
${style.chapterOnNewPage ? 'section.chapter+section.chapter{break-before:page}' : ''}
.keep{break-after:avoid}
p.quote{margin-left:12.7mm;margin-right:12.7mm}
p.scene{text-align:center;margin:6pt 0}
.page-break{break-after:page;height:0;margin:0}
.li{display:flex}
.li .marker{flex:0 0 8mm;white-space:nowrap}
.li .item{flex:1 1 auto;min-width:0}
figure{margin:6pt 0;text-align:center;break-inside:avoid}
figure img{max-width:100%;max-height:200mm;height:auto}
figcaption{font-style:italic;font-size:${String(style.size - 1)}pt;margin-top:3pt}
table{width:100%;table-layout:fixed;border-collapse:collapse;margin:6pt 0}
tr{break-inside:avoid}
td,th{border:0.5pt solid #000;padding:2pt 4pt;vertical-align:top;text-align:left;font-weight:400;overflow-wrap:anywhere}
th{font-weight:700}
td p,th p{margin:0}
sup.call{font-size:0.7em;line-height:0}
section.notes{margin-top:18pt;border-top:0.5pt solid #000;padding-top:6pt}
p.notes-title{font-weight:700;margin-bottom:6pt}
p.note{font-size:${String(style.size - 2)}pt;line-height:1.3}
u{text-decoration:underline}
s{text-decoration:line-through}
mark{color:inherit}`;
  const csp =
    "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'none'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

  // Roman vide : une page blanche, numérotée comme les autres (Chromium
  // n'imprime pas le pied d'une page sans contenu).
  const body = chapters.length === 0 ? '<p class="p">&#160;</p>' : chapters.join('\n');

  return `<!DOCTYPE html>\n<html lang="fr"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><title>${escapeHtml(input.title)}</title><style>${css}</style></head><body>\n${body}\n</body></html>\n`;
}
