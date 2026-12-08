/**
 * Modèle intermédiaire typé (TECH-005) : RS-DOC + annexe D14 + profil
 * vers une suite d'unités de mise en page, indépendante du moteur PDF.
 *
 * Règles (déclarées dans le rapport de compatibilité) :
 * - intitulé de chapitre ajouté s'il n'ouvre pas déjà le chapitre ;
 * - séparateur entre deux scènes sans séparateur explicite ;
 * - paragraphe vide : ligne blanche portée par une espace insécable
 *   (marqueur généré, invisible, distinct du texte source) ;
 * - listes : marqueurs générés (« 1. », « • ») ;
 * - tableaux : cellules en ordre de lecture ; tableau imbriqué aplati
 *   dans sa cellule ; fusions conservées (colspan, rowspan) ; tableau
 *   dont une ligne ne tient pas sur une page linéarisé (TBL-014) ;
 * - illustrations PNG/JPEG en figure après le bloc qui les ancre ;
 * - sauts de section : saut de page ; sections continues ignorées ;
 * - notes non exportées, commentaires exclus, liens en texte simple.
 */
import { blockPlainText, type BlockNode } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import type { Annex } from '../../poc-01a-docx-import/src/analyze.ts';
import { assetIdOf, type ValidatedSource } from '../../poc-01b-docx-export/src/source.ts';
import { mmToPt, PAGE, type ExportProfile } from './config.ts';

export type Mark =
  'bold' | 'italic' | 'underline' | 'strike' | 'superscript' | 'subscript' | 'highlight';

export interface Run {
  text: string;
  marks: Mark[];
  highlight?: string;
}

export type Inline = Run | { break: true };

export type Unit =
  | { kind: 'chapter'; first: boolean }
  | { kind: 'heading'; level: number; inlines: Inline[]; align?: string }
  | {
      kind: 'paragraph';
      inlines: Inline[];
      align?: string;
      indent?: number;
      keepWithNext?: boolean;
      quote?: boolean;
      empty: boolean;
    }
  | { kind: 'listItem'; marker: string; level: number; inlines: Inline[]; align?: string }
  | { kind: 'scene'; text: string }
  | { kind: 'pageBreak' }
  | { kind: 'image'; assetId: string; width: number; height: number; alt: string }
  | { kind: 'table'; rows: TableCellModel[][]; grid: number }
  /** Tableau dont une ligne dépasse la hauteur d'une page : cellules en ordre de lecture (TBL-014). */
  | { kind: 'linearTable'; cells: TableCellModel[] };

export interface TableCellModel {
  colspan: number;
  rowspan: number;
  units: Unit[];
}

type RsInline =
  | { type: 'text'; text: string; marks?: { type: string; attrs?: { color?: string | null } }[] }
  | { type: 'hardBreak' };

/** Puces présentes dans Noto Serif (aucune police de substitution). */
export const BULLETS = ['\u2022', '\u2013', '\u00B7'] as const;

export interface ModelInput {
  source: ValidatedSource;
  profile: ExportProfile;
  /** Ressources exportables (PNG, JPEG) : identifiant → dimensions. */
  images: ReadonlyMap<string, { width: number; height: number }>;
}

function inlines(content: readonly RsInline[] | undefined): Inline[] {
  return (content ?? []).map((inline) => {
    if (inline.type === 'hardBreak') return { break: true };
    const marks: Mark[] = [];
    let highlight: string | undefined;
    for (const mark of inline.marks ?? []) {
      if (['bold', 'italic', 'underline', 'strike', 'superscript', 'subscript'].includes(mark.type))
        marks.push(mark.type as Mark);
      if (mark.type === 'highlight') {
        marks.push('highlight');
        highlight = mark.attrs?.color ?? '#FFFF00';
      }
    }
    return highlight ? { text: inline.text, marks, highlight } : { text: inline.text, marks };
  });
}

/** Numérotation des listes : compteur par niveau, remis à zéro sous un niveau supérieur. */
export function listMarkers(levels: readonly number[], ordered: boolean, start: number): string[] {
  const counters: number[] = [];
  return levels.map((level) => {
    counters.length = level + 1;
    counters[level] = (counters[level] ?? (level === 0 ? start : 1) - 1) + 1;
    return ordered
      ? `${String(counters[level])}.`
      : (BULLETS[Math.min(level, BULLETS.length - 1)] ?? '•');
  });
}

const PRINTABLE_HEIGHT = mmToPt(PAGE.heightMm - PAGE.margins.top - PAGE.margins.bottom);
const PRINTABLE_WIDTH = mmToPt(PAGE.widthMm - PAGE.margins.left - PAGE.margins.right);

