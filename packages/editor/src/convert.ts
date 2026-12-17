import type { JSONContent } from '@tiptap/core';

import { canonicalJson, type BlockNode } from '@roman-studio/shared';

/**
 * Conversion entre les blocs RS-DOC d'une scène et le document de
 * l'éditeur (L06.02, L06.05 ; REQ-FUN-027.01, 027.02, 029.01, 029.02).
 *
 * Règles :
 * - chaque bloc de premier niveau porte son identifiant (`blockId`) ;
 * - tableaux, images et notes se modifient (L06.05) ; les changements de
 *   scène et sauts de page restent des blocs protégés, jamais perdus ;
 * - les attributs de paragraphe venus d'une importation (alignement,
 *   retrait, « garder avec le suivant ») et la mise en forme des notes
 *   sont gardés à l'identique ;
 * - le texte brut n'est jamais stocké : il se calcule à partir des blocs.
 */

export const PRESERVED_NODE = 'rsPreserved';
export const IMAGE_NODE = 'rsImage';
export const NOTE_NODE = 'rsNote';

/** Marques que l'éditeur sait afficher et conserver. */
const MARKS = new Set([
  'bold',
  'italic',
  'underline',
  'strike',
  'superscript',
  'subscript',
  'highlight',
]);

export interface SceneBlock {
  readonly id: string;
  readonly node: BlockNode;
}

/** Nœud RS-DOC lu sans présupposer sa forme exacte (validée par le domaine). */
interface RsNode {
  readonly type: string;
  readonly attrs?: Record<string, unknown>;
  readonly content?: readonly RsNode[];
  readonly text?: string;
  readonly marks?: readonly { type: string; attrs?: Record<string, unknown> }[];
}

export type NoteKind = 'footnote' | 'endnote';

/** Libellé affiché pour un bloc protégé. */
export function preservedLabel(node: BlockNode): string {
  return node.type === 'pageBreak' ? 'Saut de page' : 'Changement de scène';
}

function attrsOf(node: RsNode): string | null {
  const { attrs } = node;

  if (attrs === undefined) {
    return null;
  }

  const kept = Object.fromEntries(Object.entries(attrs).filter(([key]) => key !== 'level'));
  return Object.keys(kept).length === 0 ? null : canonicalJson(kept);
}

/** Texte d'une note, sans mise en forme (aperçu et lecteurs d'écran). */
export function noteText(paragraphs: readonly RsNode[]): string {
  return paragraphs
    .map((paragraph) =>
      (paragraph.content ?? [])
        .map((inline) => (inline.type === 'text' ? (inline.text ?? '') : '\n'))
        .join(''),
    )
    .join('\n');
}

/** Paragraphes d'une note saisie en texte simple (une ligne = un paragraphe). */
export function noteParagraphs(text: string): RsNode[] {
  const lines = text.split(/\r?\n/u).map((line) => line.trim());
  const kept = lines.filter((line) => line !== '');
  return (kept.length === 0 ? [''] : kept).map((line) =>
    line === ''
      ? { type: 'paragraph' }
      : { type: 'paragraph', content: [{ type: 'text', text: line }] },
  );
}

function inlineToEditor(inline: RsNode): JSONContent {
  switch (inline.type) {
    case 'hardBreak':
      return { type: 'hardBreak' };
    case 'note': {
      const paragraphs = inline.content ?? [];
      return {
        type: NOTE_NODE,
        attrs: {
          kind: inline.attrs?.['kind'] === 'endnote' ? 'endnote' : 'footnote',
          source: canonicalJson(paragraphs),
          preview: noteText(paragraphs),
        },
      };
    }
    default:
      return inline.marks === undefined
        ? { type: 'text', text: inline.text ?? '' }
        : {
            type: 'text',
            text: inline.text ?? '',
            marks: inline.marks.map((mark) =>
              mark.attrs === undefined
                ? { type: mark.type }
                : { type: mark.type, attrs: { ...mark.attrs } },
            ),
          };
  }
}

