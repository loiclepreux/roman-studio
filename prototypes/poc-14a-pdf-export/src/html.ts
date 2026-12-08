/**
 * Construction du document HTML et CSS (TECH-011 à 015, 020, 034).
 *
 * - Tout texte est échappé (contenu, attributs, chaînes CSS) : aucune
 *   balise, aucun attribut, aucune règle ne peut provenir de la source.
 * - Politique de sécurité du contenu : aucune ressource hors URL de
 *   données (polices, images) ; aucun script.
 * - Page A5 148 × 210 mm, marges fixes 18/15/20/15 mm (CSS Paged Media) ;
 *   en-tête et pied de page dans les boîtes de marge, hors zone de texte.
 * - Espaces significatifs conservés (white-space: pre-wrap), aucune
 *   césure automatique (aucun trait d'union ajouté), mots longs coupés.
 */
import { compatibleTextColor, PAGE, type ExportProfile } from './config.ts';
import { fontStack, type FontCatalog } from './fonts.ts';
import type { Inline, Unit } from './model.ts';

export interface HtmlImage {
  mime: 'image/png' | 'image/jpeg';
  bytes: Buffer;
}

export function escapeHtml(text: string): string {
  return text.replace(
    /[&<>"']/gu,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ??
      character,
  );
}

/** Chaîne CSS sûre : guillemets, barre oblique, retours et chevrons échappés. */
export function cssString(text: string): string {
  let out = '"';
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    if (
      character === '"' ||
      character === '\\' ||
      character === '<' ||
      character === '>' ||
      code < 0x20 ||
      code === 0x7f
    )
      out += `\\${code.toString(16)} `;
    else out += character;
  }
  return `${out}"`;
}

const ALIGN = new Set(['left', 'center', 'right', 'justify']);

function runs(content: readonly Inline[]): string {
  return content
    .map((inline) => {
      if ('break' in inline) return '<br>';
      let html = escapeHtml(inline.text);
      for (const mark of inline.marks) {
        if (mark === 'bold') html = `<b>${html}</b>`;
        else if (mark === 'italic') html = `<i>${html}</i>`;
        else if (mark === 'underline') html = `<u>${html}</u>`;
        else if (mark === 'strike') html = `<s>${html}</s>`;
        else if (mark === 'superscript') html = `<sup>${html}</sup>`;
        else if (mark === 'subscript') html = `<sub>${html}</sub>`;
        else if (
          mark === 'highlight' &&
          inline.highlight &&
          /^#[0-9a-fA-F]{6}$/u.test(inline.highlight)
        )
          html = `<mark style="background:${inline.highlight}">${html}</mark>`;
      }
      return html;
    })
    .join('');
}

function alignStyle(align: string | undefined): string {
  return align && ALIGN.has(align) ? `text-align:${align};` : '';
}

