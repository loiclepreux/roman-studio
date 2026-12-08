import type { JSONContent } from '@tiptap/core';

/**
 * Conversion entre le document Tiptap de l'éditeur et les blocs RS-DOC v1
 * persistés par POC-03A.
 *
 * Le format RS-DOC ne conserve que la structure sémantique (RM-029) :
 * paragraphes, titres, citations, listes, séparateurs, marques de base.
 * La mise en forme directe (police, taille, couleur, retraits en mm,
 * interlignes…) n'est pas canonique : elle est signalée dans `losses`
 * au lieu d'être perdue silencieusement.
 *
 * Les types reproduisent volontairement le schéma Zod de POC-03A
 * (src/domain/rsBlock.ts) ; un test croisé vérifie la compatibilité.
 * Ils seront mutualisés dans packages/shared au lot L03.
 */

export type RsMark =
  | { type: 'bold' | 'italic' | 'underline' | 'strike' | 'superscript' | 'subscript' }
  | { type: 'highlight'; attrs?: { color: string | null } };

export type RsInline = { type: 'text'; text: string; marks?: RsMark[] } | { type: 'hardBreak' };

type TextAlign = 'left' | 'center' | 'right' | 'justify';

export interface RsParagraph {
  type: 'paragraph';
  attrs?: { textAlign?: TextAlign; indent?: number; keepWithNext?: boolean };
  content?: RsInline[];
}

export interface RsHeading {
  type: 'heading';
  attrs: { level: number; textAlign?: TextAlign; keepWithNext?: boolean };
  content?: RsInline[];
}

export interface RsListItem {
  type: 'listItem';
  content: RsParagraph[];
}

export type RsBlockNode =
  | RsParagraph
  | RsHeading
  | { type: 'blockquote'; content: RsParagraph[] }
  | { type: 'bulletList'; content: RsListItem[] }
  | { type: 'orderedList'; attrs?: { start: number }; content: RsListItem[] }
  | { type: 'sceneBreak' }
  | { type: 'pageBreak' };

export interface RsBlockEntry {
  id: string;
  node: RsBlockNode;
}

export interface ConversionLoss {
  blockId: string | null;
  /** Élément non conservé dans le format canonique. */
  element: string;
}

export interface ConversionResult {
  blocks: RsBlockEntry[];
  losses: ConversionLoss[];
}

const SIMPLE_MARKS = new Set(['bold', 'italic', 'underline', 'strike', 'superscript', 'subscript']);

const LAYOUT_DEFAULTS: Record<string, unknown> = {
  firstLineIndent: 0,
  leftIndent: 0,
  rightIndent: 0,
  spacingBefore: 0,
  spacingAfter: 6,
  paragraphLineHeight: 1.5,
};

const ALIGNMENTS = new Set<TextAlign>(['left', 'center', 'right', 'justify']);

class Converter {
  readonly losses: ConversionLoss[] = [];

  private blockId: string | null = null;

  lose(element: string): void {
    if (!this.losses.some((loss) => loss.blockId === this.blockId && loss.element === element)) {
      this.losses.push({ blockId: this.blockId, element });
    }
  }

  convert(doc: JSONContent): RsBlockEntry[] {
    const blocks: RsBlockEntry[] = [];

    for (const node of doc.content ?? []) {
      const id = node.attrs?.['blockId'];
      this.blockId = typeof id === 'string' && id ? id : null;

      if (this.blockId === null) {
        this.lose(`bloc ${node.type ?? '?'} sans identifiant`);
        continue;
      }

      const converted = this.block(node);

      if (converted) {
        blocks.push({ id: this.blockId, node: converted });
      }
    }

    return blocks;
  }

  private block(node: JSONContent): RsBlockNode | null {
    switch (node.type) {
      case 'paragraph':
        return this.paragraph(node);
      case 'heading': {
        const level = Number(node.attrs?.['level'] ?? 1);
        const align = this.align(node);
        this.layout(node);
        return {
          type: 'heading',
          attrs: {
            level: Math.min(6, Math.max(1, level)),
            ...(align ? { textAlign: align } : {}),
            ...(node.attrs?.['keepWithNext'] === true ? { keepWithNext: true } : {}),
          },
          ...this.inlineContent(node),
        };
      }
      case 'blockquote':
        return { type: 'blockquote', content: this.paragraphs(node, 'citation') };
      case 'bulletList':
        return { type: 'bulletList', content: this.items(node) };
      case 'orderedList': {
        const start = Number(node.attrs?.['start'] ?? 1);
        return {
          type: 'orderedList',
          ...(start !== 1 ? { attrs: { start } } : {}),
          content: this.items(node),
        };
      }
      case 'horizontalRule':
        return { type: 'sceneBreak' };
      case 'pageBreak':
        return { type: 'pageBreak' };
      case 'codeBlock':
        this.lose('bloc de code (converti en paragraphe)');
        return this.paragraph({ type: 'paragraph', content: node.content ?? [] });
      default:
        this.lose(`bloc ${node.type ?? '?'}`);
        return null;
    }
  }

  private align(node: JSONContent): TextAlign | undefined {
    const value = node.attrs?.['textAlign'];
    return typeof value === 'string' && ALIGNMENTS.has(value as TextAlign) && value !== 'left'
      ? (value as TextAlign)
      : undefined;
  }

  private layout(node: JSONContent): void {
    for (const [name, fallback] of Object.entries(LAYOUT_DEFAULTS)) {
      const value = node.attrs?.[name];

      if (value !== undefined && value !== null && value !== fallback) {
        this.lose(`mise en page directe (${name})`);
      }
    }
  }

