/**
 * Documents RS-DOC natifs de référence NAT-001 à NAT-010 (§ 17.12).
 *
 * Produits sans le moteur d'importation DOCX : blocs RS-DOC, annexe D14
 * et ressources sont construits directement, avec des identifiants
 * déterministes (graine). L'oracle (texte attendu, cellules, notes,
 * commentaires, illustrations, liens) est enregistré pendant la
 * génération, indépendamment du moteur et du validateur.
 * Tous les textes sont synthétiques ; aucun manuscrit réel.
 */
import { createHash } from 'node:crypto';

import {
  canonicalJson,
  createRsBlock,
  type BlockNode,
} from '../../../poc-03a-sqlite/src/domain/rsBlock.ts';
import {
  random,
  Text,
  UNICODE_FAMILIES,
} from '../../../poc-01a-docx-import/fixtures/generators/corpus.ts';
import { gif, jpeg, png, svg } from '../../../poc-01a-docx-import/fixtures/generators/media.ts';
import type { Annex } from '../../../poc-01a-docx-import/src/analyze.ts';
import {
  manifestDigest,
  SOURCE_SCHEMA,
  SOURCE_VERSION,
  type SourceDocument,
} from '../../src/source.ts';

type Mark =
  | { type: 'bold' | 'italic' | 'underline' | 'strike' | 'superscript' | 'subscript' }
  | { type: 'highlight'; attrs: { color: string | null } };
export type InlineSpec = string | { text: string; marks?: Mark[] } | { break: true };
type Inline = { type: 'text'; text: string; marks?: Mark[] } | { type: 'hardBreak' };
type ParagraphAttrs = {
  textAlign?: 'left' | 'center' | 'right' | 'justify';
  indent?: number;
  keepWithNext?: boolean;
};

export interface NativeOracle {
  /** Jetons du flux principal (un par paragraphe), profil par défaut. */
  main: string[];
  /** Cellules par tableau (ordre de lecture), texte des paragraphes joint par « \n ». */
  cells: string[][];
  notes: string[];
  comments: string[];
  /** Empreintes des illustrations dans l'ordre du document. */
  images: string[];
  links: string[];
  words: number;
}

export interface NativeDocument {
  id: string;
  source: SourceDocument;
  /** Ressources à écrire dans l'espace de travail (chemins relatifs). */
  files: { path: string; bytes: Buffer }[];
  oracle: NativeOracle;
}

function inlineText(content: readonly Inline[]): string {
  return content.map((inline) => (inline.type === 'text' ? inline.text : '\n')).join('');
}

function toInlines(parts: readonly InlineSpec[]): Inline[] {
  const out: Inline[] = [];
  for (const part of parts) {
    if (typeof part === 'string') {
      if (part !== '') out.push({ type: 'text', text: part });
    } else if ('break' in part) out.push({ type: 'hardBreak' });
    else if (part.text !== '')
      out.push(
        part.marks && part.marks.length > 0
          ? { type: 'text', text: part.text, marks: part.marks }
          : { type: 'text', text: part.text },
      );
  }
  // Forme normalisée (éditeur) : segments adjacents de mêmes marques fusionnés.
  const merged: Inline[] = [];
  for (const inline of out) {
    const last = merged.at(-1);
    if (
      last?.type === 'text' &&
      inline.type === 'text' &&
      JSON.stringify(last.marks ?? []) === JSON.stringify(inline.marks ?? [])
    ) {
      merged[merged.length - 1] = { ...last, text: last.text + inline.text };
    } else merged.push(inline);
  }
  return merged;
}

export function bmp(width: number, height: number, seed = 0): Buffer {
  const row = Math.ceil((width * 3) / 4) * 4;
  const size = 54 + row * height;
  const out = Buffer.alloc(size, seed % 251);
  out.write('BM', 0, 'latin1');
  out.writeUInt32LE(size, 2);
  out.writeUInt32LE(0, 6);
  out.writeUInt32LE(54, 10);
  out.writeUInt32LE(40, 14);
  out.writeInt32LE(width, 18);
  out.writeInt32LE(height, 22);
  out.writeUInt16LE(1, 26);
  out.writeUInt16LE(24, 28);
  out.writeUInt32LE(0, 30);
  out.writeUInt32LE(row * height, 34);
  out.writeInt32LE(2835, 38);
  out.writeInt32LE(2835, 42);
  out.writeUInt32LE(0, 46);
  out.writeUInt32LE(0, 50);
  return out;
}

