/**
 * Adaptateur du moteur `docx` (TECH-004, TECH-006) : RS-DOC + annexe (D14)
 * vers un document DOCX. Le moteur ne lit ni n'écrit aucun fichier ;
 * il reçoit une source validée et les ressources contrôlées par l'analyse.
 *
 * Règles de fidélité :
 * - texte copié tel quel (aucune normalisation), tabulations en <w:tab/> ;
 * - aucun saut de page ni séparateur ajouté arbitrairement : seuls les
 *   intitulés de chapitre absents et les séparateurs entre scènes sans
 *   séparateur explicite, selon le profil ;
 * - notes, commentaires, signets, liens et images replacés à leur
 *   position (identifiant de bloc + décalage) ;
 * - aucune macro, aucun objet OLE, aucune relation externe hors liens sûrs.
 */
import {
  AlignmentType,
  Bookmark,
  CommentRangeEnd,
  CommentRangeStart,
  CommentReference,
  Document,
  EndnoteReferenceRun,
  ExternalHyperlink,
  Footer,
  FootnoteReferenceRun,
  Header,
  HeadingLevel,
  ImageRun,
  InternalHyperlink,
  LevelFormat,
  PageBreak,
  PageNumber,
  PageOrientation,
  Packer,
  Paragraph,
  SectionType,
  Tab,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalMergeType,
  WidthType,
  type ISectionOptions,
  type ParagraphChild,
} from 'docx';

import { blockPlainText, type BlockNode } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import type { Annex } from '../../poc-01a-docx-import/src/analyze.ts';
import type { PreparedResource } from './analyze.ts';
import { PAPER, UNITS, type ExportProfile } from './config.ts';
import { assetIdOf, type ValidatedSource } from './source.ts';

type Mark = { type: string; attrs?: { color?: string | null | undefined } | undefined };
type Inline =
  { type: 'text'; text: string; marks?: readonly Mark[] | undefined } | { type: 'hardBreak' };

type Marker =
  | { kind: 'footnote' | 'endnote'; number: number }
  | { kind: 'commentStart' | 'commentEnd' | 'commentRef'; id: number }
  | { kind: 'bookmark'; name: string }
  | { kind: 'image'; index: number }
  | { kind: 'linkStart'; index: number }
  | { kind: 'linkEnd'; index: number };

interface Insertion {
  offset: number;
  marker: Marker;
}

const HIGHLIGHT_NAMES: Record<string, string> = {
  '#FFFF00': 'yellow',
  '#00FF00': 'green',
  '#00FFFF': 'cyan',
  '#FF00FF': 'magenta',
  '#0000FF': 'blue',
  '#FF0000': 'red',
  '#000080': 'darkBlue',
  '#008080': 'darkCyan',
  '#008000': 'darkGreen',
  '#800080': 'darkMagenta',
  '#800000': 'darkRed',
  '#808000': 'darkYellow',
  '#808080': 'darkGray',
  '#C0C0C0': 'lightGray',
  '#000000': 'black',
  '#FFFFFF': 'white',
};

/** Couleur de surlignage Word la plus proche (distance euclidienne RVB). */
export function nearestHighlight(color: string): string {
  const rgb = (value: string): [number, number, number] => [
    Number.parseInt(value.slice(1, 3), 16),
    Number.parseInt(value.slice(3, 5), 16),
    Number.parseInt(value.slice(5, 7), 16),
  ];
  const [r, g, b] = rgb(color);
  let best = 'yellow';
  let distance = Infinity;
  for (const [hex, name] of Object.entries(HIGHLIGHT_NAMES)) {
    if (name === 'black' || name === 'white') continue;
    const [r2, g2, b2] = rgb(hex);
    const current = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;
    if (current < distance) {
      distance = current;
      best = name;
    }
  }
  return best;
}

