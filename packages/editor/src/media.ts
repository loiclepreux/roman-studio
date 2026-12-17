import { Extension, Node, type Editor } from '@tiptap/core';
import type { Node as ProseMirrorNode } from '@tiptap/pm/model';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import {
  addColumnAfter,
  addRowAfter,
  deleteColumn,
  deleteRow,
  deleteTable,
  goToNextCell,
  isInTable,
  tableEditing,
} from '@tiptap/pm/tables';

import { IMAGE_NODE, NOTE_NODE, noteParagraphs, noteText, type NoteKind } from './convert.ts';

/**
 * Tableaux, images et notes dans l'éditeur (L06.05 ; REQ-FUN-029.02).
 * Aucune dépendance nouvelle : les tableaux s'appuient sur
 * prosemirror-tables, fourni par @tiptap/pm.
 */

declare module '@tiptap/core' {
  interface NodeConfig {
    /** Rôle du nœud pour prosemirror-tables. */
    tableRole?: 'table' | 'row' | 'cell' | 'header_cell';
  }
}

/** Transmet le rôle « tableRole » au schéma ProseMirror. */
const TableRoles = Extension.create({
  name: 'rsTableRoles',
  extendNodeSchema(extension) {
    const role = (extension.config as { tableRole?: string }).tableRole;
    return role === undefined ? {} : { tableRole: role };
  },
});

/** Limites RS-DOC : 1 000 lignes, 100 colonnes. */
export const MAX_TABLE_ROWS = 1000;
export const MAX_TABLE_COLUMNS = 100;

const cellAttributes = () => ({
  colspan: { default: 1 },
  rowspan: { default: 1 },
  colwidth: { default: null, rendered: false },
});

const cellSpan = (attributes: Record<string, unknown>) => ({
  ...(Number(attributes['colspan']) > 1 ? { colspan: String(attributes['colspan']) } : {}),
  ...(Number(attributes['rowspan']) > 1 ? { rowspan: String(attributes['rowspan']) } : {}),
});

const Table = Node.create({
  name: 'table',
  group: 'block',
  content: 'tableRow+',
  tableRole: 'table',
  isolating: true,
  parseHTML: () => [{ tag: 'table' }],
  renderHTML: () => ['table', { class: 'rs-table' }, ['tbody', 0]],
});

const TableRow = Node.create({
  name: 'tableRow',
  content: '(tableCell | tableHeader)+',
  tableRole: 'row',
  parseHTML: () => [{ tag: 'tr' }],
  renderHTML: () => ['tr', 0],
});

const TableCell = Node.create({
  name: 'tableCell',
  content: 'paragraph+',
  tableRole: 'cell',
  isolating: true,
  addAttributes: cellAttributes,
  parseHTML: () => [{ tag: 'td' }],
  renderHTML: ({ node }) => ['td', cellSpan(node.attrs), 0],
});

const TableHeader = Node.create({
  name: 'tableHeader',
  content: 'paragraph+',
  tableRole: 'header_cell',
  isolating: true,
  addAttributes: cellAttributes,
  parseHTML: () => [{ tag: 'th' }],
  renderHTML: ({ node }) => ['th', { scope: 'col', ...cellSpan(node.attrs) }, 0],
});

/** Clavier dans un tableau : Tab, Maj+Tab ; Tab en dernière case ajoute une ligne. */
const TableKeys = Extension.create({
  name: 'rsTableKeys',
  addProseMirrorPlugins: () => [tableEditing()],
  addKeyboardShortcuts() {
    return {
      Tab: () => {
        const { state, view } = this.editor;

        if (!isInTable(state)) {
          return false;
        }

        if (goToNextCell(1)(state, view.dispatch)) {
          return true;
        }

        return addRowAfter(state, view.dispatch) && goToNextCell(1)(view.state, view.dispatch);
      },
      'Shift-Tab': () =>
        isInTable(this.editor.state) &&
        goToNextCell(-1)(this.editor.state, this.editor.view.dispatch),
    };
  },
});

/** Source d'affichage des images, fournie par l'application. */
export type ImageSource = (asset: string) => Promise<string>;

