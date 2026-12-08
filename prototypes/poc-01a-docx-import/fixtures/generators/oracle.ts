/**
 * Oracle indépendant (§ 19.2) : calculé à partir de la spécification qui a
 * servi à générer le document, sans aucun code de l'importeur.
 *
 * Représentation explicite (§ 19.4) : chaque paragraphe du flux principal
 * est un jeton ; « ⟨PAGE⟩ » et « ⟨SECTION:type⟩ » sont des jetons
 * structurels. Aucune normalisation : la comparaison est exacte.
 */
import type { DocSpec, Fmt, SBlock, SPara, SRun, STable } from './docxSpec.ts';

export type Mode = 'final' | 'original';

export interface MarkedChar {
  text: string;
  marks: string;
}

export interface Oracle {
  main: string[];
  /** Texte des cellules, par tableau (ordre d'apparition), ordre ligne par ligne. */
  cells: string[][];
  footnotes: Map<number, string>;
  endnotes: Map<number, string>;
  comments: Map<number, { author: string; text: string }>;
  headers: string[];
  footers: string[];
  textboxes: string[];
  toc: string[];
  equations: string[];
  headings: { level: number; text: string }[];
  chapters: string[];
  sceneBreaks: number;
  lists: { type: 'bulletList' | 'orderedList'; items: number; maxDepth: number; start?: number }[];
  /** Mise en forme attendue du flux principal : un segment par jeton. */
  marks: MarkedChar[][];
  images: number;
  tables: number;
}