/**
 * Hauteur estimée d'une cellule (points), volontairement majorée :
 * chasse moyenne 0,55 em, une ligne au moins par unité, illustrations
 * à leur hauteur bornée.
 */
function cellHeight(cell: TableCellModel, grid: number, profile: ExportProfile): number {
  const width = Math.max(20, (PRINTABLE_WIDTH * cell.colspan) / grid - 6);
  const line = profile.bodySize * profile.lineSpacing;
  let height = 4;
  for (const unit of cell.units) {
    if (unit.kind === 'image') {
      height += Math.min(mmToPt(150), unit.height * 0.75) + 8;
      continue;
    }
    const inlines = 'inlines' in unit ? unit.inlines : [];
    const characters = inlines.reduce(
      (sum, inline) => sum + ('text' in inline ? inline.text.length : 0),
      0,
    );
    const breaks = inlines.filter((inline) => 'break' in inline).length;
    const lines = Math.max(1, Math.ceil((characters * 0.55 * profile.bodySize) / width)) + breaks;
    height += lines * line + profile.paragraphSpacingPt;
  }
  return height;
}

/** Une ligne au moins dépasse 80 % de la hauteur imprimable. */
export function hasTallRow(
  rows: readonly TableCellModel[][],
  grid: number,
  profile: ExportProfile,
): boolean {
  return rows.some((row) =>
    row.some((cell) => cellHeight(cell, grid, profile) > 0.8 * PRINTABLE_HEIGHT),
  );
}