const sha = (data: Buffer | string): string => createHash('sha256').update(data).digest('hex');

/** Constructeur de document natif : blocs, annexe et oracle tenus ensemble. */
export class NativeBuilder {
  readonly text: Text;
  private readonly next: () => number;
  private readonly projectId: string;
  private readonly manuscriptId: string;
  private readonly blocks: SourceDocument['blocks'] = [];
  private readonly chapters: SourceDocument['chapters'] = [];
  private readonly files: NativeDocument['files'] = [];
  private readonly annex: Annex;
  private readonly oracle: NativeOracle = {
    main: [],
    cells: [],
    notes: [],
    comments: [],
    images: [],
    links: [],
    words: 0,
  };
  /** Texte de chaque bloc (positions des marqueurs). */
  private readonly texts = new Map<string, string>();

  private readonly seed: number;
  private readonly title: string;

  constructor(seed: number, title: string) {
    this.seed = seed;
    this.title = title;
    this.text = new Text(seed);
    this.next = random(seed ^ 0x5bd1e995);
    this.projectId = this.uuid();
    this.manuscriptId = this.uuid();
    this.annex = {
      blocks: [],
      tables: [],
      images: [],
      notes: [],
      comments: [],
      bookmarks: [],
      links: [],
      fields: [],
      headers: [],
      footers: [],
      textboxes: [],
      equations: [],
      toc: [],
      sections: { count: 1, continuous: [] },
      ole: [],
      shapes: 0,
    };
  }