const Image = Node.create<{ source: ImageSource | undefined }>({
  name: IMAGE_NODE,
  group: 'block',
  atom: true,
  selectable: true,
  draggable: false,

  addOptions: () => ({ source: undefined }),

  addAttributes: () => ({
    asset: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
    alt: { default: '', parseHTML: () => null, renderHTML: () => ({}) },
    caption: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
    width: { default: null, parseHTML: () => null, renderHTML: () => ({}) },
  }),

  // Aucune image fabriquée depuis du HTML collé : seule l'insertion
  // contrôlée (image rattachée au roman) est admise.
  parseHTML: () => [],

  renderHTML: ({ node }) => [
    'figure',
    { class: 'rs-image', 'data-rs-image': '' },
    ['img', { alt: String(node.attrs['alt']) }],
    ...(typeof node.attrs['caption'] === 'string' && node.attrs['caption'] !== ''
      ? [['figcaption', {}, String(node.attrs['caption'])]]
      : []),
  ],

  addNodeView() {
    const { source } = this.options;

    return ({ node }) => {
      const figure = document.createElement('figure');
      figure.className = 'rs-image';
      figure.contentEditable = 'false';
      figure.dataset['rsImage'] = '';
      const image = document.createElement('img');
      const caption = document.createElement('figcaption');
      let shown = '';

      const render = (current: ProseMirrorNode) => {
        const asset = String(current.attrs['asset']);
        image.alt = String(current.attrs['alt']);
        const text = current.attrs['caption'];
        caption.textContent = typeof text === 'string' ? text : '';
        caption.hidden = caption.textContent === '';

        if (asset !== shown && source !== undefined) {
          shown = asset;
          void source(asset).then(
            (url) => {
              if (shown === asset) {
                image.src = url;
              }
            },
            () => {
              figure.dataset['rsImageMissing'] = '';
            },
          );
        }
      };

      figure.append(image, caption);
      render(node);

      return {
        dom: figure,
        update: (updated) => {
          if (updated.type.name !== IMAGE_NODE) {
            return false;
          }

          render(updated);
          return true;
        },
        ignoreMutation: () => true,
      };
    };
  },
});

const KIND_LABELS: Readonly<Record<NoteKind, string>> = {
  footnote: 'Note de bas de page',
  endnote: 'Note de fin',
};

/**
 * Note : appel numéroté dans le texte (compteur CSS, par type), texte de
 * la note gardé dans l'attribut `source` avec sa mise en forme d'origine.
 */
const Note = Node.create({
  name: NOTE_NODE,
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes: () => ({
    kind: { default: 'footnote', parseHTML: () => null, renderHTML: () => ({}) },
    source: { default: '[]', parseHTML: () => null, renderHTML: () => ({}) },
    preview: { default: '', parseHTML: () => null, renderHTML: () => ({}) },
  }),

  parseHTML: () => [],

  renderHTML: ({ node }) => {
    const kind = node.attrs['kind'] === 'endnote' ? 'endnote' : 'footnote';
    return [
      'sup',
      { class: `rs-note rs-note--${kind}`, 'data-rs-note': kind, contenteditable: 'false' },
      [
        'span',
        { class: 'rs-visually-hidden' },
        `${KIND_LABELS[kind]} : ${String(node.attrs['preview'])}`,
      ],
    ];
  },
});

export function mediaExtensions(source: ImageSource | undefined) {
  return [
    TableRoles,
    Table,
    TableRow,
    TableCell,
    TableHeader,
    TableKeys,
    Image.configure({ source }),
    Note,
  ];
}

// --- Commandes ----------------------------------------------------------------

/** Insère un tableau vide après le bloc courant ; le curseur va dans la première case. */
export function insertTable(
  editor: Editor,
  rows: number,
  columns: number,
  headerRow: boolean,
): boolean {
  const height = Math.min(Math.max(Math.trunc(rows), 1), MAX_TABLE_ROWS);
  const width = Math.min(Math.max(Math.trunc(columns), 1), MAX_TABLE_COLUMNS);
  const cell = (header: boolean) => ({
    type: header ? 'tableHeader' : 'tableCell',
    content: [{ type: 'paragraph' }],
  });
  const table = {
    type: 'table',
    content: Array.from({ length: height }, (_row, position) => ({
      type: 'tableRow',
      content: Array.from({ length: width }, () => cell(headerRow && position === 0)),
    })),
  };

  return insertBlockAfter(editor, table, true);
}