export function buildModel(input: ModelInput): Unit[] {
  const { source, profile } = input;
  const annex: Annex | null = source.annex;
  const provenance = new Map(
    (annex?.blocks ?? []).map((block) => [
      block.id,
      block.provenance as {
        source: string;
        kind?: string;
        sectionType?: string;
        sourceText?: string;
        table?: number;
      },
    ]),
  );
  const figures = new Map<
    string,
    { assetId: string; width: number; height: number; alt: string }[]
  >();
  for (const image of annex?.images ?? []) {
    const assetId = assetIdOf(image);
    const size = assetId ? input.images.get(assetId) : undefined;
    const anchor = image.position?.blockId;
    if (!assetId || !size || !anchor) continue;
    const list = figures.get(anchor) ?? [];
    list.push({ assetId, width: size.width, height: size.height, alt: image.alt });
    figures.set(anchor, list);
  }
  const units: Unit[] = [];
  const consumed = new Set<string>();
  const emitted = new Set<number>();

  const blockUnits = (id: string, node: BlockNode): Unit[] => {
    const out: Unit[] = [];
    switch (node.type) {
      case 'paragraph': {
        const content = inlines(node.content as RsInline[] | undefined);
        out.push({
          kind: 'paragraph',
          inlines: content,
          empty: blockPlainText(node) === '',
          ...(node.attrs?.textAlign ? { align: node.attrs.textAlign } : {}),
          ...(node.attrs?.indent ? { indent: node.attrs.indent } : {}),
          ...(node.attrs?.keepWithNext ? { keepWithNext: true } : {}),
        });
        break;
      }
      case 'heading':
        out.push({
          kind: 'heading',
          level: Math.min(6, Math.max(2, node.attrs.level + 1)),
          inlines: inlines(node.content as RsInline[] | undefined),
          ...(node.attrs.textAlign ? { align: node.attrs.textAlign } : {}),
        });
        break;
      case 'blockquote':
        for (const paragraph of node.content) {
          const content = inlines(paragraph.content as RsInline[] | undefined);
          out.push({
            kind: 'paragraph',
            inlines: content,
            quote: true,
            empty: content.length === 0,
            ...(paragraph.attrs?.textAlign ? { align: paragraph.attrs.textAlign } : {}),
          });
        }
        break;
      case 'bulletList':
      case 'orderedList': {
        const levels = node.content.map((item) => Math.min(8, item.content[0]?.attrs?.indent ?? 0));
        const markers = listMarkers(
          levels,
          node.type === 'orderedList',
          node.type === 'orderedList' ? (node.attrs?.start ?? 1) : 1,
        );
        node.content.forEach((item, index) => {
          const paragraph = item.content[0];
          out.push({
            kind: 'listItem',
            marker: markers[index] ?? '•',
            level: levels[index] ?? 0,
            inlines: inlines(paragraph?.content as RsInline[] | undefined),
            ...(paragraph?.attrs?.textAlign ? { align: paragraph.attrs.textAlign } : {}),
          });
        });
        break;
      }
      case 'sceneBreak':
        out.push({
          kind: 'scene',
          text: provenance.get(id)?.sourceText ?? profile.sceneSeparator ?? '* * *',
        });
        break;
      case 'pageBreak':
        if (provenance.get(id)?.sectionType !== 'continuous') out.push({ kind: 'pageBreak' });
        break;
    }
    for (const figure of figures.get(id) ?? []) out.push({ kind: 'image', ...figure });
    return out;
  };

  const tableUnit = (index: number): Unit => {
    emitted.add(index);
    const table = annex?.tables[index];
    const rows: TableCellModel[][] = [];
    const grid = Math.max(
      1,
      table?.grid ?? 1,
      ...(table?.rows ?? []).map((row) => row.cells.reduce((sum, cell) => sum + cell.gridSpan, 0)),
    );
    (table?.rows ?? []).forEach((row, rowIndex) => {
      const cells: TableCellModel[] = [];
      let column = 0;
      for (const cell of row.cells) {
        const flatten = (ids: readonly string[], nested: readonly number[]): Unit[] => {
          const out: Unit[] = [];
          for (const blockId of ids) {
            consumed.add(blockId);
            const node = source.nodes.get(blockId);
            if (node) out.push(...blockUnits(blockId, node));
          }
          // Tableau imbriqué : aplati, cellules en ordre de lecture.
          for (const nestedIndex of nested) {
            emitted.add(nestedIndex);
            for (const nestedRow of annex?.tables[nestedIndex]?.rows ?? [])
              for (const nestedCell of nestedRow.cells)
                out.push(...flatten(nestedCell.blockIds, nestedCell.tables));
          }
          return out;
        };
        if (cell.vMerge === 'continue') {
          for (const blockId of cell.blockIds) consumed.add(blockId);
          column += cell.gridSpan;
          continue;
        }
        let rowspan = 1;
        if (cell.vMerge === 'restart') {
          for (let next = rowIndex + 1; next < (table?.rows.length ?? 0); next += 1) {
            let position = 0;
            const below = table?.rows[next]?.cells.find((candidate) => {
              const match = position === column;
              position += candidate.gridSpan;
              return match;
            });
            if (below?.vMerge !== 'continue') break;
            rowspan += 1;
          }
        }
        cells.push({ colspan: cell.gridSpan, rowspan, units: flatten(cell.blockIds, cell.tables) });
        column += cell.gridSpan;
      }
      rows.push(cells);
    });
    if (hasTallRow(rows, grid, profile)) return { kind: 'linearTable', cells: rows.flat() };
    return { kind: 'table', rows, grid };
  };

  const rootTable = (index: number): number => {
    let current = index;
    const seen = new Set<number>();
    while (annex?.tables[current]?.parent && !seen.has(current)) {
      seen.add(current);
      current = annex.tables[current]?.parent?.table ?? current;
    }
    return current;
  };

  source.document.chapters.forEach((chapter, chapterIndex) => {
    units.push({ kind: 'chapter', first: chapterIndex === 0 });
    const firstId = chapter.scenes[0]?.blockIds[0];
    const first = firstId ? source.nodes.get(firstId) : undefined;
    const titled =
      first?.type === 'heading' &&
      first.attrs.level === 1 &&
      blockPlainText(first).replace(/\s+/gu, ' ').trim() === chapter.title.trim();
    if (profile.chapterHeadings && chapter.title.trim() !== '' && !titled)
      units.push({ kind: 'heading', level: 1, inlines: [{ text: chapter.title, marks: [] }] });
    chapter.scenes.forEach((scene, sceneIndex) => {
      const sceneFirst = scene.blockIds[0] ? source.nodes.get(scene.blockIds[0]) : undefined;
      if (sceneIndex > 0 && profile.sceneSeparator !== null && sceneFirst?.type !== 'sceneBreak')
        units.push({ kind: 'scene', text: profile.sceneSeparator });
      if (
        scene.title.trim() !== '' &&
        !(
          sceneFirst?.type === 'heading' && blockPlainText(sceneFirst).trim() === scene.title.trim()
        )
      ) {
        units.push({ kind: 'heading', level: 2, inlines: [{ text: scene.title, marks: [] }] });
      }
      for (const id of scene.blockIds) {
        if (consumed.has(id)) continue;
        const node = source.nodes.get(id);
        if (!node) continue;
        const origin = provenance.get(id);
        if (origin?.source === 'cell' && origin.table !== undefined) {
          const root = rootTable(origin.table);
          if (!emitted.has(root)) units.push(tableUnit(root));
          consumed.add(id);
          continue;
        }
        // Titre de niveau 1 ouvrant le chapitre : rendu comme intitulé de chapitre.
        if (id === firstId && titled && node.type === 'heading') {
          units.push({
            kind: 'heading',
            level: 1,
            inlines: inlines(node.content as RsInline[] | undefined),
          });
          for (const figure of figures.get(id) ?? []) units.push({ kind: 'image', ...figure });
          continue;
        }
        units.push(...blockUnits(id, node));
      }
    });
  });
  return units;
}
