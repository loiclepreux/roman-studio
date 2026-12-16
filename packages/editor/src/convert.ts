import type { JSONContent } from '@tiptap/core';

import {
  blockNodeSchema,
  canonicalJson,
  usesVersion2,
  type BlockNode,
  type BlockNodeV1,
  type InlineNode,
} from '@roman-studio/shared';

/**
 * Conversion entre les blocs RS-DOC d'une scène et le document de
 * l'éditeur (L06.02 ; REQ-FUN-027.01, 027.02, 029.01).
 *
 * Règles :
 * - chaque bloc de premier niveau porte son identifiant (`blockId`) ;
 * - ce que l'éditeur ne sait pas encore modifier (tableau, image, note,
 *   séparateurs) est conservé tel quel dans un bloc protégé, jamais perdu ;
 * - les attributs de paragraphe venus d'une importation (alignement,
 *   retrait, « garder avec le suivant ») sont gardés à l'identique ;
 * - le texte brut n'est jamais stocké : il se calcule à partir des blocs.
 */

export const PRESERVED_NODE = 'rsPreserved';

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

type Inline = Extract<InlineNode, { type: 'text' } | { type: 'hardBreak' }>;
type Mark = NonNullable<Extract<InlineNode, { type: 'text' }>['marks']>[number];

/** Libellé affiché pour un bloc protégé (lecture seule jusqu'à L06.05). */
export function preservedLabel(node: BlockNode): string {
  switch (node.type) {
    case 'sceneBreak':
      return 'Changement de scène';
    case 'pageBreak':
      return 'Saut de page';
    case 'table':
      return 'Tableau (modifiable dans une prochaine version)';
    case 'image':
      return 'Image (modifiable dans une prochaine version)';
    default:
      return 'Contenu avec note (modifiable dans une prochaine version)';
  }
}

/** Vrai si l'éditeur modifie ce bloc ; sinon il est protégé. */
function editable(node: BlockNode): boolean {
  return !usesVersion2(node) && node.type !== 'sceneBreak' && node.type !== 'pageBreak';
}

function attrsOf(node: { attrs?: object | undefined }): string | null {
  const { attrs } = node;

  if (attrs === undefined) {
    return null;
  }

  const kept = Object.fromEntries(Object.entries(attrs).filter(([key]) => key !== 'level'));
  return Object.keys(kept).length === 0 ? null : canonicalJson(kept);
}

function inlineToEditor(inline: Inline): JSONContent {
  if (inline.type === 'hardBreak') {
    return { type: 'hardBreak' };
  }

  return inline.marks === undefined
    ? { type: 'text', text: inline.text }
    : {
        type: 'text',
        text: inline.text,
        marks: inline.marks.map((mark) =>
          'attrs' in mark && mark.attrs !== undefined
            ? { type: mark.type, attrs: { ...mark.attrs } }
            : { type: mark.type },
        ),
      };
}

function textBlockToEditor(
  type: 'paragraph' | 'heading',
  node: { attrs?: object | undefined; content?: readonly Inline[] | undefined },
  extra: Record<string, unknown>,
): JSONContent {
  const content = (node.content ?? []).map(inlineToEditor);
  return {
    type,
    attrs: { ...extra, rsAttrs: attrsOf(node) },
    ...(content.length === 0 ? {} : { content }),
  };
}

