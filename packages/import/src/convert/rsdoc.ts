/**
 * Conversion du modèle intermédiaire vers RS-DOC v1 (POC-03A, inchangé).
 *
 * RS-DOC v1 ne possède ni tableau, ni image, ni note, ni commentaire, ni
 * lien : ces éléments sont conservés dans l'« annexe » du paquet
 * d'importation, rattachés aux blocs par identifiant et position (N2/N3).
 * Le texte des cellules reste dans le flux (un bloc par paragraphe de
 * cellule, provenance « cell ») pour rester éditable sans duplication.
 */
import { randomUUID } from 'node:crypto';

import { blockPlainText, createRsBlock, type BlockNodeV1 as BlockNode } from '@roman-studio/shared';

/** Arbre importé (forme du prototype ; remplacé par `structure.ts` en v2). */
export interface ManuscriptInput {
  chapters: {
    title: string;
    scenes: { title: string; blocks: { id: string; node: BlockNode }[] }[];
  }[];
}
import type { Anchor, Inline, Story, WalkParagraph, WalkTable } from '../ooxml/document.ts';
import type { Numbering, RunProps, StyleSheet } from '../ooxml/styles.ts';

type InlineNode = { type: 'text'; text: string; marks?: Mark[] } | { type: 'hardBreak' };
type Mark =
  | { type: 'bold' | 'italic' | 'underline' | 'strike' | 'superscript' | 'subscript' }
  | { type: 'highlight'; attrs: { color: string | null } };

export type Provenance =
  | {
      source: 'flow';
      paragraphs: number[];
      kind: 'paragraph' | 'heading' | 'list' | 'scene' | 'page' | 'section';
      sourceText?: string;
      sectionType?: string;
    }
  | {
      source: 'cell';
      paragraphs: number[];
      table: number;
      row: number;
      cell: number;
      kind: 'paragraph' | 'heading' | 'list' | 'page';
    };

export interface ConvertedBlock {
  id: string;
  node: BlockNode;
  provenance: Provenance;
}

export interface Position {
  blockId: string;
  offset: number;
}

export interface AnchorPosition {
  anchor: Anchor;
  position: Position;
}

export interface Conversion {
  blocks: ConvertedBlock[];
  anchors: AnchorPosition[];
  toc: string[];
  tables: {
    index: number;
    parent?: { table: number; row: number; cell: number };
    styleId?: string;
    grid: number;
    rows: {
      cells: { gridSpan: number; vMerge?: string; blockIds: string[]; tables: number[] }[];
    }[];
  }[];
  continuousSections: { afterBlockId: string | null }[];
  structure: {
    headings: { level: number; text: string; blockId: string }[];
    potentialChapters: { text: string; blockId: string; reason: string }[];
    sceneBreaks: number;
    pageBreaks: number;
    sectionBreaks: number;
    lists: {
      type: 'bulletList' | 'orderedList';
      items: number;
      maxDepth: number;
      start?: number;
      restart: boolean;
    }[];
  };
  losses: Map<string, number>;
  issues: {
    code: string;
    severity: 'blocking' | 'major' | 'minor' | 'info';
    message: string;
    blockId?: string;
    paragraph?: number;
  }[];
}

const HIGHLIGHT: Record<string, string> = {
  yellow: '#FFFF00',
  green: '#00FF00',
  cyan: '#00FFFF',
  magenta: '#FF00FF',
  blue: '#0000FF',
  red: '#FF0000',
  darkBlue: '#000080',
  darkCyan: '#008080',
  darkGreen: '#008000',
  darkMagenta: '#800080',
  darkRed: '#800000',
  darkYellow: '#808000',
  darkGray: '#808080',
  lightGray: '#C0C0C0',
  black: '#000000',
  white: '#FFFFFF',
};