function textBlockToEditor(
  type: 'paragraph' | 'heading',
  node: RsNode,
  extra: Record<string, unknown>,
): JSONContent {
  const content = (node.content ?? []).map(inlineToEditor);
  return {
    type,
    attrs: { ...extra, rsAttrs: attrsOf(node) },
    ...(content.length === 0 ? {} : { content }),
  };
}

function cellToEditor(cell: RsNode, header: boolean): JSONContent {
  const colspan = Number(cell.attrs?.['colspan'] ?? 1);
  const rowspan = Number(cell.attrs?.['rowspan'] ?? 1);
  const paragraphs = cell.content ?? [];
  return {
    type: header ? 'tableHeader' : 'tableCell',
    attrs: { colspan, rowspan, colwidth: null },
    content:
      paragraphs.length === 0
        ? [{ type: 'paragraph', attrs: { rsAttrs: null } }]
        : paragraphs.map((paragraph) => textBlockToEditor('paragraph', paragraph, {})),
  };
}

function nodeToEditor(id: string, block: BlockNode): JSONContent {
  const node = block as RsNode;

  switch (node.type) {
    case 'paragraph':
      return textBlockToEditor('paragraph', node, { blockId: id });
    case 'heading':
      return textBlockToEditor('heading', node, { blockId: id, level: node.attrs?.['level'] });
    case 'blockquote':
      return {
        type: 'blockquote',
        attrs: { blockId: id },
        content: (node.content ?? []).map((paragraph) =>
          textBlockToEditor('paragraph', paragraph, {}),
        ),
      };
    case 'bulletList':
    case 'orderedList':
      return {
        type: node.type,
        attrs: {
          blockId: id,
          ...(node.type === 'orderedList' && node.attrs !== undefined
            ? { start: node.attrs['start'] }
            : {}),
        },
        content: (node.content ?? []).map((item) => ({
          type: 'listItem',
          content: (item.content ?? []).map((paragraph) =>
            textBlockToEditor('paragraph', paragraph, {}),
          ),
        })),
      };
    case 'table': {
      const header = node.attrs?.['headerRow'] === true;
      return {
        type: 'table',
        attrs: { blockId: id },
        content: (node.content ?? []).map((row, position) => ({
          type: 'tableRow',
          content: (row.content ?? []).map((cell) => cellToEditor(cell, header && position === 0)),
        })),
      };
    }
    case 'image':
      return {
        type: IMAGE_NODE,
        attrs: {
          blockId: id,
          asset: node.attrs?.['asset'],
          alt: node.attrs?.['alt'] ?? '',
          caption: node.attrs?.['caption'] ?? null,
          width: node.attrs?.['width'] ?? null,
        },
      };
    default:
      // Changement de scène, saut de page : protégés.
      return {
        type: PRESERVED_NODE,
        attrs: { blockId: id, source: canonicalJson(block), label: preservedLabel(block) },
      };
  }
}

/** Document de l'éditeur pour les blocs d'une scène. */
export function blocksToDoc(blocks: readonly SceneBlock[]): JSONContent {
  const content = blocks.map((block) => nodeToEditor(block.id, block.node));
  return {
    type: 'doc',
    content: content.length === 0 ? [{ type: 'paragraph', attrs: { rsAttrs: null } }] : content,
  };
}

// --- Éditeur → RS-DOC --------------------------------------------------------

type RsMark = NonNullable<RsNode['marks']>[number];

function markFromEditor(mark: { type: string; attrs?: Record<string, unknown> }): RsMark | null {
  if (!MARKS.has(mark.type)) {
    return null;
  }

  if (mark.type === 'highlight') {
    const color = mark.attrs?.['color'];
    return typeof color === 'string'
      ? { type: 'highlight', attrs: { color } }
      : { type: 'highlight' };
  }

  return { type: mark.type };
}

/**
 * Contenu d'un paragraphe. `notes` : vrai là où RS-DOC admet une note
 * (paragraphe de premier niveau ou de tableau). Ailleurs (citation,
 * liste, titre), le texte de la note est gardé, entre parenthèses.
 */