/** Insère une image (déjà rattachée au roman) après le bloc courant. */
export function insertImage(
  editor: Editor,
  image: { readonly asset: string; readonly alt: string; readonly caption: string },
): boolean {
  return insertBlockAfter(
    editor,
    {
      type: IMAGE_NODE,
      attrs: {
        asset: image.asset,
        alt: image.alt,
        caption: image.caption === '' ? null : image.caption,
      },
    },
    false,
  );
}

function insertBlockAfter(editor: Editor, node: Record<string, unknown>, enter: boolean): boolean {
  const { state } = editor;
  const index = state.selection.$from.index(0);
  let position = 0;

  for (let child = 0; child <= index && child < state.doc.childCount; child += 1) {
    position += state.doc.child(child).nodeSize;
  }

  const inserted = editor.chain().insertContentAt(position, node).run();

  if (inserted && enter) {
    editor.view.dispatch(
      editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(position + 1))),
    );
  }

  editor.commands.focus();
  return inserted;
}

/** Commandes du tableau courant ; faux hors tableau ou si impossible. */
export const tableCommands = {
  addRow: (editor: Editor) => addRowAfter(editor.state, editor.view.dispatch),
  addColumn: (editor: Editor) => addColumnAfter(editor.state, editor.view.dispatch),
  deleteRow: (editor: Editor) => deleteRow(editor.state, editor.view.dispatch),
  deleteColumn: (editor: Editor) => deleteColumn(editor.state, editor.view.dispatch),
  deleteTable: (editor: Editor) => deleteTable(editor.state, editor.view.dispatch),
};

/** Une note là où RS-DOC l'admet : paragraphe de premier niveau ou de tableau. */
export function canInsertNote(editor: Editor): boolean {
  const { $from } = editor.state.selection;

  if ($from.parent.type.name !== 'paragraph') {
    return false;
  }

  return $from.depth === 1 || $from.node($from.depth - 1).type.name.startsWith('table');
}

export function insertNote(editor: Editor, kind: NoteKind, text: string): boolean {
  if (!canInsertNote(editor)) {
    return false;
  }

  const paragraphs = noteParagraphs(text);
  return editor
    .chain()
    .focus()
    .insertContent({
      type: NOTE_NODE,
      attrs: { kind, source: JSON.stringify(paragraphs), preview: noteText(paragraphs) },
    })
    .run();
}

/** Note ou image sélectionnée (clic, ou flèches puis Entrée). */
export function selectedMedia(editor: Editor): {
  readonly kind: 'note' | 'image';
  readonly position: number;
  readonly node: ProseMirrorNode;
} | null {
  const { selection } = editor.state;

  if (!(selection instanceof NodeSelection)) {
    return null;
  }

  const name = selection.node.type.name;
  return name === NOTE_NODE || name === IMAGE_NODE
    ? {
        kind: name === NOTE_NODE ? 'note' : 'image',
        position: selection.from,
        node: selection.node,
      }
    : null;
}

/** Remplace les attributs d'une note ou d'une image, sans changer de bloc. */
export function updateMedia(
  editor: Editor,
  position: number,
  attrs: Record<string, unknown>,
): boolean {
  const node = editor.state.doc.nodeAt(position);

  if (node === null) {
    return false;
  }

  editor.view.dispatch(
    editor.state.tr.setNodeMarkup(position, undefined, { ...node.attrs, ...attrs }),
  );
  editor.commands.focus();
  return true;
}

/** Nouveaux attributs d'une note modifiée en texte simple. */
export function noteAttrs(kind: NoteKind, text: string) {
  const paragraphs = noteParagraphs(text);
  return { kind, source: JSON.stringify(paragraphs), preview: noteText(paragraphs) };
}

export { isInTable };