const SEPARATOR = /^\s*(?:(?:\*\s*){3,}|(?:\*\s+){2}\*|⁂|❧|#|§|◆|(?:~\s*){3})\s*$/u;

function marksOf(fmt: Fmt, inherited: Fmt): string {
  // Une propriété absente (undefined) hérite : seule une valeur explicite surcharge.
  const merged: Fmt = { ...inherited };
  for (const [key, value] of Object.entries(fmt))
    if (value !== undefined) (merged as Record<string, unknown>)[key] = value;
  const marks: string[] = [];
  if (merged.b) marks.push('bold');
  if (merged.i) marks.push('italic');
  if (merged.u) marks.push('underline');
  if (merged.s || merged.ds) marks.push('strike');
  if (merged.sup) marks.push('superscript');
  if (merged.sub) marks.push('subscript');
  if (merged.hl) marks.push('highlight');
  return marks.join(',');
}

interface Piece {
  kind: 'text' | 'page';
  text: string;
  marks: MarkedChar[];
}

export class OracleBuilder {
  private readonly spec: DocSpec;
  private readonly mode: Mode;
  readonly oracle: Oracle;

  constructor(spec: DocSpec, mode: Mode = 'final') {
    this.spec = spec;
    this.mode = mode;
    this.oracle = {
      main: [],
      cells: [],
      footnotes: new Map(),
      endnotes: new Map(),
      comments: new Map(),
      headers: [],
      footers: [],
      textboxes: [],
      toc: [],
      equations: [],
      headings: [],
      chapters: [],
      sceneBreaks: 0,
      lists: [],
      marks: [],
      images: 0,
      tables: 0,
    };
  }

  private styleFmt(id: string | undefined): Fmt {
    const chain: Fmt[] = [];
    const seen = new Set<string>();
    let current = id;
    while (current && !seen.has(current)) {
      seen.add(current);
      const style = this.spec.styles?.find((item) => item.id === current);
      if (!style) break;
      chain.unshift(style.fmt ?? {});
      current = style.basedOn;
    }
    return Object.assign({}, ...chain) as Fmt;
  }

  private headingLevel(para: SPara): number | undefined {
    const seen = new Set<string>();
    let current = para.style;
    while (current && !seen.has(current)) {
      seen.add(current);
      const style = this.spec.styles?.find((item) => item.id === current);
      if (!style) break;
      if (style.outline !== undefined) return style.outline + 1;
      const match = /^(?:heading|titre)\s*(\d)$/iu.exec(style.name);
      if (match?.[1]) return Number(match[1]);
      current = style.basedOn;
    }
    return undefined;
  }

  /** Pièces d'un paragraphe (texte et sauts de page), selon la représentation. */
  pieces(
    runs: readonly SRun[],
    base: Fmt,
    out: Piece[] = [{ kind: 'text', text: '', marks: [] }],
    side: { textboxes: string[]; equations: string[] } = this.oracle,
  ): Piece[] {
    const append = (text: string, marks: string): void => {
      const current = out.at(-1);
      if (!current) return;
      current.text += text;
      current.marks.push({ text, marks });
    };
    for (const run of runs) {
      if ('t' in run)
        append(
          run.t,
          marksOf(
            Object.assign(
              this.styleFmt(run.rStyle),
              Object.fromEntries(Object.entries(run).filter(([, value]) => value !== undefined)),
            ),
            base,
          ),
        );
      else if ('tab' in run) append('\t', marksOf({}, base));
      else if ('br' in run || 'cr' in run || 'col' in run) append('\n', '');
      else if ('soft' in run) append('­', marksOf({}, base));
      else if ('nbh' in run) append('‑', marksOf({}, base));
      else if ('sym' in run)
        append(String.fromCodePoint(Number.parseInt(run.sym, 16)), marksOf({}, base));
      else if ('page' in run) {
        out.push({ kind: 'page', text: '', marks: [] });
        out.push({ kind: 'text', text: '', marks: [] });
      } else if ('ins' in run || 'moveTo' in run) {
        if (this.mode === 'final')
          this.pieces('ins' in run ? run.ins : run.moveTo, base, out, side);
      } else if ('del' in run || 'moveFrom' in run) {
        if (this.mode === 'original')
          this.pieces('del' in run ? run.del : run.moveFrom, base, out, side);
      } else if ('field' in run) this.pieces(run.result, base, out, side);
      else if ('link' in run) this.pieces(run.runs, base, out, side);
      else if ('textbox' in run)
        side.textboxes.push(run.textbox.map((para) => this.plain(para)).join('\n'));
      else if ('math' in run) side.equations.push(run.math);
      else if ('image' in run) this.oracle.images += 1;
    }
    return out;
  }

  /** Texte d'un paragraphe hors flux (notes, commentaires, cellules) : sauts de page ignorés. */
  plain(para: SPara): string {
    return this.pieces(para.runs, this.styleFmt(para.style), undefined, {
      textboxes: [],
      equations: [],
    })
      .filter((piece) => piece.kind === 'text')
      .map((piece) => piece.text)
      .join('');
  }

  private paragraphTokens(para: SPara): {
    tokens: string[];
    marks: MarkedChar[][];
    hasPage: boolean;
  } {
    const tokens: string[] = [];
    const marks: MarkedChar[][] = [];
    if (para.pageBreakBefore) {
      tokens.push('⟨PAGE⟩');
      marks.push([]);
    }
    const pieces = this.pieces(para.runs, this.styleFmt(para.style));
    const hasPage = pieces.some((piece) => piece.kind === 'page');
    for (const piece of pieces) {
      if (piece.kind === 'page') {
        tokens.push('⟨PAGE⟩');
        marks.push([]);
      } else if (!hasPage || piece.text !== '') {
        tokens.push(piece.text);
        marks.push(piece.marks);
      }
    }
    if (para.section) {
      tokens.push(`⟨SECTION:${para.section}⟩`);
      marks.push([]);
    }
    return { tokens, marks, hasPage };
  }

  private listType(id: number): 'bulletList' | 'orderedList' {
    const num = this.spec.numbering?.find((item) => item.id === id);
    return num?.levels[0]?.fmt === 'bullet' ? 'bulletList' : 'orderedList';
  }

  flow(blocks: readonly SBlock[], inToc = false): void {
    let list: { id: number; abstract: number; info: Oracle['lists'][number] } | undefined;
    for (const block of blocks) {
      if ('table' in block) {
        list = undefined;
        this.table(block);
        continue;
      }
      if ('sdt' in block) {
        list = undefined;
        if (block.toc) {
          for (const item of block.sdt)
            if (!('table' in item) && !('sdt' in item)) this.oracle.toc.push(this.plain(item));
        } else {
          this.flow(block.sdt, inToc);
        }
        continue;
      }
      const para = block;
      const { tokens, marks, hasPage } = this.paragraphTokens(para);
      if (para.num && !hasPage) {
        const num = this.spec.numbering?.find((item) => item.id === para.num?.id);
        const continues =
          list &&
          num &&
          num.abstract === list.abstract &&
          (num.id === list.id || num.restart === undefined);
        if (!continues || !list) {
          const info: Oracle['lists'][number] = {
            type: this.listType(para.num.id),
            items: 0,
            maxDepth: 0,
          };
          if (info.type === 'orderedList') info.start = num?.restart ?? num?.levels[0]?.start ?? 1;
          this.oracle.lists.push(info);
          list = { id: para.num.id, abstract: num?.abstract ?? -1, info };
        }
        list.info.items += 1;
        list.info.maxDepth = Math.max(list.info.maxDepth, para.num.lvl);
        this.oracle.main.push(...tokens);
        this.oracle.marks.push(...marks);
        if (para.section) list = undefined;
        continue;
      }
      list = undefined;
      const level = this.headingLevel(para);
      const text = tokens.find((token) => !token.startsWith('⟨')) ?? '';
      if (level !== undefined && !hasPage && text.trim() !== '') {
        this.oracle.headings.push({ level, text });
        if (level === 1) this.oracle.chapters.push(text.replace(/\s+/gu, ' ').trim().slice(0, 200));
      } else if (level === undefined && !hasPage && SEPARATOR.test(text)) {
        this.oracle.sceneBreaks += 1;
      }
      this.oracle.main.push(...tokens);
      this.oracle.marks.push(...marks);
    }
  }

  private cellText(blocks: readonly SBlock[]): string {
    const lines: string[] = [];
    for (const block of blocks) {
      if ('table' in block) this.table(block);
      else if ('sdt' in block) lines.push(this.cellText(block.sdt));
      else lines.push(this.plain(block));
    }
    return lines.join('\n');
  }

  private table(table: STable): void {
    const cells: string[] = [];
    this.oracle.tables += 1;
    this.oracle.cells.push(cells);
    for (const row of table.rows) {
      for (const cell of row.cells) {
        const last = cell.content.at(-1);
        const tail = !last || 'table' in last || 'sdt' in last;
        const direct = cell.content.filter((item) => !('table' in item));
        const text = this.cellText(cell.content);
        // Paragraphe vide final ajouté par le générateur après un tableau imbriqué.
        cells.push(tail ? (direct.length > 0 ? `${text}\n` : '') : text);
      }
    }
  }

  build(): Oracle {
    this.flow(this.spec.blocks);
    for (const note of this.spec.footnotes ?? [])
      this.oracle.footnotes.set(note.id, note.paras.map((para) => this.plain(para)).join('\n'));
    for (const note of this.spec.endnotes ?? [])
      this.oracle.endnotes.set(note.id, note.paras.map((para) => this.plain(para)).join('\n'));
    for (const comment of this.spec.comments ?? [])
      this.oracle.comments.set(comment.id, {
        author: comment.author,
        text: comment.paras.map((para) => this.plain(para)).join('\n'),
      });
    this.oracle.headers = (this.spec.headers ?? []).map((item) =>
      item.paras.map((para) => this.plain(para)).join('\n'),
    );
    this.oracle.footers = (this.spec.footers ?? []).map((item) =>
      item.paras.map((para) => this.plain(para)).join('\n'),
    );
    return this.oracle;
  }
}

export function oracleOf(spec: DocSpec, mode: Mode = 'final'): Oracle {
  return new OracleBuilder(spec, mode).build();
}

/** Distance d'édition (Levenshtein) bornée, pour mesurer un écart (CRIT-048). */
export function editDistance(left: string, right: string): number {
  if (left === right) return 0;
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let i = 1; i <= left.length; i += 1) {
    let diagonal = previous[0] ?? 0;
    previous[0] = i;
    for (let j = 1; j <= right.length; j += 1) {
      const above = previous[j] ?? 0;
      previous[j] = Math.min(
        above + 1,
        (previous[j - 1] ?? 0) + 1,
        diagonal + (left[i - 1] === right[j - 1] ? 0 : 1),
      );
      diagonal = above;
    }
  }
  return previous[right.length] ?? 0;
}