function inlinesFromEditor(content: readonly JSONContent[] | undefined, notes: boolean): RsNode[] {
  const result: RsNode[] = [];

  for (const inline of content ?? []) {
    if (inline.type === 'hardBreak') {
      result.push({ type: 'hardBreak' });
    } else if (inline.type === NOTE_NODE) {
      const paragraphs = JSON.parse(String(inline.attrs?.['source'] ?? '[]')) as RsNode[];

      if (notes) {
        result.push({
          type: 'note',
          attrs: { kind: inline.attrs?.['kind'] === 'endnote' ? 'endnote' : 'footnote' },
          content: paragraphs,
        });
      } else {
        result.push({
          type: 'text',
          text: ` (Note : ${noteText(paragraphs).replaceAll('\n', ' ')})`,
        });
      }
    } else if (inline.type === 'text' && typeof inline.text === 'string' && inline.text !== '') {
      const marks = (inline.marks ?? [])
        .map((mark) => markFromEditor(mark))
        .filter((mark) => mark !== null);
      result.push(
        marks.length === 0
          ? { type: 'text', text: inline.text }
          : { type: 'text', text: inline.text, marks },
      );
    }
  }

  return result;
}

function restoredAttrs(node: JSONContent): Record<string, unknown> {
  const raw: unknown = node.attrs?.['rsAttrs'];
  return typeof raw === 'string' && raw !== '' ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

function paragraphFromEditor(node: JSONContent, notes: boolean): RsNode {
  const attrs = restoredAttrs(node);
  const content = inlinesFromEditor(node.content, notes);
  return {
    type: 'paragraph',
    ...(Object.keys(attrs).length === 0 ? {} : { attrs }),
    ...(content.length === 0 ? {} : { content }),
  };
}

/**
 * Paragraphes contenus dans une citation, un élément de liste ou une case
 * de tableau : un titre devient un paragraphe et une liste imbriquée est
 * aplatie. Le texte et ses marques sont toujours gardés.
 */
function paragraphsIn(nodes: readonly JSONContent[] | undefined, notes: boolean): RsNode[] {
  const result: RsNode[] = [];

  for (const node of nodes ?? []) {
    if (node.type === 'paragraph' || node.type === 'heading') {
      result.push(paragraphFromEditor(node, notes));
    } else {
      result.push(...paragraphsIn(node.content, notes));
    }
  }

  return result.length === 0 ? [{ type: 'paragraph' }] : result;
}

function listItemsIn(nodes: readonly JSONContent[] | undefined): RsNode[] {
  return (nodes ?? []).map((item) => ({
    type: 'listItem',
    content: paragraphsIn(item.content, false),
  }));
}

function tableFromEditor(node: JSONContent): RsNode {
  const rows = node.content ?? [];
  const first = rows[0]?.content ?? [];
  const headerRow = first.length > 0 && first.every((cell) => cell.type === 'tableHeader');
  return {
    type: 'table',
    ...(headerRow ? { attrs: { headerRow: true } } : {}),
    content: rows.map((row) => ({
      type: 'tableRow',
      content: (row.content ?? []).map((cell) => {
        const colspan = Number(cell.attrs?.['colspan'] ?? 1);
        const rowspan = Number(cell.attrs?.['rowspan'] ?? 1);
        const attrs = {
          ...(colspan > 1 ? { colspan } : {}),
          ...(rowspan > 1 ? { rowspan } : {}),
        };
        return {
          type: 'tableCell',
          ...(Object.keys(attrs).length === 0 ? {} : { attrs }),
          content: paragraphsIn(cell.content, true),
        };
      }),
    })),
  };
}

function nodeFromEditor(node: JSONContent): BlockNode {
  switch (node.type) {
    case PRESERVED_NODE:
      return JSON.parse(String(node.attrs?.['source'])) as BlockNode;
    case IMAGE_NODE: {
      const caption: unknown = node.attrs?.['caption'];
      const width: unknown = node.attrs?.['width'];
      return {
        type: 'image',
        attrs: {
          asset: String(node.attrs?.['asset']),
          alt: String(node.attrs?.['alt'] ?? ''),
          ...(typeof caption === 'string' && caption !== '' ? { caption } : {}),
          ...(typeof width === 'number' ? { width } : {}),
        },
      };
    }
    case 'table':
      return tableFromEditor(node) as unknown as BlockNode;
    case 'heading': {
      const paragraph = paragraphFromEditor(node, false);

      // Un titre vide n'est pas admis par RS-DOC : il reste un paragraphe vide.
      if (paragraph.content === undefined) {
        return paragraph as unknown as BlockNode;
      }

      const level = Number(node.attrs?.['level'] ?? 1);
      return {
        type: 'heading',
        attrs: { ...restoredAttrs(node), level },
        content: paragraph.content,
      } as unknown as BlockNode;
    }
    case 'blockquote':
      return {
        type: 'blockquote',
        content: paragraphsIn(node.content, false),
      } as unknown as BlockNode;
    case 'bulletList':
      return { type: 'bulletList', content: listItemsIn(node.content) } as unknown as BlockNode;
    case 'orderedList': {
      const start = Number(node.attrs?.['start'] ?? 1);
      return {
        type: 'orderedList',
        ...(start === 1 ? {} : { attrs: { start } }),
        content: listItemsIn(node.content),
      } as unknown as BlockNode;
    }
    default:
      return paragraphFromEditor(node, true) as unknown as BlockNode;
  }
}

/**
 * Blocs RS-DOC du document de l'éditeur. Un bloc sans identifiant, ou dont
 * l'identifiant est déjà pris, en reçoit un nouveau.
 */
export function docToBlocks(doc: JSONContent, newId: () => string): SceneBlock[] {
  const seen = new Set<string>();

  return (doc.content ?? []).map((node) => {
    const current: unknown = node.attrs?.['blockId'];
    const id =
      typeof current === 'string' && current !== '' && !seen.has(current) ? current : newId();
    seen.add(id);
    return { id, node: nodeFromEditor(node) };
  });
}

// --- Modifications à enregistrer ----------------------------------------------

export type BlockChange =
  | {
      readonly op: 'insertBlock';
      readonly sceneId: string;
      readonly blockId: string;
      readonly index: number;
      readonly node: BlockNode;
    }
  | { readonly op: 'setBlock'; readonly blockId: string; readonly node: BlockNode }
  | { readonly op: 'removeBlock'; readonly blockId: string }
  | {
      readonly op: 'moveBlock';
      readonly blockId: string;
      readonly sceneId: string;
      readonly index: number;
    };

/**
 * Modifications qui font passer la scène de `before` à `after` : seuls les
 * blocs réellement changés sont écrits, et un bloc déplacé garde son
 * identifiant (REQ-FUN-027.02).
 */
export function diffBlocks(
  sceneId: string,
  before: readonly SceneBlock[],
  after: readonly SceneBlock[],
): BlockChange[] {
  const changes: BlockChange[] = [];
  const kept = new Set(after.map((block) => block.id));
  const previous = new Map(before.map((block) => [block.id, canonicalJson(block.node)]));
  const order: string[] = [];

  for (const block of before) {
    if (kept.has(block.id)) {
      order.push(block.id);
    } else {
      changes.push({ op: 'removeBlock', blockId: block.id });
    }
  }

  after.forEach((block, index) => {
    const known = previous.get(block.id);

    if (known === undefined) {
      changes.push({ op: 'insertBlock', sceneId, blockId: block.id, index, node: block.node });
      order.splice(index, 0, block.id);
      return;
    }

    if (order[index] !== block.id) {
      changes.push({ op: 'moveBlock', blockId: block.id, sceneId, index });
      order.splice(order.indexOf(block.id), 1);
      order.splice(index, 0, block.id);
    }

    if (known !== canonicalJson(block.node)) {
      changes.push({ op: 'setBlock', blockId: block.id, node: block.node });
    }
  });

  return changes;
}