  private paragraph(node: JSONContent): RsParagraph {
    const align = this.align(node);
    this.layout(node);

    const indent = node.attrs?.['indent'];
    const attrs = {
      ...(align ? { textAlign: align } : {}),
      ...(typeof indent === 'number' && Number.isInteger(indent) && indent > 0 && indent <= 10
        ? { indent }
        : {}),
      ...(node.attrs?.['keepWithNext'] === true ? { keepWithNext: true } : {}),
    };

    return {
      type: 'paragraph',
      ...(Object.keys(attrs).length > 0 ? { attrs } : {}),
      ...this.inlineContent(node),
    };
  }

  private paragraphs(node: JSONContent, context: string): RsParagraph[] {
    const result: RsParagraph[] = [];

    for (const child of node.content ?? []) {
      if (child.type === 'paragraph') {
        result.push(this.paragraph(child));
      } else {
        this.lose(`${child.type ?? '?'} imbriqué dans une ${context}`);
      }
    }

    return result.length > 0 ? result : [{ type: 'paragraph' }];
  }

  private items(node: JSONContent): RsListItem[] {
    const items = (node.content ?? []).map((item) => ({
      type: 'listItem' as const,
      content: this.paragraphs(item, 'liste'),
    }));

    return items.length > 0 ? items : [{ type: 'listItem', content: [{ type: 'paragraph' }] }];
  }

  private inlineContent(node: JSONContent): { content?: RsInline[] } {
    const content: RsInline[] = [];

    for (const child of node.content ?? []) {
      if (child.type === 'hardBreak') {
        content.push({ type: 'hardBreak' });
        continue;
      }

      if (child.type !== 'text' || !child.text) {
        this.lose(`élément en ligne ${child.type ?? '?'}`);
        continue;
      }

      const marks: RsMark[] = [];

      for (const mark of child.marks ?? []) {
        if (SIMPLE_MARKS.has(mark.type)) {
          marks.push({ type: mark.type } as RsMark);
        } else if (mark.type === 'highlight') {
          const color = mark.attrs?.['color'];
          marks.push(
            typeof color === 'string' && /^#[0-9a-fA-F]{6}$/u.test(color)
              ? { type: 'highlight', attrs: { color } }
              : { type: 'highlight' },
          );
        } else if (mark.type === 'textStyle') {
          const styles = Object.entries(mark.attrs ?? {})
            .filter(([, value]) => value !== null && value !== undefined && value !== '')
            .map(([name]) => name);

          if (styles.length > 0) {
            this.lose(`style de caractère direct (${styles.join(', ')})`);
          }
        } else {
          this.lose(`marque ${mark.type}`);
        }
      }

      content.push({ type: 'text', text: child.text, ...(marks.length > 0 ? { marks } : {}) });
    }

    return content.length > 0 ? { content } : {};
  }
}

/** Convertit le document de l'éditeur en blocs RS-DOC, avec le rapport des pertes. */
export function toRsBlocks(doc: JSONContent): ConversionResult {
  const converter = new Converter();
  const blocks = converter.convert(doc);
  return { blocks, losses: converter.losses };
}

function toTiptapInline(content: RsInline[] | undefined): JSONContent[] | undefined {
  return content?.map((inline) =>
    inline.type === 'hardBreak'
      ? { type: 'hardBreak' }
      : {
          type: 'text',
          text: inline.text,
          ...(inline.marks ? { marks: inline.marks.map((mark) => ({ ...mark })) } : {}),
        },
  );
}

function toTiptapParagraph(paragraph: RsParagraph, blockId?: string): JSONContent {
  const content = toTiptapInline(paragraph.content);
  const attrs: Record<string, unknown> = {
    ...(blockId ? { blockId } : {}),
    ...(paragraph.attrs?.textAlign ? { textAlign: paragraph.attrs.textAlign } : {}),
    ...(paragraph.attrs?.indent ? { indent: paragraph.attrs.indent } : {}),
    ...(paragraph.attrs?.keepWithNext ? { keepWithNext: true } : {}),
  };

  return {
    type: 'paragraph',
    ...(Object.keys(attrs).length > 0 ? { attrs } : {}),
    ...(content ? { content } : {}),
  };
}

/** Reconstruit un document Tiptap à partir de blocs RS-DOC. */
export function fromRsBlocks(blocks: readonly RsBlockEntry[]): JSONContent {
  return {
    type: 'doc',
    content: blocks.map(({ id, node }): JSONContent => {
      switch (node.type) {
        case 'paragraph':
          return toTiptapParagraph(node, id);
        case 'heading': {
          const content = toTiptapInline(node.content);
          return {
            type: 'heading',
            attrs: {
              blockId: id,
              level: node.attrs.level,
              ...(node.attrs.textAlign ? { textAlign: node.attrs.textAlign } : {}),
              ...(node.attrs.keepWithNext ? { keepWithNext: true } : {}),
            },
            ...(content ? { content } : {}),
          };
        }
        case 'blockquote':
          return {
            type: 'blockquote',
            attrs: { blockId: id },
            content: node.content.map((paragraph) => toTiptapParagraph(paragraph)),
          };
        case 'bulletList':
        case 'orderedList':
          return {
            type: node.type,
            attrs: {
              blockId: id,
              ...(node.type === 'orderedList' && node.attrs ? { start: node.attrs.start } : {}),
            },
            content: node.content.map((item) => ({
              type: 'listItem',
              content: item.content.map((paragraph) => toTiptapParagraph(paragraph)),
            })),
          };
        case 'sceneBreak':
          return { type: 'horizontalRule', attrs: { blockId: id } };
        case 'pageBreak':
          return { type: 'pageBreak', attrs: { blockId: id } };
      }
    }),
  };
}
