import { Extension, Mark, Node, type AnyExtension, type Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, TextSelection } from '@tiptap/pm/state';
import StarterKit from '@tiptap/starter-kit';

import { IMAGE_NODE, PRESERVED_NODE } from './convert.ts';
import { mediaExtensions, type ImageSource } from './media.ts';

/**
 * Extensions de l'éditeur de scène (L06.02). L'éditeur ne produit que ce
 * que RS-DOC sait enregistrer : ni code, ni lien, ni ligne horizontale,
 * ni paragraphe vide ajouté d'office en fin de scène.
 */

/** Blocs de premier niveau identifiés (REQ-FUN-027.02). */
export const BLOCK_TYPES = [
  'paragraph',
  'heading',
  'blockquote',
  'bulletList',
  'orderedList',
  'table',
  IMAGE_NODE,
  PRESERVED_NODE,
] as const;

const WRAPPER_TYPES = new Set(['blockquote', 'bulletList', 'orderedList', 'table']);

export type IdGenerator = () => string;

const blockIdKey = new PluginKey('blockId');

function idOf(node: ProseMirrorNode): string | null {
  const id: unknown = node.attrs['blockId'];
  return typeof id === 'string' && id !== '' ? id : null;
}

function firstNestedId(node: ProseMirrorNode): string | null {
  let found: string | null = null;

  node.descendants((child) => {
    if (found === null) {
      found = idOf(child);
    }

    return found === null;
  });

  return found;
}

/**
 * Blocs à (ré)identifier, repris de POC-02 : un bloc sans identifiant en
 * reçoit un ; en cas de doublon (Entrée au milieu d'un paragraphe,
 * copier-coller), celui qui garde le plus de texte conserve l'identifiant.
 * Un paragraphe mis en citation ou en liste garde le sien (ARB-03).
 */
export function planBlockIds(
  doc: ProseMirrorNode,
): { readonly position: number; readonly inherited: string | null }[] {
  const byId = new Map<string, { position: number; node: ProseMirrorNode }[]>();
  const missing: number[] = [];
  const topLevel = new Set<string>();

  doc.forEach((node, offset) => {
    if (!(BLOCK_TYPES as readonly string[]).includes(node.type.name)) {
      return;
    }

    const id = idOf(node);

    if (id === null) {
      missing.push(offset);
      return;
    }

    topLevel.add(id);
    byId.set(id, [...(byId.get(id) ?? []), { position: offset, node }]);
  });

  const duplicates: number[] = [];

  for (const occurrences of byId.values()) {
    let keeper = occurrences[0];

    for (const occurrence of occurrences) {
      if (
        keeper !== undefined &&
        occurrence.node.textContent.length > keeper.node.textContent.length
      ) {
        keeper = occurrence;
      }
    }

    duplicates.push(
      ...occurrences
        .filter((occurrence) => occurrence !== keeper)
        .map((occurrence) => occurrence.position),
    );
  }

  const claimed = new Set<string>();

  return [...missing, ...duplicates]
    .sort((left, right) => left - right)
    .map((position) => {
      const node = doc.nodeAt(position);

      if (node !== null && WRAPPER_TYPES.has(node.type.name) && idOf(node) === null) {
        const nested = firstNestedId(node);

        if (nested !== null && !topLevel.has(nested) && !claimed.has(nested)) {
          claimed.add(nested);
          return { position, inherited: nested };
        }
      }

      return { position, inherited: null };
    });
}

const BlockId = Extension.create<{ generateId: IdGenerator }>({
  name: 'blockId',

  addOptions() {
    return { generateId: () => crypto.randomUUID() };
  },

  addGlobalAttributes() {
    return [
      {
        types: [...BLOCK_TYPES],
        attributes: {
          blockId: {
            default: null,
            keepOnSplit: true,
            parseHTML: () => null,
            renderHTML: (attributes: Record<string, unknown>) => {
              const id = attributes['blockId'];
              return typeof id === 'string' && id !== '' ? { 'data-block-id': id } : {};
            },
          },
        },
      },
    ];
  },

  addProseMirrorPlugins() {
    const { generateId } = this.options;

    return [
      new Plugin({
        key: blockIdKey,
        appendTransaction(transactions, _old, state) {
          if (!transactions.some((transaction) => transaction.docChanged)) {
            return null;
          }

          const plan = planBlockIds(state.doc);

          if (plan.length === 0) {
            return null;
          }

          const { tr } = state;

          for (const { position, inherited } of plan) {
            tr.setNodeAttribute(position, 'blockId', inherited ?? generateId());
          }

          return tr;
        },
      }),
    ];
  },
});

/** Attributs de paragraphe venus d'une importation, gardés à l'identique. */
const ALIGN_CLASSES: Readonly<Record<string, string>> = {
  center: 'rs-align-center',
  right: 'rs-align-right',
  justify: 'rs-align-justify',
};

