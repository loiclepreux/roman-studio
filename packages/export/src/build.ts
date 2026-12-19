/**
 * Génération du document Word (L09.01, repris du POC-01B ; REQ-FUN-064.01).
 *
 * Ce module ne lit ni n'écrit aucun fichier : il reçoit le roman et ses
 * images en mémoire et rend les octets du document. Il tourne dans un
 * processus isolé (sans réseau, sans disque). Règles de fidélité :
 * - texte copié tel quel (tabulations en <w:tab/>, retours à la ligne
 *   forcés en <w:br/>) ;
 * - gras, italique, souligné, barré, exposant, indice, surlignage ;
 * - notes de bas de page et de fin à leur place ;
 * - aucune macro, aucun objet intégré, aucune relation externe ;
 * - aucune information privée : auteur et « modifié par » vides.
 */
import {
  AlignmentType,
  Document,
  EndnoteReferenceRun,
  Footer,
  FootnoteReferenceRun,
  HeadingLevel,
  ImageRun,
  LevelFormat,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  Tab,
  Table,
  TableCell,
  TableRow,
  TextRun,
  VerticalMergeType,
  WidthType,
  type ParagraphChild,
} from 'docx';

import type { BlockNode, InlineNode } from '@roman-studio/shared';
import type { ManuscriptState } from '@roman-studio/writing';

import { DEFAULT_STYLE, PAGE, TEXT_WIDTH_PX, type ExportStyle } from './config.ts';
import { ExportError } from './errors.ts';
import { imageSize } from './images.ts';
import { exportPlan, hasForbiddenCharacter, innerHeadingLevel } from './plan.ts';

export interface ExportImage {
  readonly sha256: string;
  readonly mediaType: 'image/png' | 'image/jpeg';
  readonly bytes: Buffer;
}

export interface BuildInput {
  readonly title: string;
  readonly state: ManuscriptState;
  readonly images: ReadonlyMap<string, ExportImage>;
  readonly style?: ExportStyle;
}

type Mark = {
  readonly type: string;
  readonly attrs?: { readonly color?: string | null | undefined } | undefined;
};
type Paragraphish = {
  readonly attrs?:
    | {
        readonly textAlign?: 'left' | 'center' | 'right' | 'justify' | undefined;
        readonly indent?: number | undefined;
        readonly keepWithNext?: boolean | undefined;
      }
    | undefined;
  readonly content?: readonly InlineNode[] | undefined;
};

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

/** Couleurs de surlignage de Word. */
const HIGHLIGHTS: Record<string, string> = {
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
};

/** Couleur de surlignage de Word la plus proche (repris du POC-01B). */
export function nearestHighlight(color: string): string {
  const exact = HIGHLIGHTS[color.toUpperCase()];

  if (exact !== undefined) {
    return exact;
  }

  const rgb = (value: string) =>
    [1, 3, 5].map((start) => Number.parseInt(value.slice(start, start + 2), 16));
  const [r, g, b] = rgb(color) as [number, number, number];
  let best = 'yellow';
  let distance = Infinity;

  for (const [hex, name] of Object.entries(HIGHLIGHTS)) {
    const [r2, g2, b2] = rgb(hex) as [number, number, number];
    const current = (r - r2) ** 2 + (g - g2) ** 2 + (b - b2) ** 2;

    if (current < distance) {
      distance = current;
      best = name;
    }
  }

  return best;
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
      options['highlight'] = nearestHighlight(mark.attrs?.color ?? '#FFFF00');
    }
  }

  return options;
}

/** Texte → enfants d'un TextRun : chaque tabulation devient un <w:tab/>. */
function textChildren(text: string): (string | Tab)[] {
  if (hasForbiddenCharacter(text)) {
    throw new ExportError('BLOCKED', 'Caractère interdit dans un document Word.');
  }

  const children: (string | Tab)[] = [];
  text.split('\t').forEach((part, index) => {
    if (index > 0) children.push(new Tab());
    if (part.length > 0) children.push(part);
  });
  return children;
}

function paragraphOptions(attrs: Paragraphish['attrs']): Record<string, unknown> {
  const options: Record<string, unknown> = {};
  if (attrs?.textAlign !== undefined) options['alignment'] = ALIGN[attrs.textAlign];
  if (attrs?.indent !== undefined && attrs.indent > 0)
    options['indent'] = { left: attrs.indent * 720 };
  if (attrs?.keepWithNext === true) options['keepNext'] = true;
  return options;
}