function nodeToEditor(id: string, node: BlockNode): JSONContent {
  if (!editable(node)) {
    return {
      type: PRESERVED_NODE,
      attrs: { blockId: id, source: canonicalJson(node), label: preservedLabel(node) },
    };
  }

  // Les blocs modifiables sont de la version 1 : schéma d'origine.
  const v1 = blockNodeSchema.parse(node);

  switch (v1.type) {
    case 'paragraph':
      return textBlockToEditor('paragraph', v1, { blockId: id });
    case 'heading':
      return textBlockToEditor('heading', v1, { blockId: id, level: v1.attrs.level });
    case 'blockquote':
      return {
        type: 'blockquote',
        attrs: { blockId: id },
        content: v1.content.map((paragraph) => textBlockToEditor('paragraph', paragraph, {})),
      };
    case 'bulletList':
    case 'orderedList':
      return {
        type: v1.type,
        attrs: {
          blockId: id,
          ...(v1.type === 'orderedList' && v1.attrs !== undefined ? { start: v1.attrs.start } : {}),
        },
        content: v1.content.map((item) => ({
          type: 'listItem',
          content: item.content.map((paragraph) => textBlockToEditor('paragraph', paragraph, {})),
        })),
      };
    default:
      // Séparateurs : traités comme blocs protégés plus haut.
      throw new Error(`Bloc inattendu : ${v1.type}`);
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

function markFromEditor(mark: { type: string; attrs?: Record<string, unknown> }): Mark | null {
  if (!MARKS.has(mark.type)) {
    return null;
  }

  if (mark.type === 'highlight') {
    const color = mark.attrs?.['color'];
    return typeof color === 'string'
      ? { type: 'highlight', attrs: { color } }
      : { type: 'highlight' };
  }

  return { type: mark.type } as Mark;
}

function inlinesFromEditor(content: readonly JSONContent[] | undefined): Inline[] {
  const result: Inline[] = [];

  for (const inline of content ?? []) {
    if (inline.type === 'hardBreak') {
      result.push({ type: 'hardBreak' });
    } else if (inline.type === 'text' && typeof inline.text === 'string' && inline.text !== '') {
      const marks = (inline.marks ?? [])
        .map((mark) => markFromEditor(mark))
        .filter((mark): mark is Mark => mark !== null);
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

type Paragraph = Extract<BlockNodeV1, { type: 'paragraph' }>;

function paragraphFromEditor(node: JSONContent): Paragraph {
  const attrs = restoredAttrs(node);
  const content = inlinesFromEditor(node.content);
  return {
    type: 'paragraph',
    ...(Object.keys(attrs).length === 0 ? {} : { attrs }),
    ...(content.length === 0 ? {} : { content }),
  } as Paragraph;
}

/**
 * Paragraphes contenus dans une citation ou un élément de liste : un titre
 * devient un paragraphe et une liste imbriquée est aplatie. Le texte et
 * ses marques sont toujours gardés.
 */
function paragraphsIn(nodes: readonly JSONContent[] | undefined): Paragraph[] {
  const result: Paragraph[] = [];

  for (const node of nodes ?? []) {
    if (node.type === 'paragraph' || node.type === 'heading') {
      result.push(paragraphFromEditor(node));
    } else {
      result.push(...paragraphsIn(node.content));
    }
  }

  return result.length === 0 ? [{ type: 'paragraph' }] : result;
}

function listItemsIn(nodes: readonly JSONContent[] | undefined) {
  return (nodes ?? []).map((item) => ({
    type: 'listItem' as const,
    content: paragraphsIn(item.content),
  }));
}

function nodeFromEditor(node: JSONContent): BlockNode {
  switch (node.type) {
    case PRESERVED_NODE:
      return JSON.parse(String(node.attrs?.['source'])) as BlockNode;
    case 'heading': {
      const paragraph = paragraphFromEditor(node);

      // Un titre vide n'est pas admis par RS-DOC : il reste un paragraphe vide.
      if (paragraph.content === undefined) {
        return paragraph;
      }

      const level = Number(node.attrs?.['level'] ?? 1);
      return {
        type: 'heading',
        attrs: { ...restoredAttrs(node), level },
        content: paragraph.content,
      } as BlockNode;
    }
    case 'blockquote':
      return { type: 'blockquote', content: paragraphsIn(node.content) };
    case 'bulletList':
      return { type: 'bulletList', content: listItemsIn(node.content) };
    case 'orderedList': {
      const start = Number(node.attrs?.['start'] ?? 1);
      return {
        type: 'orderedList',
        ...(start === 1 ? {} : { attrs: { start } }),
        content: listItemsIn(node.content),
      };
    }
    default:
      return paragraphFromEditor(node);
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