const RsAttributes = Extension.create({
  name: 'rsAttributes',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],
        attributes: {
          rsAttrs: {
            default: null,
            keepOnSplit: true,
            parseHTML: () => null,
            // Classe plutôt que style en ligne : la politique de sécurité
            // n'autorise aucun attribut style.
            renderHTML: (attributes: Record<string, unknown>) => {
              const raw = attributes['rsAttrs'];

              if (typeof raw !== 'string') {
                return {};
              }

              const align = (JSON.parse(raw) as { textAlign?: string }).textAlign;
              const className = align === undefined ? undefined : ALIGN_CLASSES[align];
              return className === undefined ? {} : { class: className };
            },
          },
        },
      },
    ];
  },
});

/**
 * Bloc protégé : tableau, image, note, séparateur. Affiché, déplaçable,
 * jamais modifié ni perdu (le contenu d'origine est gardé dans `source`).
 */
const Preserved = Node.create({
  name: PRESERVED_NODE,
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      source: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
      label: { default: '', parseHTML: () => null, renderHTML: () => ({}) },
    };
  },

  // Aucune lecture depuis du HTML collé : un bloc protégé ne peut pas être
  // fabriqué de l'extérieur.
  parseHTML() {
    return [];
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'div',
      {
        ...HTMLAttributes,
        class: 'rs-preserved',
        'data-rs-preserved': '',
        contenteditable: 'false',
      },
      String(node.attrs['label']),
    ];
  },
});

/** Marques conservées depuis une importation, sans raccourci dédié. */
const simpleMark = (name: string, tag: string) =>
  Mark.create({
    name,
    parseHTML: () => [{ tag }],
    renderHTML: () => [tag, 0],
  });

const Highlight = Mark.create({
  name: 'highlight',
  addAttributes: () => ({
    color: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
  }),
  parseHTML: () => [{ tag: 'mark' }],
  renderHTML: () => ['mark', 0],
});

/** Déplace le bloc courant d'un rang, sans changer son identifiant. */
export function moveCurrentBlock(editor: Editor, direction: 'up' | 'down'): boolean {
  const { state, view } = editor;
  const { $from } = state.selection;
  const index = $from.index(0);
  const target = direction === 'up' ? index - 1 : index + 1;

  if (target < 0 || target >= state.doc.childCount) {
    return false;
  }

  const start = (position: number) => {
    let offset = 0;

    for (let child = 0; child < position; child += 1) {
      offset += state.doc.child(child).nodeSize;
    }

    return offset;
  };

  const node = state.doc.child(index);
  const other = state.doc.child(target);
  const first = Math.min(index, target);
  const from = start(first);
  const to = from + node.nodeSize + other.nodeSize;
  const inside = $from.pos - start(index);
  const tr = state.tr.replaceWith(from, to, direction === 'up' ? [node, other] : [other, node]);
  const moved = direction === 'up' ? from : from + other.nodeSize;
  tr.setSelection(
    TextSelection.near(tr.doc.resolve(Math.min(moved + inside, tr.doc.content.size))),
  );
  view.dispatch(tr.scrollIntoView());
  return true;
}

const Shortcuts = Extension.create({
  name: 'rsShortcuts',

  addKeyboardShortcuts() {
    return {
      'Mod-Shift-x': () => this.editor.commands.toggleStrike(),
      'Alt-Shift-ArrowUp': () => moveCurrentBlock(this.editor, 'up'),
      'Alt-Shift-ArrowDown': () => moveCurrentBlock(this.editor, 'down'),
    };
  },
});

export function createEditorExtensions(
  generateId?: IdGenerator,
  imageSource?: ImageSource,
): AnyExtension[] {
  return [
    StarterKit.configure({
      code: false,
      codeBlock: false,
      horizontalRule: false,
      link: false,
      trailingNode: false,
      heading: { levels: [1, 2, 3, 4, 5, 6] },
    }),
    simpleMark('superscript', 'sup'),
    simpleMark('subscript', 'sub'),
    Highlight,
    Preserved,
    ...mediaExtensions(imageSource),
    RsAttributes,
    generateId === undefined ? BlockId : BlockId.configure({ generateId }),
    Shortcuts,
  ];
}

/**
 * Titres et paragraphe au clavier : Ctrl+Alt+1 à 3, Ctrl+Alt+0 (L06.02).
 * On lit la touche physique (event.code) pour fonctionner en AZERTY, et
 * on ignore AltGr : AltGr+à doit toujours taper « @ », jamais changer le
 * paragraphe en titre.
 */
export function handleHeadingShortcut(editor: Editor, event: KeyboardEvent): boolean {
  if (!event.ctrlKey || !event.altKey || event.shiftKey || event.metaKey) {
    return false;
  }

  if (event.getModifierState('AltGraph')) {
    return false;
  }

  const match = /^(?:Digit|Numpad)([0-3])$/u.exec(event.code);

  if (match === null) {
    return false;
  }

  const level = Number(match[1]);
  event.preventDefault();

  if (level === 0) {
    editor.chain().focus().setParagraph().run();
  } else {
    editor
      .chain()
      .focus()
      .setHeading({ level: level as 1 | 2 | 3 })
      .run();
  }

  return true;
}