function unitHtml(unit: Unit, images: ReadonlyMap<string, HtmlImage>): string {
  switch (unit.kind) {
    case 'chapter':
      return '';
    case 'heading':
      return `<h${String(unit.level)} style="${alignStyle(unit.align)}">${runs(unit.inlines)}</h${String(unit.level)}>`;
    case 'paragraph': {
      const classes = [
        'p',
        unit.quote ? 'quote' : '',
        unit.keepWithNext ? 'keep' : '',
        unit.empty ? 'empty' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const indent = unit.indent ? `margin-left:${String(unit.indent * 6)}mm;` : '';
      // Paragraphe vide : ligne blanche portée par une espace insécable (marqueur généré).
      return `<p class="${classes}" style="${alignStyle(unit.align)}${indent}">${unit.empty ? '&#160;' : runs(unit.inlines)}</p>`;
    }
    case 'listItem':
      return `<div class="li" style="margin-left:${String(unit.level * 6)}mm;${alignStyle(unit.align)}"><span class="marker">${escapeHtml(unit.marker)}</span><span class="item">${unit.inlines.length === 0 ? '&#160;' : runs(unit.inlines)}</span></div>`;
    case 'scene':
      return `<p class="scene">${escapeHtml(unit.text)}</p>`;
    case 'pageBreak':
      return '<div class="page-break"></div>';
    case 'image': {
      const image = images.get(unit.assetId);
      if (!image) return '';
      return `<figure><img alt="${escapeHtml(unit.alt)}" width="${String(unit.width)}" height="${String(unit.height)}" src="data:${image.mime};base64,${image.bytes.toString('base64')}"></figure>`;
    }
    case 'table': {
      const columns = `<colgroup>${Array.from({ length: unit.grid }, () => `<col style="width:${(100 / unit.grid).toFixed(4)}%">`).join('')}</colgroup>`;
      const body = unit.rows
        .map(
          (row) =>
            `<tr>${row.map((cell) => `<td${cell.colspan > 1 ? ` colspan="${String(cell.colspan)}"` : ''}${cell.rowspan > 1 ? ` rowspan="${String(cell.rowspan)}"` : ''}>${cell.units.map((inner) => unitHtml(inner, images)).join('') || '<p class="p empty">&#160;</p>'}</td>`).join('')}</tr>`,
        )
        .join('');
      return `<table>${columns}<tbody>${body}</tbody></table>`;
    }
    case 'linearTable':
      return `<div class="linear">${unit.cells.map((cell) => `<div class="cell">${cell.units.map((inner) => unitHtml(inner, images)).join('') || '<p class="p empty">&#160;</p>'}</div>`).join('')}</div>`;
  }
}

export interface HtmlInput {
  units: readonly Unit[];
  profile: ExportProfile;
  title: string;
  fonts: FontCatalog;
  images: ReadonlyMap<string, HtmlImage>;
}

export function buildHtml(input: HtmlInput): string {
  const { profile } = input;
  const family = fontStack(input.fonts, profile.allowFallbackFonts);
  const color = compatibleTextColor(profile.textColor) ? profile.textColor : '#000000';
  const m = PAGE.margins;
  const header = profile.header
    ? `@top-center{content:${cssString(profile.header)};font-family:${family};font-size:8pt;color:#000;vertical-align:middle}`
    : '';
  const footer = profile.footerPageNumbers
    ? `@bottom-center{content:counter(page);font-family:${family};font-size:8pt;color:#000;vertical-align:middle}`
    : '';
  const css = `${input.fonts.css()}
@page{size:${String(PAGE.widthMm)}mm ${String(PAGE.heightMm)}mm;margin:${String(m.top)}mm ${String(m.right)}mm ${String(m.bottom)}mm ${String(m.left)}mm;background:#fff;${header}${footer}}
html,body{margin:0;padding:0;background:#fff}
body{font-family:${family};font-size:${String(profile.bodySize)}pt;line-height:${String(profile.lineSpacing)};color:${color};font-kerning:normal;font-variant-ligatures:none;hyphens:manual;orphans:2;widows:2}
p,h1,h2,h3,h4,h5,h6,.li{white-space:pre-wrap;overflow-wrap:anywhere;word-break:normal}
p{margin:0 0 ${String(profile.paragraphSpacingPt)}pt 0}
p.p{text-indent:${String(profile.firstLineIndentMm)}mm;text-align:justify}
p.empty{text-indent:0}
p.quote{margin-left:10mm;margin-right:10mm;text-indent:0}
p.keep{break-after:avoid}
p.scene{text-align:center;text-indent:0;margin:6pt 0}
h1,h2,h3,h4,h5,h6{font-weight:700;break-after:avoid;break-inside:avoid;margin:0 0 6pt 0;line-height:1.25}
h1{font-size:${String(profile.headingSize)}pt;margin-bottom:12pt}
h2{font-size:${String(Math.max(profile.bodySize + 2, profile.headingSize - 4))}pt}
h3,h4,h5,h6{font-size:${String(profile.bodySize + 1)}pt}
section.chapter+section.chapter{${profile.chapterNewPage ? 'break-before:page' : ''}}
.page-break{break-after:page;height:0;margin:0}
.li{display:flex;text-indent:0}
.li .marker{flex:0 0 7mm;white-space:nowrap}
.li .item{flex:1 1 auto;min-width:0}
figure{margin:4pt 0;text-align:center;break-inside:avoid;break-after:avoid}
figure img{max-width:100%;max-height:150mm;width:auto;height:auto;object-fit:contain}
table{width:100%;table-layout:fixed;border-collapse:collapse;margin:4pt 0}
tr{break-inside:avoid}
td{border:0.5pt solid #000;padding:2pt 3pt;vertical-align:top;overflow-wrap:anywhere}
td p.p{text-indent:0;text-align:left}
.linear{margin:4pt 0}
.linear .cell{border-left:0.5pt solid #000;padding:1pt 0 1pt 3pt;margin:0 0 2pt 0}
.linear p.p{text-indent:0;text-align:left}
u{text-decoration:underline}
s{text-decoration:line-through}
mark{color:inherit}`;
  const chapters: string[] = [];
  let current: string[] | null = null;
  for (const unit of input.units) {
    if (unit.kind === 'chapter') {
      current = [];
      chapters.push('');
      continue;
    }
    current ??= [];
    if (chapters.length === 0) chapters.push('');
    current.push(unitHtml(unit, input.images));
    chapters[chapters.length - 1] = current.join('\n');
  }
  const body = chapters
    .map((content) => `<section class="chapter">${content}</section>`)
    .join('\n');
  const csp =
    "default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'none'; connect-src 'none'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";
  const language = profile.language.split('-')[0] ?? 'fr';
  return `<!DOCTYPE html>\n<html lang="${escapeHtml(language)}"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><title>${escapeHtml(input.title)}</title><style>${css}</style></head><body>\n${body}\n</body></html>\n`;
}