export async function buildDocx(input: BuildInput): Promise<Buffer> {
  const style = input.style ?? DEFAULT_STYLE;
  const footnotes: Record<number, { children: Paragraph[] }> = {};
  const endnotes: Record<number, { children: Paragraph[] }> = {};
  let footnoteCount = 0;
  let endnoteCount = 0;
  const numbering: {
    reference: string;
    levels: {
      level: number;
      format: (typeof LevelFormat)[keyof typeof LevelFormat];
      text: string;
      start: number;
      alignment: (typeof AlignmentType)[keyof typeof AlignmentType];
      style: { paragraph: { indent: { left: number; hanging: number } } };
    }[];
  }[] = [];

  const inlineChildren = (content: readonly InlineNode[] | undefined): ParagraphChild[] => {
    const children: ParagraphChild[] = [];

    for (const inline of content ?? []) {
      if (inline.type === 'text') {
        children.push(
          new TextRun({ children: textChildren(inline.text), ...runOptions(inline.marks) }),
        );
      } else if (inline.type === 'hardBreak') {
        children.push(new TextRun({ break: 1 }));
      } else {
        // Note : ses paragraphes vont dans la partie des notes.
        const paragraphs = inline.content.map(
          (paragraph) =>
            new Paragraph({
              ...paragraphOptions(paragraph.attrs),
              children: inlineChildren(paragraph.content),
            }),
        );

        if (inline.attrs.kind === 'footnote') {
          footnoteCount += 1;
          footnotes[footnoteCount] = { children: paragraphs };
          children.push(new FootnoteReferenceRun(footnoteCount));
        } else {
          endnoteCount += 1;
          endnotes[endnoteCount] = { children: paragraphs };
          children.push(new EndnoteReferenceRun(endnoteCount));
        }
      }
    }

    return children;
  };

  const paragraph = (node: Paragraphish, extra: Record<string, unknown> = {}): Paragraph =>
    new Paragraph({
      ...paragraphOptions(node.attrs),
      ...extra,
      children: inlineChildren(node.content),
    });

  const list = (node: Extract<BlockNode, { type: 'bulletList' | 'orderedList' }>): Paragraph[] => {
    const ordered = node.type === 'orderedList';
    const reference = `liste-${String(numbering.length + 1)}`;
    numbering.push({
      reference,
      levels: Array.from({ length: 9 }, (_, level) => ({
        level,
        format: ordered ? LevelFormat.DECIMAL : LevelFormat.BULLET,
        text: ordered ? `%${String(level + 1)}.` : '•',
        start: ordered ? (node.attrs?.start ?? 1) : 1,
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 720 * (level + 1), hanging: 360 } } },
      })),
    });

    return node.content.flatMap((item) =>
      item.content.map((itemParagraph, index) =>
        index === 0
          ? paragraph(itemParagraph, { numbering: { reference, level: 0 } })
          : paragraph(itemParagraph, { indent: { left: 720 } }),
      ),
    );
  };

  const table = (node: Extract<BlockNode, { type: 'table' }>): Table => {
    // Fusions verticales : les cases couvertes sont écrites « continuées ».
    const covered = new Map<string, number>();
    let columns = 1;
    const rows = node.content.map((row, rowIndex) => {
      const cells: TableCell[] = [];
      let column = 0;
      const pushCovered = () => {
        let span = covered.get(`${String(rowIndex)}:${String(column)}`);

        while (span !== undefined) {
          cells.push(
            new TableCell({
              children: [new Paragraph({})],
              verticalMerge: VerticalMergeType.CONTINUE,
              ...(span > 1 ? { columnSpan: span } : {}),
            }),
          );
          column += span;
          span = covered.get(`${String(rowIndex)}:${String(column)}`);
        }
      };

      for (const cell of row.content) {
        pushCovered();
        const colspan = cell.attrs?.colspan ?? 1;
        const rowspan = cell.attrs?.rowspan ?? 1;

        for (let below = 1; below < rowspan; below += 1) {
          covered.set(`${String(rowIndex + below)}:${String(column)}`, colspan);
        }

        cells.push(
          new TableCell({
            children: cell.content.map((cellParagraph) => paragraph(cellParagraph)),
            ...(colspan > 1 ? { columnSpan: colspan } : {}),
            ...(rowspan > 1 ? { verticalMerge: VerticalMergeType.RESTART } : {}),
          }),
        );
        column += colspan;
      }

      pushCovered();
      columns = Math.max(columns, column);
      return { cells, header: rowIndex === 0 && node.attrs?.headerRow === true };
    });

    const width = Math.floor((PAGE.width - 2 * PAGE.margin) / columns);
    return new Table({
      width: { size: width * columns, type: WidthType.DXA },
      columnWidths: Array.from({ length: columns }, () => width),
      rows: rows.map(
        (row) =>
          new TableRow({ children: row.cells, ...(row.header ? { tableHeader: true } : {}) }),
      ),
    });
  };

  const image = (node: Extract<BlockNode, { type: 'image' }>): Paragraph[] => {
    const asset = input.images.get(node.attrs.asset);

    if (asset === undefined) {
      throw new ExportError('SOURCE_CHANGED', 'Image du roman introuvable.');
    }

    const natural = imageSize(asset.bytes, asset.mediaType);
    const target =
      node.attrs.width === undefined
        ? Math.min(natural.width, TEXT_WIDTH_PX)
        : Math.round((TEXT_WIDTH_PX * node.attrs.width) / 100);
    const width = Math.max(1, target);
    const height = Math.max(1, Math.round((natural.height * width) / natural.width));
    const result = [
      new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new ImageRun({
            type: asset.mediaType === 'image/png' ? 'png' : 'jpg',
            data: asset.bytes,
            transformation: { width, height },
            altText: { name: 'Illustration', title: '', description: node.attrs.alt },
          }),
        ],
      }),
    ];

    if (node.attrs.caption !== undefined && node.attrs.caption !== '') {
      result.push(
        new Paragraph({
          style: 'Caption',
          alignment: AlignmentType.CENTER,
          children: [new TextRun({ children: textChildren(node.attrs.caption) })],
        }),
      );
    }

    return result;
  };

  const block = (node: BlockNode): (Paragraph | Table)[] => {
    switch (node.type) {
      case 'paragraph':
        return [paragraph(node)];
      case 'heading':
        return [
          paragraph(node, {
            heading: HEADINGS[innerHeadingLevel(node.attrs.level) - 1] ?? HeadingLevel.HEADING_3,
          }),
        ];
      case 'blockquote':
        return node.content.map((quoted) =>
          paragraph(quoted, { indent: { left: 720, right: 720 } }),
        );
      case 'bulletList':
      case 'orderedList':
        return list(node);
      case 'sceneBreak':
        return [
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun(style.sceneSeparator)],
          }),
        ];
      case 'pageBreak':
        return [new Paragraph({ children: [new PageBreak()] })];
      case 'table':
        return [table(node)];
      case 'image':
        return image(node);
    }
  };

  const children: (Paragraph | Table)[] = [];

  for (const item of exportPlan(input.state)) {
    switch (item.kind) {
      case 'chapter':
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_1,
            pageBreakBefore: style.chapterOnNewPage && item.index > 0,
            children: [new TextRun({ children: textChildren(item.title) })],
          }),
        );
        break;
      case 'scene':
        children.push(
          new Paragraph({
            heading: HeadingLevel.HEADING_2,
            children: [new TextRun({ children: textChildren(item.title) })],
          }),
        );
        break;
      case 'separator':
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun(style.sceneSeparator)],
          }),
        );
        break;
      case 'block':
        children.push(...block(item.node));
        break;
    }
  }

  const size = Math.round(style.size * 2);
  const document = new Document({
    title: input.title,
    creator: '',
    lastModifiedBy: '',
    description: '',
    styles: {
      default: {
        document: {
          run: { font: style.font, size, language: { value: 'fr-FR' } } as never,
          paragraph: { spacing: { line: Math.round(240 * style.lineSpacing) } },
        },
        heading1: {
          run: { font: style.font, size: style.chapterTitleSize * 2, bold: true },
          paragraph: { spacing: { before: 480, after: 240 } },
        },
        heading2: {
          run: { font: style.font, size: style.sceneTitleSize * 2, bold: true },
          paragraph: { spacing: { before: 360, after: 120 } },
        },
        heading3: { run: { font: style.font, size: Math.round(size * 1.15), bold: true } },
      },
      paragraphStyles: [
        {
          id: 'Caption',
          name: 'caption',
          basedOn: 'Normal',
          next: 'Normal',
          run: { italics: true, size: Math.round(size * 0.85) },
        },
      ],
    },
    numbering: { config: numbering },
    footnotes,
    endnotes,
    sections: [
      {
        properties: {
          page: {
            size: { width: PAGE.width, height: PAGE.height },
            margin: {
              top: PAGE.margin,
              right: PAGE.margin,
              bottom: PAGE.margin,
              left: PAGE.margin,
            },
          },
        },
        ...(style.pageNumbers
          ? {
              footers: {
                default: new Footer({
                  children: [
                    new Paragraph({
                      alignment: AlignmentType.CENTER,
                      children: [new TextRun({ children: [PageNumber.CURRENT] })],
                    }),
                  ],
                }),
              },
            }
          : {}),
        children,
      },
    ],
  });

  return Packer.toBuffer(document);
}