const ALIGN = {
  left: AlignmentType.LEFT,
  center: AlignmentType.CENTER,
  right: AlignmentType.RIGHT,
  justify: AlignmentType.JUSTIFIED,
} as const;
const HEADINGS = [
  HeadingLevel.HEADING_1,
  HeadingLevel.HEADING_2,
  HeadingLevel.HEADING_3,
  HeadingLevel.HEADING_4,
  HeadingLevel.HEADING_5,
  HeadingLevel.HEADING_6,
] as const;

/** PNG transparent 1×1 : repli neutre des SVG (Word ancien). */
const FALLBACK_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

export interface EngineInput {
  source: ValidatedSource;
  profile: ExportProfile;
  resources: ReadonlyMap<string, PreparedResource>;
}

export interface EngineHooks {
  progress?: (fraction: number) => void;
}

function runOptions(marks: readonly Mark[] | undefined): Record<string, unknown> {
  const options: Record<string, unknown> = {};
  for (const mark of marks ?? []) {
    if (mark.type === 'bold') options['bold'] = true;
    else if (mark.type === 'italic') options['italics'] = true;
    else if (mark.type === 'underline') options['underline'] = {};
    else if (mark.type === 'strike') options['strike'] = true;
    else if (mark.type === 'superscript') options['superScript'] = true;
    else if (mark.type === 'subscript') options['subScript'] = true;
    else if (mark.type === 'highlight') {
      const color = mark.attrs?.color?.toUpperCase() ?? '#FFFF00';
      options['highlight'] = HIGHLIGHT_NAMES[color] ?? nearestHighlight(color);
    }
  }
  return options;
}

/** Texte → enfants de TextRun : chaque tabulation devient un <w:tab/>. */
function textChildren(text: string): (string | Tab)[] {
  const out: (string | Tab)[] = [];
  text.split('\t').forEach((part, index) => {
    if (index > 0) out.push(new Tab());
    if (part.length > 0) out.push(part);
  });
  return out;
}