/** Séparateurs de scène reconnus (STR-007, STR-008). */
export const SCENE_SEPARATOR = /^\s*(?:(?:\*\s*){3,}|(?:\*\s+){2}\*|⁂|❧|#|§|◆|(?:~\s*){3})\s*$/u;

const CHAPTER_LIKE =
  /^\s*(?:chapitre|chapter|partie)\s+(?:\d+|[ivxlcdm]+|premier|première|un|deux|trois)\b/iu;
const ROMAN_ONLY = /^\s*[IVXLCDM]{1,7}\.?\s*$/u;

function marksOf(props: RunProps, losses: Map<string, number>, baseline: RunProps): Mark[] {
  const marks: Mark[] = [];
  if (props.bold) marks.push({ type: 'bold' });
  if (props.italic) marks.push({ type: 'italic' });
  if (props.underline) marks.push({ type: 'underline' });
  if (props.strike || props.doubleStrike) marks.push({ type: 'strike' });
  if (props.vertAlign === 'superscript') marks.push({ type: 'superscript' });
  if (props.vertAlign === 'subscript') marks.push({ type: 'subscript' });
  if (props.highlight) {
    const color = HIGHLIGHT[props.highlight] ?? null;
    marks.push({ type: 'highlight', attrs: { color } });
    if (color === null) bump(losses, 'highlight-color');
  }
  if (props.doubleStrike) bump(losses, 'double-strike');
  if (props.font !== undefined && props.font !== baseline.font) bump(losses, 'font');
  if (props.size !== undefined && props.size !== baseline.size) bump(losses, 'size');
  if (props.color !== undefined && props.color !== baseline.color) bump(losses, 'color');
  if (props.caps || props.smallCaps) bump(losses, 'caps');
  if (props.hidden) bump(losses, 'hidden');
  return marks;
}

function bump(map: Map<string, number>, key: string, by = 1): void {
  map.set(key, (map.get(key) ?? 0) + by);
}

function sameMarks(left: Mark[] | undefined, right: Mark[]): boolean {
  return JSON.stringify(left ?? []) === JSON.stringify(right);
}

interface Segment {
  inlines: InlineNode[];
  anchors: { anchor: Anchor; offset: number }[];
  text: string;
}

/** Découpe un paragraphe aux sauts de page (règle commune avec l'oracle). */
function segments(
  paragraph: WalkParagraph,
  losses: Map<string, number>,
  baseline: RunProps,
): { parts: Segment[]; pages: number } {
  const parts: Segment[] = [];
  let current: Segment = { inlines: [], anchors: [], text: '' };
  let pages = 0;

  const push = (node: InlineNode): void => {
    if (node.type === 'text') {
      const last = current.inlines.at(-1);
      if (last && last.type === 'text' && sameMarks(last.marks, node.marks ?? [])) {
        last.text += node.text;
      } else {
        current.inlines.push(node);
      }
      current.text += node.text;
    } else {
      current.inlines.push(node);
      current.text += '\n';
    }
  };

  for (const inline of paragraph.inlines as Inline[]) {
    if (inline.kind === 'text') {
      const marks = marksOf(inline.props, losses, baseline);
      push(
        marks.length > 0
          ? { type: 'text', text: inline.text, marks }
          : { type: 'text', text: inline.text },
      );
    } else if (inline.kind === 'break') {
      push({ type: 'hardBreak' });
    } else if (inline.kind === 'page') {
      pages += 1;
      parts.push(current);
      current = { inlines: [], anchors: [], text: '' };
    } else {
      current.anchors.push({ anchor: inline.anchor, offset: current.text.length });
    }
  }
  parts.push(current);
  return { parts, pages };
}

function headingLevel(paragraph: WalkParagraph, styles: StyleSheet): number | undefined {
  if (paragraph.props.outlineLevel !== undefined && paragraph.props.outlineLevel <= 8) {
    return paragraph.props.outlineLevel + 1;
  }
  for (const style of styles.chain(paragraph.styleId).reverse()) {
    const match =
      /^(?:heading|titre)\s*(\d)$/iu.exec(style.name) ?? /^(?:heading|titre)(\d)$/iu.exec(style.id);
    if (match?.[1]) return Number(match[1]);
  }
  return undefined;
}

const ALIGN: Record<string, 'left' | 'center' | 'right' | 'justify'> = {
  left: 'left',
  start: 'left',
  center: 'center',
  right: 'right',
  end: 'right',
  both: 'justify',
  distribute: 'justify',
  thaiDistribute: 'justify',
  lowKashida: 'justify',
  mediumKashida: 'justify',
  highKashida: 'justify',
};

export function convertStory(story: Story, styles: StyleSheet, numbering: Numbering): Conversion {
  // Mise en forme par défaut du document : ce n'est pas une perte.
  const baseline: RunProps = Object.assign(
    {},
    styles.defaults.run,
    ...styles.chain(styles.defaultParagraphStyle).map((style) => style.run),
  ) as RunProps;
  const conversion: Conversion = {
    blocks: [],
    anchors: [],
    toc: [],
    tables: story.tables.map((table: WalkTable) => {
      const record: Conversion['tables'][number] = {
        index: table.index,
        grid: table.grid,
        rows: table.rows.map((row) => ({
          cells: row.cells.map((cell) => {
            const result: {
              gridSpan: number;
              vMerge?: string;
              blockIds: string[];
              tables: number[];
            } = {
              gridSpan: cell.gridSpan,
              blockIds: [],
              tables: cell.tables,
            };
            if (cell.vMerge) result.vMerge = cell.vMerge;
            return result;
          }),
        })),
      };
      if (table.parent) record.parent = table.parent;
      if (table.styleId !== undefined) record.styleId = table.styleId;
      return record;
    }),
    continuousSections: [],
    structure: {
      headings: [],
      potentialChapters: [],
      sceneBreaks: 0,
      pageBreaks: 0,
      sectionBreaks: 0,
      lists: [],
    },
    losses: new Map(),
    issues: [],
  };
  const { losses, issues } = conversion;
  let pendingAnchors: { anchor: Anchor; offset: number }[] = [];

  const emit = (
    paragraph: WalkParagraph | undefined,
    node: BlockNode,
    provenance: Provenance,
    anchors: { anchor: Anchor; offset: number }[],
  ): string => {
    const id = randomUUID();
    createRsBlock(id, node);
    conversion.blocks.push({ id, node, provenance });
    for (const item of [...pendingAnchors.map((entry) => ({ ...entry, offset: 0 })), ...anchors]) {
      conversion.anchors.push({
        anchor: item.anchor,
        position: { blockId: id, offset: item.offset },
      });
    }
    pendingAnchors = [];
    if (paragraph && paragraph.container.kind === 'cell') {
      const { table, row, cell } = paragraph.container;
      conversion.tables[table]?.rows[row]?.cells[cell]?.blockIds.push(id);
    }
    return id;
  };

  const provenanceFor = (
    paragraph: WalkParagraph,
    kind: 'paragraph' | 'heading' | 'list' | 'scene' | 'page' | 'section',
    indexes: number[],
  ): Provenance => {
    if (paragraph.container.kind === 'cell') {
      return {
        source: 'cell',
        paragraphs: indexes,
        table: paragraph.container.table,
        row: paragraph.container.row,
        cell: paragraph.container.cell,
        kind: kind === 'scene' || kind === 'section' ? 'paragraph' : kind,
      };
    }
    return { source: 'flow', paragraphs: indexes, kind };
  };

  const paragraphAttrs = (
    paragraph: WalkParagraph,
  ): {
    textAlign?: 'left' | 'center' | 'right' | 'justify';
    indent?: number;
    keepWithNext?: boolean;
  } => {
    const attrs: {
      textAlign?: 'left' | 'center' | 'right' | 'justify';
      indent?: number;
      keepWithNext?: boolean;
    } = {};
    const props = paragraph.props;
    if (props.align !== undefined) {
      const align = ALIGN[props.align];
      // Forme canonique RS-DOC : l'alignement par défaut (gauche) est omis.
      if (align && align !== 'left') attrs.textAlign = align;
      else bump(losses, 'alignment');
      if (props.align === 'distribute') bump(losses, 'alignment');
    }
    if (props.indentLeft !== undefined && props.indentLeft > 0) {
      attrs.indent = Math.min(10, Math.max(0, Math.round(props.indentLeft / 720)));
      if (props.indentLeft % 720 !== 0) bump(losses, 'indent-approximated');
    }
    if (props.indentFirstLine) bump(losses, 'indent-first-line');
    if (props.indentHanging) bump(losses, 'indent-hanging');
    if (props.spacingBefore || props.spacingAfter) bump(losses, 'spacing');
    if (props.line) bump(losses, 'line-spacing');
    if (props.keepNext) attrs.keepWithNext = true;
    return attrs;
  };

  const paragraphs = story.paragraphs;
  let index = 0;

  while (index < paragraphs.length) {
    const paragraph = paragraphs[index];
    if (!paragraph) break;

    if (paragraph.toc) {
      conversion.toc.push(
        paragraph.inlines
          .map((inline) =>
            inline.kind === 'text' ? inline.text : inline.kind === 'break' ? '\n' : '',
          )
          .join(''),
      );
      for (const inline of paragraph.inlines) {
        if (inline.kind === 'anchor') pendingAnchors.push({ anchor: inline.anchor, offset: 0 });
      }
      index += 1;
      continue;
    }

    // Listes : paragraphes consécutifs numérotés du même conteneur.
    const numId = paragraph.props.numId;
    if (
      numId !== undefined &&
      numId !== '0' &&
      numbering.known(numId) &&
      !paragraph.inlines.some((inline) => inline.kind === 'page')
    ) {
      const level0 = numbering.levels(numId, 0);
      const type = level0?.format === 'bullet' ? 'bulletList' : 'orderedList';
      const abstract = numbering.abstractOf(numId);
      const items: {
        type: 'listItem';
        content: [{ type: 'paragraph'; attrs?: { indent: number }; content?: InlineNode[] }];
      }[] = [];
      const indexes: number[] = [];
      const anchors: { anchor: Anchor; offset: number }[] = [];
      let offset = 0;
      let maxDepth = 0;
      const sameContainer = (other: WalkParagraph): boolean =>
        JSON.stringify(other.container) === JSON.stringify(paragraph.container);
      let cursor = index;

      while (cursor < paragraphs.length) {
        const item = paragraphs[cursor];
        if (
          !item ||
          item.toc ||
          !sameContainer(item) ||
          item.inlines.some((inline) => inline.kind === 'page')
        )
          break;
        const itemNum = item.props.numId;
        if (itemNum === undefined || itemNum === '0') break;
        if (
          cursor > index &&
          (numbering.abstractOf(itemNum) !== abstract ||
            (itemNum !== numId && numbering.restarts(itemNum)))
        )
          break;
        const ilvl = Math.max(0, item.props.ilvl ?? 0);
        maxDepth = Math.max(maxDepth, ilvl);
        const levelFormat = numbering.levels(itemNum, ilvl)?.format;
        if (levelFormat !== undefined && (levelFormat === 'bullet') !== (type === 'bulletList'))
          bump(losses, 'nested-list-type');
        if (ilvl > 10) bump(losses, 'list-depth');
        const { parts } = segments(item, losses, baseline);
        const part = parts[0] ?? { inlines: [], anchors: [], text: '' };
        if (cursor > index) offset += 1; // séparateur « \n » entre éléments (blockPlainText)
        for (const anchor of part.anchors)
          anchors.push({ anchor: anchor.anchor, offset: offset + anchor.offset });
        offset += part.text.length;
        const paragraphNode: {
          type: 'paragraph';
          attrs?: { indent: number };
          content?: InlineNode[];
        } = { type: 'paragraph' };
        if (ilvl > 0) paragraphNode.attrs = { indent: Math.min(10, ilvl) };
        if (part.inlines.length > 0) paragraphNode.content = part.inlines;
        items.push({ type: 'listItem', content: [paragraphNode] });
        indexes.push(item.index);
        if (item.props.align && item.props.align !== 'left' && item.props.align !== 'start')
          bump(losses, 'list-alignment');
        cursor += 1;
        if (item.sectionBreak) break;
      }

      const node: BlockNode =
        type === 'bulletList'
          ? { type: 'bulletList', content: items }
          : Math.max(1, level0?.start ?? 1) === 1
            ? { type: 'orderedList', content: items }
            : {
                type: 'orderedList',
                attrs: { start: Math.max(1, level0?.start ?? 1) },
                content: items,
              };
      const blockId = emit(
        paragraphs[index],
        node,
        provenanceFor(paragraph, 'list', indexes),
        anchors,
      );
      const listInfo: Conversion['structure']['lists'][number] = {
        type,
        items: items.length,
        maxDepth,
        restart: numbering.restarts(numId),
      };
      if (type === 'orderedList') listInfo.start = Math.max(1, level0?.start ?? 1);
      conversion.structure.lists.push(listInfo);
      const last = paragraphs[cursor - 1];
      if (last?.sectionBreak) emitSection(last, blockId);
      index = cursor;
      continue;
    }

    if (numId !== undefined && numId !== '0' && !numbering.known(numId)) {
      issues.push({
        code: 'NUMBERING_MISSING',
        severity: 'minor',
        message: 'Numérotation référencée mais non définie.',
        paragraph: paragraph.index,
      });
    }

    if (paragraph.props.pageBreakBefore) {
      emit(
        paragraph,
        { type: 'pageBreak' },
        provenanceFor(paragraph, 'page', [paragraph.index]),
        [],
      );
      conversion.structure.pageBreaks += 1;
    }

    const { parts, pages } = segments(paragraph, losses, baseline);
    const level = headingLevel(paragraph, styles);
    const attrs = paragraphAttrs(paragraph);
    let lastId: string | null = null;

    parts.forEach((part, partIndex) => {
      if (partIndex > 0) {
        lastId = emit(
          paragraph,
          { type: 'pageBreak' },
          provenanceFor(paragraph, 'page', [paragraph.index]),
          [],
        );
        conversion.structure.pageBreaks += 1;
      }
      // Avec saut de page : segments vides omis (règle commune avec l'oracle).
      if (pages > 0 && part.inlines.length === 0) {
        pendingAnchors.push(
          ...part.anchors.map((anchor) => ({ anchor: anchor.anchor, offset: 0 })),
        );
        return;
      }

      const text = part.text;
      if (
        paragraph.container.kind === 'flow' &&
        pages === 0 &&
        level === undefined &&
        SCENE_SEPARATOR.test(text) &&
        part.inlines.every((inline) => inline.type === 'text')
      ) {
        lastId = emit(
          paragraph,
          { type: 'sceneBreak' },
          { source: 'flow', paragraphs: [paragraph.index], kind: 'scene', sourceText: text },
          part.anchors,
        );
        conversion.structure.sceneBreaks += 1;
        return;
      }

      if (level !== undefined && text.trim() !== '') {
        if (level > 6) bump(losses, 'heading-level');
        const headingAttrs: {
          level: number;
          textAlign?: 'left' | 'center' | 'right' | 'justify';
          keepWithNext?: boolean;
        } = { level: Math.min(6, level) };
        if (attrs.textAlign) headingAttrs.textAlign = attrs.textAlign;
        if (attrs.keepWithNext) headingAttrs.keepWithNext = true;
        if (attrs.indent) bump(losses, 'heading-indent');
        const node: BlockNode =
          part.inlines.length > 0
            ? { type: 'heading', attrs: headingAttrs, content: part.inlines }
            : { type: 'heading', attrs: headingAttrs };
        lastId = emit(
          paragraph,
          node,
          provenanceFor(paragraph, 'heading', [paragraph.index]),
          part.anchors,
        );
        conversion.structure.headings.push({ level, text, blockId: lastId });
        return;
      }

      if (level !== undefined) {
        issues.push({
          code: 'EMPTY_HEADING',
          severity: 'minor',
          message: 'Titre vide converti en paragraphe.',
          paragraph: paragraph.index,
        });
      }

      const node: BlockNode = { type: 'paragraph' };
      if (Object.keys(attrs).length > 0) node.attrs = attrs;
      if (part.inlines.length > 0) node.content = part.inlines;
      lastId = emit(
        paragraph,
        node,
        provenanceFor(paragraph, 'paragraph', [paragraph.index]),
        part.anchors,
      );

      if (
        paragraph.container.kind === 'flow' &&
        (CHAPTER_LIKE.test(text) || ROMAN_ONLY.test(text))
      ) {
        conversion.structure.potentialChapters.push({
          text,
          blockId: lastId,
          reason: 'intitulé de chapitre sans style de titre',
        });
      } else if (
        paragraph.container.kind === 'flow' &&
        attrs.textAlign === 'center' &&
        text.trim().length > 0 &&
        text.trim().length <= 60 &&
        !/[.!?…:;,]$/u.test(text.trim())
      ) {
        conversion.structure.potentialChapters.push({
          text,
          blockId: lastId,
          reason: 'paragraphe court centré sans style de titre',
        });
      }
    });

    if (paragraph.sectionBreak) emitSection(paragraph, lastId);
    index += 1;
  }

  function emitSection(paragraph: WalkParagraph, afterBlockId: string | null): void {
    conversion.structure.sectionBreaks += 1;
    if (paragraph.sectionBreak === 'continuous') {
      conversion.continuousSections.push({ afterBlockId });
      return;
    }
    emit(
      paragraph,
      { type: 'pageBreak' },
      {
        source: 'flow',
        paragraphs: [paragraph.index],
        kind: 'section',
        sectionType: paragraph.sectionBreak ?? 'nextPage',
      },
      [],
    );
  }

  if (pendingAnchors.length > 0) {
    const last = conversion.blocks.at(-1);
    for (const item of pendingAnchors) {
      conversion.anchors.push({
        anchor: item.anchor,
        position: { blockId: last?.id ?? '', offset: last ? blockPlainText(last.node).length : 0 },
      });
    }
  }

  for (const potential of conversion.structure.potentialChapters) {
    issues.push({
      code: 'STRUCTURE_AMBIGUOUS',
      severity: 'info',
      message: `Chapitre potentiel non imposé (${potential.reason}).`,
      blockId: potential.blockId,
    });
  }

  return conversion;
}

/** Arbre manuscrit → chapitres (titres de niveau 1 du flux) → scènes (séparateurs). */
export function buildManuscript(conversion: Conversion): {
  input: ManuscriptInput;
  chapters: { title: string; scenes: number }[];
  noChapter: boolean;
} {
  const chapters: { title: string; scenes: { blocks: { id: string; node: BlockNode }[] }[] }[] = [];
  let noChapter = true;

  for (const block of conversion.blocks) {
    const startsChapter =
      block.provenance.source === 'flow' &&
      block.node.type === 'heading' &&
      block.node.attrs.level === 1;
    if (startsChapter || chapters.length === 0) {
      if (startsChapter) noChapter = false;
      const title = startsChapter
        ? blockPlainText(block.node).replace(/\s+/gu, ' ').trim().slice(0, 200)
        : '';
      chapters.push({ title, scenes: [{ blocks: [] }] });
    }
    const chapter = chapters.at(-1);
    if (!chapter) continue;
    if (block.node.type === 'sceneBreak' && (chapter.scenes.at(-1)?.blocks.length ?? 0) > 0) {
      chapter.scenes.push({ blocks: [] });
    }
    chapter.scenes.at(-1)?.blocks.push({ id: block.id, node: block.node });
  }

  return {
    input: {
      chapters: chapters.map((chapter) => ({
        title: chapter.title,
        scenes: chapter.scenes.map((scene) => ({ title: '', blocks: scene.blocks })),
      })),
    },
    chapters: chapters.map((chapter) => ({ title: chapter.title, scenes: chapter.scenes.length })),
    noChapter,
  };
}
