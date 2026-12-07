import { Extension, type JSONContent } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey } from '@tiptap/pm/state';

/**
 * Identifiants stables des blocs (REQ-FUN-027.02, P0).
 *
 * Chaque bloc de premier niveau reçoit un attribut `blockId` (UUID) qui
 * le suit pendant toute sa vie : modification du texte, déplacement,
 * annulation et rétablissement. Il correspond à l'identifiant du bloc
 * dans le format RS-DOC et dans la base (POC-03A).
 *
 * Règles :
 * - Un bloc sans identifiant (nouveau, collé, importé) en reçoit un.
 * - Si deux blocs portent le même identifiant (scission avec Entrée,
 *   copier-coller), un seul le conserve : celui qui garde le plus de
 *   texte, le premier en cas d'égalité. L'autre reçoit un nouvel
 *   identifiant. Ainsi, scinder « abc|def » laisse l'identifiant à
 *   « abc » et appuyer sur Entrée en début de bloc le laisse au texte.
 * - Les transactions d'attribution ne sont pas ajoutées à l'historique
 *   d'annulation.
 */

export const BLOCK_TYPES = [
  'paragraph',
  'heading',
  'blockquote',
  'bulletList',
  'orderedList',
  'codeBlock',
  'horizontalRule',
  'pageBreak',
] as const;

export const blockIdPluginKey = new PluginKey('blockId');

export type IdGenerator = () => string;

const defaultGenerator: IdGenerator = () => crypto.randomUUID();

interface BlockIdOptions {
  generateId: IdGenerator;
}

interface Occurrence {
  position: number;
  node: ProseMirrorNode;
}

/** Positions des blocs de premier niveau à (ré)identifier. */
export function findBlocksToIdentify(doc: ProseMirrorNode): number[] {
  const byId = new Map<string, Occurrence[]>();
  const missing: number[] = [];

  doc.forEach((node, offset) => {
    if (!(BLOCK_TYPES as readonly string[]).includes(node.type.name)) {
      return;
    }

    const id: unknown = node.attrs['blockId'];

    if (typeof id !== 'string' || id === '') {
      missing.push(offset);
      return;
    }

    const list = byId.get(id) ?? [];
    list.push({ position: offset, node });
    byId.set(id, list);
  });

  const duplicates: number[] = [];

  for (const occurrences of byId.values()) {
    if (occurrences.length < 2) {
      continue;
    }

    let keeper = occurrences[0];

    for (const occurrence of occurrences) {
      if (keeper && occurrence.node.textContent.length > keeper.node.textContent.length) {
        keeper = occurrence;
      }
    }

    for (const occurrence of occurrences) {
      if (occurrence !== keeper) {
        duplicates.push(occurrence.position);
      }
    }
  }

  return [...missing, ...duplicates].sort((left, right) => left - right);
}

/**
 * Attribue les identifiants manquants ou en double d'un document JSON
 * avant sa création (chargement synchrone, sans transaction).
 */
export function withBlockIds(
  doc: JSONContent,
  generateId: IdGenerator = defaultGenerator,
): JSONContent {
  const seen = new Set<string>();

  return {
    ...doc,
    content: (doc.content ?? []).map((node) => {
      if (!(BLOCK_TYPES as readonly string[]).includes(node.type ?? '')) {
        return node;
      }

      const current: unknown = node.attrs?.['blockId'];
      const id =
        typeof current === 'string' && current !== '' && !seen.has(current)
          ? current
          : generateId();

      seen.add(id);
      return { ...node, attrs: { ...node.attrs, blockId: id } };
    }),
  };
}

export const BlockId = Extension.create<BlockIdOptions>({
  name: 'blockId',

  addOptions() {
    return { generateId: defaultGenerator };
  },

  addGlobalAttributes() {
    return [
      {
        types: [...BLOCK_TYPES],
        attributes: {
          blockId: {
            default: null,
            keepOnSplit: true,
            parseHTML: (element: HTMLElement) => element.getAttribute('data-block-id'),
            renderHTML: (attributes: Record<string, unknown>) => {
              const id = attributes['blockId'];
              return typeof id === 'string' && id ? { 'data-block-id': id } : {};
            },
          },
        },
      },
    ];
  },

  onBeforeCreate() {
    const content: unknown = this.editor.options.content;

    if (
      typeof content === 'object' &&
      content !== null &&
      !Array.isArray(content) &&
      (content as JSONContent).type === 'doc'
    ) {
      this.editor.options.content = withBlockIds(content as JSONContent, this.options.generateId);
    }
  },

  /** Contenu HTML ou texte : identifiants attribués dès la création de la vue. */
  onCreate() {
    const positions = findBlocksToIdentify(this.editor.state.doc);

    if (positions.length === 0) {
      return;
    }

    const { tr } = this.editor.state;

    for (const position of positions) {
      tr.setNodeAttribute(position, 'blockId', this.options.generateId());
    }

    tr.setMeta('addToHistory', false);
    tr.setMeta(blockIdPluginKey, true);
    this.editor.view.dispatch(tr);
  },

  addProseMirrorPlugins() {
    const generateId = this.options.generateId;

    return [
      new Plugin({
        key: blockIdPluginKey,

        appendTransaction(transactions, _oldState, newState) {
          if (!transactions.some((transaction) => transaction.docChanged)) {
            return null;
          }

          const positions = findBlocksToIdentify(newState.doc);

          if (positions.length === 0) {
            return null;
          }

          const { tr } = newState;

          for (const position of positions) {
            tr.setNodeAttribute(position, 'blockId', generateId());
          }

          tr.setMeta(blockIdPluginKey, true);

          // Lié à la transaction d'origine : annulée et rétablie avec elle.
          return tr;
        },
      }),
    ];
  },
});