export async function generateDocx(input: EngineInput, hooks: EngineHooks = {}): Promise<Buffer> {
  const { source, profile } = input;
  const annex: Annex | null = source.annex;
  const document = source.document;

  // Marqueurs positionnés par bloc.
  const insertions = new Map<string, Insertion[]>();
  const insert = (blockId: string | undefined, offset: number, marker: Marker): void => {
    if (!blockId) return;
    const list = insertions.get(blockId) ?? [];
    list.push({ offset, marker });
    insertions.set(blockId, list);
  };

  const footnotes: Record<number, { children: Paragraph[] }> = {};
  const endnotes: Record<number, { children: Paragraph[] }> = {};
  let footnoteNumber = 0;
  let endnoteNumber = 0;
  const noteParagraphs = (text: string): Paragraph[] =>
    text.split('\n').map(
      (line) =>
        new Paragraph({
          children: line === '' ? [] : [new TextRun({ children: textChildren(line) })],
        }),
    );
  for (const note of annex?.notes ?? []) {
    if (!note.position) continue;
    if (note.kind === 'footnote') {
      footnoteNumber += 1;
      footnotes[footnoteNumber] = { children: noteParagraphs(note.text) };
      insert(note.position.blockId, note.position.offset, {
        kind: 'footnote',
        number: footnoteNumber,
      });
    } else {
      endnoteNumber += 1;
      endnotes[endnoteNumber] = { children: noteParagraphs(note.text) };
      insert(note.position.blockId, note.position.offset, {
        kind: 'endnote',
        number: endnoteNumber,
      });
    }
  }

  const comments: {
    id: number;
    author: string;
    initials: string;
    date: Date;
    children: Paragraph[];
  }[] = [];
  if (profile.comments === 'include') {
    const allowed = profile.commentAuthors ? new Set(profile.commentAuthors) : null;
    for (const comment of annex?.comments ?? []) {
      if (!comment.start && !comment.reference) continue;
      const id = comments.length;
      const author = allowed && !allowed.has(comment.author) ? 'Relecteur' : comment.author;
      comments.push({
        id,
        author,
        initials: author === comment.author ? comment.initials : 'R',
        date: new Date(Date.parse(comment.date) || 0),
        children: noteParagraphs(comment.text),
      });
      const start = comment.start ?? comment.reference;
      const end = comment.end ?? comment.reference ?? start;
      insert(start?.blockId, start?.offset ?? 0, { kind: 'commentStart', id });
      insert(end?.blockId, end?.offset ?? 0, { kind: 'commentEnd', id });
      const reference = comment.reference ?? end;
      insert(reference?.blockId, reference?.offset ?? 0, { kind: 'commentRef', id });
    }
  }

  const bookmarks = new Set<string>();
  for (const bookmark of annex?.bookmarks ?? []) {
    if (
      !bookmark.position ||
      bookmarks.has(bookmark.name) ||
      !/^[A-Za-z_][\w.-]{0,39}$/u.test(bookmark.name)
    )
      continue;
    bookmarks.add(bookmark.name);
    insert(bookmark.position.blockId, bookmark.position.offset, {
      kind: 'bookmark',
      name: bookmark.name,
    });
  }

  const links = annex?.links ?? [];
  links.forEach((link, index) => {
    if (!link.position || profile.links === 'text-only' || !link.safe) return;
    if (link.anchor !== undefined && !bookmarks.has(link.anchor)) return;
    insert(link.position.blockId, link.position.offset, { kind: 'linkStart', index });
    insert(link.position.blockId, link.position.offset + link.text.length, {
      kind: 'linkEnd',
      index,
    });
  });

  const images = annex?.images ?? [];
  const trailingImages: number[] = [];
  images.forEach((image, index) => {
    const assetId = assetIdOf(image);
    if (!assetId || !input.resources.has(assetId)) return;
    if (image.position)
      insert(image.position.blockId, image.position.offset, { kind: 'image', index });
    else trailingImages.push(index);
  });

  const page = PAPER[profile.paper];
  const landscape = profile.orientation === 'landscape';
  const pageWidth = landscape ? page.height : page.width;
  const textWidthPx = Math.max(
    50,
    Math.floor(
      (pageWidth - UNITS.mmToTwips(profile.margins.left) - UNITS.mmToTwips(profile.margins.right)) /
        15,
    ),
  );

  const imageRun = (index: number): ImageRun | null => {
    const image = images[index];
    const resource = input.resources.get(assetIdOf(image) ?? '');
    if (!image || !resource) return null;
    let width = image.extentCx ? UNITS.emuToPx(image.extentCx) : resource.width;
    let height = image.extentCy ? UNITS.emuToPx(image.extentCy) : resource.height;
    if (width <= 0 || height <= 0) {
      width = resource.width;
      height = resource.height;
    }
    if (width > textWidthPx) {
      height = Math.max(1, Math.round((height * textWidthPx) / width));
      width = textWidthPx;
    }
    const altText = {
      name: image.name || `Illustration ${String(index + 1)}`,
      title: image.title,
      description: image.alt,
    };
    if (resource.format === 'svg') {
      return new ImageRun({
        type: 'svg',
        data: resource.bytes,
        fallback: { type: 'png', data: FALLBACK_PNG },
        transformation: { width, height },
        altText,
      });
    }
    const type = resource.format === 'jpeg' ? 'jpg' : (resource.format as 'png' | 'gif' | 'bmp');
    return new ImageRun({ type, data: resource.bytes, transformation: { width, height }, altText });
  };

  // Construction des enfants d'un paragraphe (texte, marques, marqueurs).
  const inlineChildren = (
    content: readonly Inline[] | undefined,
    blockInsertions: Insertion[],
    base: number,
  ): ParagraphChild[] => {
    const out: ParagraphChild[] = [];
    let linkBuffer: { index: number; children: ParagraphChild[] } | null = null;
    const push = (child: ParagraphChild): void => {
      (linkBuffer ? linkBuffer.children : out).push(child);
    };
    const flushMarker = (marker: Marker): void => {
      switch (marker.kind) {
        case 'footnote':
          push(new FootnoteReferenceRun(marker.number));
          return;
        case 'endnote':
          push(new EndnoteReferenceRun(marker.number));
          return;
        case 'commentStart':
          push(new CommentRangeStart(marker.id));
          return;
        case 'commentEnd':
          push(new CommentRangeEnd(marker.id));
          return;
        case 'commentRef':
          push(new TextRun({ children: [new CommentReference(marker.id)] }));
          return;
        case 'bookmark':
          push(new Bookmark({ id: marker.name, children: [] }));
          return;
        case 'image': {
          const run = imageRun(marker.index);
          if (run) push(run);
          return;
        }
        case 'linkStart':
          if (!linkBuffer) linkBuffer = { index: marker.index, children: [] };
          return;
        case 'linkEnd': {
          if (!linkBuffer || linkBuffer.index !== marker.index) return;
          const link = links[marker.index];
          const children = linkBuffer.children;
          linkBuffer = null;
          if (!link) {
            out.push(...children);
            return;
          }
          out.push(
            link.anchor !== undefined
              ? new InternalHyperlink({ anchor: link.anchor, children })
              : new ExternalHyperlink({ link: link.target, children }),
          );
          return;
        }
      }
    };
    const pending = [...blockInsertions].sort(
      (left, right) => left.offset - right.offset || order(left.marker) - order(right.marker),
    );
    let cursor = 0;
    const emitUpTo = (offset: number): void => {
      while (pending.length > 0 && (pending[0]?.offset ?? Infinity) - base <= offset) {
        const next = pending.shift();
        if (next) flushMarker(next.marker);
      }
    };
    for (const inline of content ?? []) {
      if (inline.type === 'hardBreak') {
        emitUpTo(cursor);
        push(new TextRun({ break: 1 }));
        cursor += 1;
        continue;
      }
      let start = 0;
      while (start < inline.text.length) {
        emitUpTo(cursor);
        const nextOffset = pending.length > 0 ? (pending[0]?.offset ?? Infinity) - base : Infinity;
        const end = Math.min(inline.text.length, Math.max(start + 1, nextOffset - cursor + start));
        const piece = inline.text.slice(start, end);
        push(new TextRun({ children: textChildren(piece), ...runOptions(inline.marks) }));
        cursor += piece.length;
        start = end;
      }
    }
    emitUpTo(cursor);
    // Marqueurs au-delà du texte : ancrés en fin de paragraphe.
    while (pending.length > 0) {
      const next = pending.shift();
      if (next && next.offset - base >= cursor) flushMarker(next.marker);
    }
    if (linkBuffer) out.push(...(linkBuffer as { children: ParagraphChild[] }).children);
    return out;
  };

  const numbering: {
    reference: string;
    levels: {
      level: number;
      format: (typeof LevelFormat)[keyof typeof LevelFormat];
      text: string;
      start: number;
      style: { paragraph: { indent: { left: number; hanging: number } } };
    }[];
  }[] = [];

  const paragraphOptions = (
    attrs:
      | {
          textAlign?: keyof typeof ALIGN | undefined;
          indent?: number | undefined;
          keepWithNext?: boolean | undefined;
        }
      | undefined,
  ): Record<string, unknown> => {
    const options: Record<string, unknown> = {};
    if (attrs?.textAlign) options['alignment'] = ALIGN[attrs.textAlign];
    if (attrs?.indent) options['indent'] = { left: attrs.indent * 720 };
    if (attrs?.keepWithNext) options['keepNext'] = true;
    return options;
  };

  const blockElements = (id: string, node: BlockNode): (Paragraph | Table)[] => {
    const marks = insertions.get(id) ?? [];
    switch (node.type) {
      case 'paragraph':
        return [
          new Paragraph({
            ...paragraphOptions(node.attrs),
            children: inlineChildren(node.content as Inline[] | undefined, marks, 0),
          }),
        ];
      case 'heading':
        return [
          new Paragraph({
            ...paragraphOptions(node.attrs),
            heading: HEADINGS[Math.min(6, node.attrs.level) - 1] ?? HeadingLevel.HEADING_1,
            children: inlineChildren(node.content as Inline[] | undefined, marks, 0),
          }),
        ];
      case 'blockquote': {
        let base = 0;
        return node.content.map((paragraph, index) => {
          if (index > 0) base += 1;
          const children = inlineChildren(paragraph.content as Inline[] | undefined, marks, base);
          base += blockPlainText({
            type: 'paragraph',
            ...(paragraph.content ? { content: paragraph.content } : {}),
          } as BlockNode).length;
          return new Paragraph({
            ...paragraphOptions(paragraph.attrs),
            indent: { left: 720, right: 720 },
            children,
          });
        });
      }
      case 'bulletList':
      case 'orderedList': {
        const reference = `liste-${String(numbering.length + 1)}`;
        const ordered = node.type === 'orderedList';
        numbering.push({
          reference,
          levels: Array.from({ length: 9 }, (_, level) => ({
            level,
            format: ordered ? LevelFormat.DECIMAL : LevelFormat.BULLET,
            text: ordered ? `%${String(level + 1)}.` : '•',
            start: ordered ? (node.attrs?.start ?? 1) : 1,
            style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } },
          })),
        });
        let base = 0;
        return node.content.map((item, index) => {
          if (index > 0) base += 1;
          const paragraph = item.content[0];
          const level = Math.min(8, paragraph?.attrs?.indent ?? 0);
          const children = inlineChildren(paragraph?.content as Inline[] | undefined, marks, base);
          base += blockPlainText({
            type: 'paragraph',
            ...(paragraph?.content ? { content: paragraph.content } : {}),
          } as BlockNode).length;
          return new Paragraph({
            ...(paragraph?.attrs?.textAlign ? { alignment: ALIGN[paragraph.attrs.textAlign] } : {}),
            numbering: { reference, level },
            children,
          });
        });
      }
      case 'sceneBreak':
        return [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun(sceneText(id))],
          }),
        ];
      case 'pageBreak':
        return [new Paragraph({ children: [new PageBreak()] })];
    }
  };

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
  const sceneText = (id: string): string =>
    provenance.get(id)?.sourceText ?? profile.sceneSeparator ?? '* * *';

  // Tableaux (annexe) : cellules = blocs de provenance « cell ».
  const emittedTables = new Set<number>();
  const consumed = new Set<string>();
  const tableElement = (index: number): Table => {
    emittedTables.add(index);
    const table = annex?.tables[index];
    const grid = Math.max(
      1,
      table?.grid ?? 1,
      ...(table?.rows ?? []).map((row) => row.cells.reduce((sum, cell) => sum + cell.gridSpan, 0)),
    );
    const width = Math.floor(
      (pageWidth - UNITS.mmToTwips(profile.margins.left) - UNITS.mmToTwips(profile.margins.right)) /
        grid,
    );
    return new Table({
      width: { size: width * grid, type: WidthType.DXA },
      columnWidths: Array.from({ length: grid }, () => width),
      rows: (table?.rows ?? []).map(
        (row) =>
          new TableRow({
            children: row.cells.map((cell) => {
              const blocks = cell.blockIds.flatMap((id) => {
                consumed.add(id);
                const node = source.nodes.get(id);
                return node ? blockElements(id, node) : [];
              });
              const nested = cell.tables.map((nestedIndex) => tableElement(nestedIndex));
              let children: (Paragraph | Table)[] = blocks;
              if (nested.length > 0) {
                // Un tableau imbriqué précède le paragraphe vide final de la cellule (règle Word).
                const last = cell.blockIds.at(-1);
                const lastEmpty =
                  last !== undefined &&
                  source.nodes.get(last)?.type === 'paragraph' &&
                  blockPlainText(source.nodes.get(last) as BlockNode) === '';
                children = lastEmpty
                  ? [...blocks.slice(0, -1), ...nested, ...blocks.slice(-1)]
                  : [...blocks, ...nested, new Paragraph({})];
              }
              return new TableCell({
                children: children.length > 0 ? children : [new Paragraph({})],
                ...(cell.gridSpan > 1 ? { columnSpan: cell.gridSpan } : {}),
                ...(cell.vMerge
                  ? {
                      verticalMerge:
                        cell.vMerge === 'restart'
                          ? VerticalMergeType.RESTART
                          : VerticalMergeType.CONTINUE,
                    }
                  : {}),
              });
            }),
          }),
      ),
    });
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

  // Parcours : chapitres → scènes → blocs, découpage en sections.
  const sections: {
    type: (typeof SectionType)[keyof typeof SectionType];
    children: (Paragraph | Table)[];
  }[] = [{ type: SectionType.NEXT_PAGE, children: [] }];
  const current = (): (Paragraph | Table)[] => sections.at(-1)?.children ?? [];
  const continuousAfter = new Map<string, number>();
  for (const item of annex?.sections.continuous ?? [])
    if (item.afterBlockId)
      continuousAfter.set(item.afterBlockId, (continuousAfter.get(item.afterBlockId) ?? 0) + 1);
  const endSection = (type: (typeof SectionType)[keyof typeof SectionType]): void => {
    const last = sections.at(-1);
    if (last) last.type = type;
    sections.push({ type: SectionType.NEXT_PAGE, children: [] });
  };
  const SECTION_TYPES: Record<string, (typeof SectionType)[keyof typeof SectionType]> = {
    nextPage: SectionType.NEXT_PAGE,
    oddPage: SectionType.ODD_PAGE,
    evenPage: SectionType.EVEN_PAGE,
    nextColumn: SectionType.NEXT_COLUMN,
    continuous: SectionType.CONTINUOUS,
  };

  const total = Math.max(1, source.order.length);
  let done = 0;
  for (const chapter of document.chapters) {
    const firstId = chapter.scenes[0]?.blockIds[0];
    const first = firstId ? source.nodes.get(firstId) : undefined;
    const titled =
      first?.type === 'heading' &&
      first.attrs.level === 1 &&
      blockPlainText(first).replace(/\s+/gu, ' ').trim() === chapter.title.trim();
    if (profile.chapterHeadings && chapter.title.trim() !== '' && !titled) {
      current().push(
        new Paragraph({
          heading: HeadingLevel.HEADING_1,
          children: [new TextRun({ children: textChildren(chapter.title) })],
        }),
      );
    }
    chapter.scenes.forEach((scene, sceneIndex) => {
      const sceneFirst = scene.blockIds[0] ? source.nodes.get(scene.blockIds[0]) : undefined;
      if (sceneIndex > 0 && profile.sceneSeparator !== null && sceneFirst?.type !== 'sceneBreak') {
        current().push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun(profile.sceneSeparator)],
          }),
        );
      }
      if (
        scene.title.trim() !== '' &&
        !(
          sceneFirst?.type === 'heading' && blockPlainText(sceneFirst).trim() === scene.title.trim()
        )
      ) {
        current().push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            children: [new TextRun({ children: textChildren(scene.title) })],
          }),
        );
      }
      for (const id of scene.blockIds) {
        done += 1;
        if (done % 500 === 0) hooks.progress?.(done / total);
        if (consumed.has(id)) continue;
        const node = source.nodes.get(id);
        if (!node) continue;
        const origin = provenance.get(id);
        if (origin?.source === 'cell' && origin.table !== undefined) {
          const root = rootTable(origin.table);
          if (!emittedTables.has(root)) current().push(tableElement(root));
          consumed.add(id);
          continue;
        }
        if (node.type === 'pageBreak' && origin?.kind === 'section') {
          endSection(SECTION_TYPES[origin.sectionType ?? 'nextPage'] ?? SectionType.NEXT_PAGE);
          continue;
        }
        current().push(...blockElements(id, node));
        for (let count = continuousAfter.get(id) ?? 0; count > 0; count -= 1)
          endSection(SectionType.CONTINUOUS);
      }
    });
  }
  for (const index of trailingImages) {
    const run = imageRun(index);
    if (run) current().push(new Paragraph({ children: [run] }));
  }
  // Une section vide finale (dernier saut de section) reçoit un paragraphe vide.
  const lastSection = sections.at(-1);
  if (lastSection && lastSection.children.length === 0 && sections.length > 1) {
    sections.pop();
  }

  const margins = {
    top: UNITS.mmToTwips(profile.margins.top),
    right: UNITS.mmToTwips(profile.margins.right),
    bottom: UNITS.mmToTwips(profile.margins.bottom),
    left: UNITS.mmToTwips(profile.margins.left),
  };
  const headers = profile.header
    ? {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun(profile.header)],
            }),
          ],
        }),
      }
    : undefined;
  const footers = profile.footerPageNumbers
    ? {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              children: [new TextRun({ children: [PageNumber.CURRENT] })],
            }),
          ],
        }),
      }
    : undefined;

  const docSections: ISectionOptions[] = sections.map((section, index) => ({
    properties: {
      ...(index === sections.length - 1 ? {} : { type: section.type }),
      page: {
        size: {
          width: page.width,
          height: page.height,
          orientation: landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
        },
        margin: margins,
      },
    },
    ...(headers ? { headers } : {}),
    ...(footers ? { footers } : {}),
    children: section.children,
  }));
  // Le type du dernier saut de section porte sur la section qui se termine :
  // le docx place le sectPr dans le dernier paragraphe de chaque section.
  sections.forEach((section, index) => {
    const options = docSections[index];
    if (options && index < sections.length - 1)
      (options.properties as { type?: unknown }).type = section.type;
  });

  const title = profile.title ?? document.title;
  const doc = new Document({
    title,
    creator: profile.includeAuthor && profile.author ? profile.author : '',
    lastModifiedBy: '',
    description: '',
    styles: {
      default: {
        document: {
          run: {
            font: profile.bodyFont,
            size: UNITS.ptToHalfPoints(profile.bodySize),
            language: { value: profile.language },
          } as never,
          paragraph: { spacing: { line: Math.round(240 * profile.lineSpacing) } },
        },
        heading1: {
          run: { font: profile.headingFont, size: UNITS.ptToHalfPoints(profile.bodySize * 1.8) },
          paragraph: { spacing: { before: 480, after: 240 } },
        },
        heading2: {
          run: { font: profile.headingFont, size: UNITS.ptToHalfPoints(profile.bodySize * 1.4) },
        },
        heading3: {
          run: { font: profile.headingFont, size: UNITS.ptToHalfPoints(profile.bodySize * 1.2) },
        },
      },
    },
    numbering: { config: numbering },
    footnotes,
    endnotes,
    ...(comments.length > 0 ? { comments: { children: comments } } : {}),
    sections: docSections,
  });
  hooks.progress?.(1);
  return Packer.toBuffer(doc);
}

/** Ordre des marqueurs à décalage égal : fins avant débuts, renvois en dernier. */
function order(marker: Marker): number {
  switch (marker.kind) {
    case 'linkEnd':
      return 0;
    case 'commentEnd':
      return 1;
    case 'bookmark':
      return 2;
    case 'commentStart':
      return 3;
    case 'linkStart':
      return 4;
    case 'image':
      return 5;
    case 'footnote':
    case 'endnote':
      return 6;
    case 'commentRef':
      return 7;
  }
}