  /** UUID v4 déterministe. */
  uuid(): string {
    const bytes = Buffer.alloc(16);
    for (let index = 0; index < 16; index += 1) bytes[index] = Math.floor(this.next() * 256);
    bytes[6] = ((bytes[6] ?? 0) & 0x0f) | 0x40;
    bytes[8] = ((bytes[8] ?? 0) & 0x3f) | 0x80;
    const hex = bytes.toString('hex');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  private get scene(): SourceDocument['chapters'][number]['scenes'][number] {
    const chapter = this.chapters.at(-1);
    const scene = chapter?.scenes.at(-1);
    if (!scene) throw new Error('Aucune scène ouverte.');
    return scene;
  }

  /** Chapitre ouvert par un titre de niveau 1 identique (aucun titre ajouté à l'export). */
  chapter(title: string): this {
    this.chapters.push({ id: this.uuid(), title, scenes: [] });
    this.newScene(false);
    this.heading(1, title);
    return this;
  }

  /** Nouvelle scène ; à partir de la deuxième, un séparateur explicite l'ouvre. */
  newScene(separator = true): this {
    const chapter = this.chapters.at(-1);
    if (!chapter) throw new Error('Aucun chapitre ouvert.');
    chapter.scenes.push({ id: this.uuid(), title: '', blockIds: [] });
    if (separator && chapter.scenes.length > 1) this.sceneBreak();
    return this;
  }

  private push(
    node: BlockNode,
    options: { flow?: string[]; cell?: { table: number; row: number; cell: number } } = {},
  ): string {
    const id = this.uuid();
    const block = createRsBlock(id, node);
    this.blocks.push({
      id,
      manuscriptId: this.manuscriptId,
      hash: sha(canonicalJson(block)),
      block,
    });
    this.scene.blockIds.push(id);
    if (options.cell) {
      this.annex.blocks.push({
        id,
        provenance: { source: 'cell', paragraphs: [], kind: 'paragraph', ...options.cell },
      });
    }
    if (options.flow) this.oracle.main.push(...options.flow);
    return id;
  }

  private count(text: string): void {
    this.oracle.words += text.split(/\s+/u).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  }

  paragraph(parts: readonly InlineSpec[] | string, attrs?: ParagraphAttrs): string {
    const content = toInlines(typeof parts === 'string' ? [parts] : parts);
    const text = inlineText(content);
    this.count(text);
    const node = {
      type: 'paragraph',
      ...(attrs && Object.keys(attrs).length > 0 ? { attrs } : {}),
      ...(content.length > 0 ? { content } : {}),
    } as BlockNode;
    const id = this.push(node, { flow: [text] });
    this.texts.set(id, text);
    return id;
  }

  heading(level: number, title: string): string {
    this.count(title);
    const id = this.push(
      { type: 'heading', attrs: { level }, content: [{ type: 'text', text: title }] } as BlockNode,
      { flow: [title] },
    );
    this.texts.set(id, title);
    return id;
  }

  blockquote(paragraphs: readonly string[]): string {
    paragraphs.forEach((text) => this.count(text));
    return this.push(
      {
        type: 'blockquote',
        content: paragraphs.map((text) => ({
          type: 'paragraph',
          content: [{ type: 'text', text }],
        })),
      } as BlockNode,
      { flow: [...paragraphs] },
    );
  }

  /** Liste ; chaque élément porte son niveau (indentation 0 à 8). */
  list(
    ordered: boolean,
    items: readonly { text: string; level: number }[],
    start?: number,
  ): string {
    items.forEach((item) => this.count(item.text));
    const node = {
      type: ordered ? 'orderedList' : 'bulletList',
      ...(ordered && start !== undefined ? { attrs: { start } } : {}),
      content: items.map((item) => ({
        type: 'listItem',
        content: [
          {
            type: 'paragraph',
            ...(item.level > 0 ? { attrs: { indent: item.level } } : {}),
            content: [{ type: 'text', text: item.text }],
          },
        ],
      })),
    } as BlockNode;
    return this.push(node, { flow: items.map((item) => item.text) });
  }

  sceneBreak(): string {
    return this.push({ type: 'sceneBreak' } as BlockNode, { flow: ['* * *'] });
  }

  pageBreak(): string {
    return this.push({ type: 'pageBreak' } as BlockNode, { flow: ['⟨PAGE⟩'] });
  }

  sectionBreak(type: 'nextPage' | 'oddPage' | 'evenPage' | 'continuous'): string {
    if (type === 'continuous') {
      const after = this.scene.blockIds.at(-1) ?? null;
      this.annex.sections.continuous.push({ afterBlockId: after });
      this.annex.sections.count += 1;
      this.oracle.main.push('⟨SECTION:continuous⟩');
      return after ?? '';
    }
    // Règle Word : après un tableau, un paragraphe vide porte le saut de section.
    const previous = this.scene.blockIds.at(-1);
    if (
      previous !== undefined &&
      this.annex.blocks.some((block) => block.id === previous && block.provenance.source === 'cell')
    )
      this.oracle.main.push('');
    const id = this.push({ type: 'pageBreak' } as BlockNode, { flow: [`⟨SECTION:${type}⟩`] });
    this.annex.blocks.push({
      id,
      provenance: { source: 'flow', paragraphs: [], kind: 'section', sectionType: type },
    });
    this.annex.sections.count += 1;
    return id;
  }

  /**
   * Tableau : `cells[r][c]` = paragraphes de la cellule ; `spans` et
   * `merges` décrivent les fusions ; `nested` place un tableau dans une
   * cellule. Retourne l'indice du tableau.
   */
  table(
    rows: readonly (readonly {
      paragraphs: string[];
      span?: number;
      merge?: 'restart' | 'continue';
      nested?: string[][];
    }[])[],
    parent?: { table: number; row: number; cell: number },
  ): number {
    const index = this.annex.tables.length;
    const grid = Math.max(
      ...rows.map((row) => row.reduce((sum, cell) => sum + (cell.span ?? 1), 0)),
    );
    const record: Annex['tables'][number] = {
      index,
      grid,
      rows: [],
      ...(parent ? { parent } : {}),
    };
    this.annex.tables.push(record);
    const cellsOracle: string[] = [];
    this.oracle.cells.push(cellsOracle);
    rows.forEach((row, rowIndex) => {
      const cells: Annex['tables'][number]['rows'][number]['cells'] = [];
      record.rows.push({ cells });
      row.forEach((cell, cellIndex) => {
        const paragraphs =
          cell.merge === 'continue' ? [''] : cell.paragraphs.length > 0 ? cell.paragraphs : [''];
        const blockIds = paragraphs.map((text) => {
          this.count(text);
          const content = text === '' ? [] : [{ type: 'text', text }];
          return this.push(
            { type: 'paragraph', ...(content.length > 0 ? { content } : {}) } as BlockNode,
            { cell: { table: index, row: rowIndex, cell: cellIndex } },
          );
        });
        cellsOracle.push(paragraphs.join('\n'));
        const entry: (typeof cells)[number] = { gridSpan: cell.span ?? 1, blockIds, tables: [] };
        if (cell.merge) entry.vMerge = cell.merge;
        cells.push(entry);
        if (cell.nested) {
          const nestedIndex = this.table(
            cell.nested.map((nestedRow) => nestedRow.map((text) => ({ paragraphs: [text] }))),
            { table: index, row: rowIndex, cell: cellIndex },
          );
          entry.tables.push(nestedIndex);
          // Paragraphe vide final de la cellule (règle Word : une cellule finit par un paragraphe).
          const closing = this.push({ type: 'paragraph' } as BlockNode, {
            cell: { table: index, row: rowIndex, cell: cellIndex },
          });
          entry.blockIds.push(closing);
          cellsOracle[cellsOracle.length - 1] = [...paragraphs, ''].join('\n');
        }
      });
    });
    return index;
  }

  /** Illustration en ligne au décalage `offset` du bloc. */
  image(
    blockId: string,
    offset: number,
    format: 'png' | 'jpeg' | 'gif' | 'bmp' | 'svg',
    width: number,
    height: number,
    alt: string,
  ): void {
    const seed = this.annex.images.length + 1;
    const bytes =
      format === 'png'
        ? png(width, height, seed)
        : format === 'jpeg'
          ? jpeg(width, height, seed)
          : format === 'gif'
            ? gif(width, height, seed)
            : format === 'bmp'
              ? bmp(width, height, seed)
              : svg(width, height, `<circle cx="1" cy="1" r="${String(seed)}"/>`);
    const assetId = this.uuid();
    const extension = format === 'jpeg' ? 'jpg' : format;
    const path = `assets/images/${assetId}.${extension}`;
    this.files.push({ path, bytes });
    const digest = sha(bytes);
    this.annex.images.push({
      index: this.annex.images.length,
      story: 'document',
      status: 'extracted',
      format,
      sha256: digest,
      size: bytes.length,
      width,
      height,
      name: `Illustration ${String(seed)}`,
      alt,
      title: '',
      position: { blockId, offset },
      assetId,
    } as Annex['images'][number]);
    this.resources.push({
      id: assetId,
      projectId: this.projectId,
      path,
      size: bytes.length,
      sha256: digest,
      mime:
        format === 'svg' ? 'image/svg+xml' : format === 'jpeg' ? 'image/jpeg' : `image/${format}`,
    });
    this.oracle.images.push(digest);
  }

  private readonly resources: SourceDocument['resources'] = [];

  note(kind: 'footnote' | 'endnote', blockId: string, offset: number, text: string): void {
    this.annex.notes.push({
      kind,
      id: String(this.annex.notes.length + 1),
      text,
      position: { blockId, offset },
      referenced: true,
    });
    this.oracle.notes.push(`${kind}:${text}`);
  }

  comment(blockId: string, start: number, end: number, author: string, text: string): void {
    this.annex.comments.push({
      id: String(this.annex.comments.length),
      author,
      initials: author.slice(0, 2).toUpperCase(),
      date: '2026-01-15T10:00:00Z',
      text,
      start: { blockId, offset: start },
      end: { blockId, offset: end },
      reference: { blockId, offset: end },
    });
    this.oracle.comments.push(`${author}:${text}`);
  }

  /** Lien sur le texte [offset, offset + longueur) d'un paragraphe existant. */
  link(
    blockId: string,
    offset: number,
    length: number,
    target: { url: string } | { anchor: string },
  ): void {
    const text = (this.texts.get(blockId) ?? '').slice(offset, offset + length);
    if ('url' in target) {
      this.annex.links.push({
        target: target.url,
        external: true,
        text,
        safe: true,
        position: { blockId, offset },
      });
      this.oracle.links.push(`${target.url}:${text}`);
    } else {
      this.annex.links.push({
        target: `#${target.anchor}`,
        external: false,
        text,
        safe: true,
        anchor: target.anchor,
        position: { blockId, offset },
      });
      this.oracle.links.push(`#${target.anchor}:${text}`);
    }
  }

  bookmark(name: string, blockId: string, offset = 0): void {
    this.annex.bookmarks.push({ name, position: { blockId, offset } });
  }

  build(id: string): NativeDocument {
    const revisionId = this.uuid();
    const source: SourceDocument = {
      schema: SOURCE_SCHEMA,
      version: SOURCE_VERSION,
      projectId: this.projectId,
      manuscriptId: this.manuscriptId,
      revision: { id: revisionId, manuscriptId: this.manuscriptId, sequence: 1 },
      title: this.title,
      chapters: this.chapters,
      blocks: this.blocks,
      manifest: { blockCount: this.blocks.length, sha256: manifestDigest(this.blocks) },
      annex: this.annex as unknown as SourceDocument['annex'],
      resources: this.resources,
    };
    return { id, source, files: this.files, oracle: this.oracle };
  }

  get seedValue(): number {
    return this.seed;
  }
}

// ─── Compositions NAT-001 à NAT-010 ──────────────────────────────────────

/** Paragraphes de `perParagraph` mots jusqu'à `words` mots. */
function prose(builder: NativeBuilder, words: number, perParagraph: number): string[] {
  const ids: string[] = [];
  let remaining = words;
  while (remaining > 0) {
    const count = Math.min(perParagraph, remaining);
    ids.push(builder.paragraph(builder.text.words(count)));
    remaining -= count;
  }
  return ids;
}

export function nat001(seed = 101): NativeDocument {
  const builder = new NativeBuilder(seed, 'Le phare fictif');
  builder.chapter('Chapitre unique');
  builder.paragraph(builder.text.words(98));
  return builder.build('NAT-001');
}

export function nat002(seed = 102): NativeDocument {
  const builder = new NativeBuilder(seed, 'Familles de caractères');
  builder.chapter('Unicode');
  const families = Object.values(UNICODE_FAMILIES);
  for (let index = 0; index < 49; index += 1) {
    const family = families[index % families.length] ?? '';
    builder.paragraph(`${builder.text.words(36)} ${family}\t${builder.text.words(2)}`);
  }
  return builder.build('NAT-002');
}

export function nat003(seed = 103): NativeDocument {
  const builder = new NativeBuilder(seed, 'Dix chapitres');
  for (let chapter = 1; chapter <= 10; chapter += 1) {
    builder.chapter(`Chapitre ${String(chapter)}`);
    for (let scene = 1; scene <= 5; scene += 1) {
      if (scene > 1) builder.newScene();
      prose(builder, 400, 40);
    }
  }
  return builder.build('NAT-003');
}

export function nat004(seed = 104): NativeDocument {
  const builder = new NativeBuilder(seed, 'Typographie');
  builder.chapter('Propriétés typographiques');
  const marks: Mark[][] = [
    [{ type: 'bold' }],
    [{ type: 'italic' }],
    [{ type: 'underline' }],
    [{ type: 'strike' }],
    [{ type: 'superscript' }],
    [{ type: 'subscript' }],
    [{ type: 'highlight', attrs: { color: '#FFFF00' } }],
    [{ type: 'highlight', attrs: { color: '#00FF00' } }],
    [{ type: 'bold' }, { type: 'italic' }],
    [{ type: 'bold' }, { type: 'underline' }, { type: 'italic' }],
  ];
  const aligns = ['left', 'center', 'right', 'justify'] as const;
  for (let index = 0; index < 98; index += 1) {
    const mark = marks[index % marks.length] ?? [];
    const parts: InlineSpec[] = [
      `${builder.text.words(15)} `,
      { text: builder.text.words(10), marks: mark },
      ` ${builder.text.words(14)}`,
    ];
    if (index % 7 === 0) parts.push({ break: true }, builder.text.words(1));
    if (index % 11 === 0) parts.push(`\t${builder.text.words(1)}`);
    const attrs: ParagraphAttrs = {};
    const align = aligns[index % 4];
    if (index % 4 !== 0 && align) attrs.textAlign = align;
    if (index % 9 === 0) attrs.keepWithNext = true;
    if (index % 13 === 0) attrs.indent = 1 + (index % 3);
    builder.paragraph(parts, attrs);
  }
  builder.blockquote([builder.text.words(20), builder.text.words(20)]);
  return builder.build('NAT-004');
}

export function nat005(seed = 105): NativeDocument {
  const builder = new NativeBuilder(seed, 'Listes');
  builder.chapter('Listes imbriquées');
  let produced = 0;
  let list = 0;
  while (produced < 300) {
    const size = Math.min(30, 300 - produced);
    const items = Array.from({ length: size }, (_, index) => ({
      text: builder.text.words(builder.text.int(3, 9)),
      level: index === 0 ? 0 : Math.min(4, Math.abs((index % 9) - 4)),
    }));
    builder.list(list % 2 === 1, items, list % 4 === 3 ? 5 : undefined);
    builder.paragraph(builder.text.words(12));
    produced += size;
    list += 1;
  }
  return builder.build('NAT-005');
}

export function nat006(seed = 106): NativeDocument {
  const builder = new NativeBuilder(seed, 'Tableaux');
  builder.chapter('Tableaux');
  const words = (count: number): string => builder.text.words(count);
  for (let index = 0; index < 10; index += 1) {
    builder.paragraph(words(10));
    builder.table(
      Array.from({ length: 3 }, () =>
        Array.from({ length: 3 }, () => ({ paragraphs: [words(4)] })),
      ),
    );
  }
  for (let index = 0; index < 5; index += 1) {
    builder.paragraph(words(10));
    builder.table([
      [
        { paragraphs: [words(3)], span: 2 },
        { paragraphs: [words(3)], merge: 'restart' },
      ],
      [
        { paragraphs: [words(3)] },
        { paragraphs: [words(3)] },
        { paragraphs: [], merge: 'continue' },
      ],
      [{ paragraphs: [words(3), words(2)] }, { paragraphs: [words(3)], span: 2 }],
    ]);
  }
  for (let index = 0; index < 5; index += 1) {
    builder.paragraph(words(10));
    builder.table([
      [
        {
          paragraphs: [words(3)],
          nested: [
            [words(2), words(2)],
            [words(2), words(2)],
          ],
        },
        { paragraphs: [words(3)] },
      ],
      [{ paragraphs: [words(3)] }, { paragraphs: [words(3)] }],
    ]);
  }
  builder.paragraph(words(10));
  return builder.build('NAT-006');
}

export function nat007(seed = 107): NativeDocument {
  const builder = new NativeBuilder(seed, 'Illustrations');
  builder.chapter('Illustrations');
  const formats = ['png', 'jpeg', 'gif', 'bmp', 'svg'] as const;
  for (let index = 0; index < 40; index += 1) {
    const text = builder.text.words(12);
    const id = builder.paragraph(text);
    const format = formats[index % formats.length] ?? 'png';
    builder.image(
      id,
      index % 3 === 0 ? 0 : text.length,
      format,
      40 + (index % 7) * 10,
      30 + (index % 5) * 10,
      `Illustration fictive numéro ${String(index + 1)}`,
    );
  }
  return builder.build('NAT-007');
}

export function nat008(seed = 108): NativeDocument {
  const builder = new NativeBuilder(seed, 'Annotations');
  builder.chapter('Notes et commentaires');
  const authors = ['Relectrice A', 'Relecteur B', 'Éditrice C'];
  for (let index = 0; index < 50; index += 1) {
    const text = builder.text.words(20);
    const id = builder.paragraph(text);
    const offset = text.indexOf(' ', 10);
    builder.note(
      index < 30 ? 'footnote' : 'endnote',
      id,
      offset > 0 ? offset : text.length,
      builder.text.words(8),
    );
    if (index < 30)
      builder.comment(
        id,
        0,
        Math.min(text.length, 20),
        authors[index % authors.length] ?? 'A',
        builder.text.words(6),
      );
  }
  const target = builder.paragraph(`Ancre fictive ${builder.text.words(5)}`);
  builder.bookmark('ancre_fictive', target);
  const linking = builder.paragraph(
    `Voir le site fictif et l’ancre interne ${builder.text.words(4)}`,
  );
  builder.link(linking, 4, 14, { url: 'https://exemple.invalid/roman' });
  builder.link(linking, 24, 15, { anchor: 'ancre_fictive' });
  return builder.build('NAT-008');
}

export function nat009(seed = 109): NativeDocument {
  const builder = new NativeBuilder(seed, 'Sections');
  builder.chapter('Première partie');
  prose(builder, 200, 50);
  builder.sectionBreak('nextPage');
  builder.paragraph(builder.text.words(40));
  builder.sectionBreak('oddPage');
  builder.paragraph(builder.text.words(40));
  builder.sectionBreak('continuous');
  builder.paragraph(builder.text.words(40));
  builder.pageBreak();
  builder.chapter('Seconde partie');
  builder.list(
    true,
    Array.from({ length: 12 }, (_, index) => ({ text: builder.text.words(5), level: index % 3 })),
    3,
  );
  builder.sectionBreak('evenPage');
  prose(builder, 120, 40);
  return builder.build('NAT-009');
}

export function nat010(seed = 110, scale = 1): NativeDocument {
  const builder = new NativeBuilder(seed, 'Roman composite');
  const formats = ['png', 'jpeg', 'gif', 'svg'] as const;
  let figures = 0;
  for (let chapter = 1; chapter <= 40; chapter += 1) {
    builder.chapter(`Chapitre ${String(chapter)}`);
    for (let scene = 1; scene <= 5; scene += 1) {
      if (scene > 1) builder.newScene();
      const ids = prose(builder, Math.round(486 * scale), 54);
      const first = ids[0];
      if (first && scene === 1) {
        builder.note('footnote', first, 0, builder.text.words(6));
        builder.comment(first, 0, 5, 'Relectrice A', builder.text.words(4));
      }
      if (scene === 3 && first) {
        builder.image(
          first,
          0,
          formats[figures % formats.length] ?? 'png',
          60,
          40,
          `Figure ${String(figures + 1)}`,
        );
        figures += 1;
      }
    }
    if (chapter % 8 === 0)
      builder.table([
        [{ paragraphs: [builder.text.words(3)] }, { paragraphs: [builder.text.words(3)] }],
      ]);
    if (chapter % 10 === 0)
      builder.list(false, [
        { text: builder.text.words(4), level: 0 },
        { text: builder.text.words(4), level: 1 },
      ]);
  }
  return builder.build('NAT-010');
}

export const NATIVE_DOCUMENTS: Record<string, () => NativeDocument> = {
  'NAT-001': nat001,
  'NAT-002': nat002,
  'NAT-003': nat003,
  'NAT-004': nat004,
  'NAT-005': nat005,
  'NAT-006': nat006,
  'NAT-007': nat007,
  'NAT-008': nat008,
  'NAT-009': nat009,
  'NAT-010': nat010,
};

/**
 * Corpus composite de reproductibilité (TEST-263) : listes, structure,
 * Unicode, typographie, tableaux, illustrations, annotations, sections.
 */
export function compositeOf(seed: number): NativeDocument {
  const builder = new NativeBuilder(seed, `Composite ${String(seed)}`);
  const families = Object.values(UNICODE_FAMILIES);
  for (let chapter = 1; chapter <= 3; chapter += 1) {
    builder.chapter(`Chapitre ${String(chapter)}`);
    for (let scene = 1; scene <= 2; scene += 1) {
      if (scene > 1) builder.newScene();
      const first = builder.paragraph(
        [
          `${builder.text.words(20)} `,
          { text: builder.text.words(4), marks: [{ type: 'italic' }] },
          ` ${families[(chapter + scene) % families.length] ?? ''}`,
        ],
        { textAlign: 'justify' },
      );
      builder.note('footnote', first, 4, builder.text.words(5));
      builder.comment(first, 0, 6, 'Relectrice A', builder.text.words(4));
      const linked = builder.paragraph(`Lien ${builder.text.words(6)}`);
      builder.link(linked, 0, 4, { url: 'https://exemple.invalid/composite' });
      builder.list(scene % 2 === 0, [
        { text: builder.text.words(4), level: 0 },
        { text: builder.text.words(4), level: 1 },
        { text: builder.text.words(4), level: 2 },
      ]);
      const figure = builder.paragraph(builder.text.words(8));
      builder.image(
        figure,
        0,
        (['png', 'jpeg', 'gif', 'svg'] as const)[(chapter + scene) % 4] ?? 'png',
        24,
        16,
        `Figure ${String(chapter)}.${String(scene)}`,
      );
    }
    builder.table([
      [
        { paragraphs: [builder.text.words(2)], span: 2 },
        { paragraphs: [builder.text.words(2)], merge: 'restart' },
      ],
      [
        {
          paragraphs: [builder.text.words(2)],
          nested: [[builder.text.words(1), builder.text.words(1)]],
        },
        { paragraphs: [builder.text.words(2)] },
        { paragraphs: [], merge: 'continue' },
      ],
    ]);
    if (chapter === 2) builder.paragraph(builder.text.words(6));
    if (chapter < 3) builder.sectionBreak(chapter === 1 ? 'nextPage' : 'continuous');
  }
  return builder.build(`COMPOSITE-${String(seed)}`);
}
