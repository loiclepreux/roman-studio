// @vitest-environment jsdom
import { createRef } from 'react';

import { Editor } from '@tiptap/core';
import { NodeSelection, TextSelection } from '@tiptap/pm/state';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createRsBlock, type BlockNode } from '@roman-studio/shared';

import {
  blocksToDoc,
  canInsertNote,
  createEditorExtensions,
  diffBlocks,
  docToBlocks,
  insertImage,
  insertNote,
  insertTable,
  isInTable,
  noteAttrs,
  selectedMedia,
  tableCommands,
  updateMedia,
  handleHeadingShortcut,
  moveCurrentBlock,
  SceneEditor,
  type SceneEditorHandle,
} from '../src/index.ts';

/** Comportement de l'éditeur (L06.02 ; CA-027.02, CA-029.01, 029.03, 029.04). */

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';

let counter = 0;
const newId = () => `00000000-0000-4000-8000-${String((counter += 1)).padStart(12, '0')}`;

const paragraph = (text: string): BlockNode => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
});

const editors: Editor[] = [];

function editorWith(texts: readonly [string, string][]): Editor {
  const editor = new Editor({
    extensions: createEditorExtensions(newId),
    content: blocksToDoc(texts.map(([id, text]) => createRsBlock(id, paragraph(text)))),
  });
  editors.push(editor);
  return editor;
}

const blocksOf = (editor: Editor) => docToBlocks(editor.getJSON(), newId);

/** Place le curseur dans le bloc de rang `index`, après `offset` caractères. */
function caretIn(editor: Editor, index: number, offset = 0) {
  let position = 0;

  for (let child = 0; child < index; child += 1) {
    position += editor.state.doc.child(child).nodeSize;
  }

  editor.view.dispatch(
    editor.state.tr.setSelection(TextSelection.create(editor.state.doc, position + 1 + offset)),
  );
}

const key = (code: string, init: KeyboardEventInit & { altGraph?: boolean } = {}) => {
  const event = new KeyboardEvent('keydown', {
    code,
    ctrlKey: true,
    altKey: true,
    cancelable: true,
    ...init,
  });
  Object.defineProperty(event, 'getModifierState', {
    value: (name: string) => name === 'AltGraph' && init.altGraph === true,
  });
  return event;
};

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }

  cleanup();
});

describe('Identifiants de blocs (CA-027.02)', () => {
  it('déplacer un paragraphe : son identifiant le suit, rien d’autre ne change', () => {
    const editor = editorWith([
      [A, 'un'],
      [B, 'deux'],
      [C, 'trois'],
    ]);
    caretIn(editor, 2, 2);

    expect(moveCurrentBlock(editor, 'up')).toBe(true);
    expect(moveCurrentBlock(editor, 'up')).toBe(true);
    expect(moveCurrentBlock(editor, 'up')).toBe(false);
    expect(blocksOf(editor).map((block) => block.id)).toEqual([C, A, B]);
    expect(editor.state.selection.$from.parent.textContent).toBe('trois');

    expect(moveCurrentBlock(editor, 'down')).toBe(true);
    expect(blocksOf(editor).map((block) => [block.id, block.node])).toEqual([
      [A, paragraph('un')],
      [C, paragraph('trois')],
      [B, paragraph('deux')],
    ]);
  });

  it('Entrée au milieu d’un paragraphe : la partie la plus longue garde l’identifiant', () => {
    const editor = editorWith([[A, 'Il était une fois']]);
    caretIn(editor, 0, 2);
    editor.commands.splitBlock();

    const blocks = blocksOf(editor);
    expect(blocks).toHaveLength(2);
    expect(blocks[1]?.id).toBe(A);
    expect(blocks[0]?.id).not.toBe(A);
    expect(editor.getJSON().content?.map((node) => node.attrs?.['blockId'])).toEqual([
      blocks[0]?.id,
      A,
    ]);
  });
});

describe('Raccourcis et styles sémantiques (CA-029.04)', () => {
  it('Ctrl+Alt+2 : un vrai titre de niveau 2, pas un texte agrandi ; Ctrl+Alt+0 revient au paragraphe', () => {
    const editor = editorWith([[A, 'Chapitre fictif']]);
    caretIn(editor, 0, 1);

    const event = key('Digit2');
    expect(handleHeadingShortcut(editor, event)).toBe(true);
    expect(event.defaultPrevented).toBe(true);
    expect(blocksOf(editor)).toEqual([
      {
        id: A,
        node: {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Chapitre fictif' }],
        },
      },
    ]);
    expect(editor.getHTML()).toContain('<h2');

    expect(handleHeadingShortcut(editor, key('Numpad0'))).toBe(true);
    expect(blocksOf(editor)).toEqual([{ id: A, node: paragraph('Chapitre fictif') }]);
  });

  it('AltGr (AZERTY : AltGr+à donne « @ ») ne change jamais le paragraphe', () => {
    const editor = editorWith([[A, 'adresse']]);
    caretIn(editor, 0, 1);

    expect(handleHeadingShortcut(editor, key('Digit0', { altGraph: true }))).toBe(false);
    expect(handleHeadingShortcut(editor, key('Digit2', { altGraph: true }))).toBe(false);
    expect(handleHeadingShortcut(editor, key('Digit2', { shiftKey: true }))).toBe(false);
    expect(handleHeadingShortcut(editor, key('Digit5'))).toBe(false);
    expect(handleHeadingShortcut(editor, key('Digit2', { ctrlKey: false }))).toBe(false);
    expect(blocksOf(editor)).toEqual([{ id: A, node: paragraph('adresse') }]);
  });
});

describe('Texte riche et annulation (CA-029.01, CA-029.03)', () => {
  it('gras puis italique : marques enregistrées dans le bloc', () => {
    const editor = editorWith([[A, 'mot fictif']]);
    editor.commands.setTextSelection({ from: 1, to: 4 });
    editor.commands.toggleBold();
    editor.commands.toggleItalic();

    expect(blocksOf(editor)).toEqual([
      {
        id: A,
        node: {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'mot', marks: [{ type: 'bold' }, { type: 'italic' }] },
            { type: 'text', text: ' fictif' },
          ],
        },
      },
    ]);
  });

  it('modifier, annuler, rétablir : texte initial puis modifié', () => {
    const editor = editorWith([[A, 'avant']]);
    caretIn(editor, 0, 5);
    editor.commands.insertContent(' après');
    expect(blocksOf(editor)).toEqual([{ id: A, node: paragraph('avant après') }]);

    editor.commands.undo();
    expect(blocksOf(editor)).toEqual([{ id: A, node: paragraph('avant') }]);

    editor.commands.redo();
    expect(blocksOf(editor)).toEqual([{ id: A, node: paragraph('avant après') }]);
  });

  it('ni code, ni lien, ni ligne : le contenu collé reste dans RS-DOC', () => {
    const editor = editorWith([[A, 'à remplacer']]);
    editor.commands.setContent(
      '<p>Lien <a href="javascript:alert(1)">piégé</a> <code>code</code></p><hr><pre>bloc</pre><img src="x.png">',
    );

    const blocks = blocksOf(editor);
    expect(blocks.map((block) => block.node.type)).toEqual(['paragraph', 'paragraph']);
    expect(blocks.map((block) => block.node)).toEqual([
      paragraph('Lien piégé code'),
      paragraph('bloc'),
    ]);
    expect(JSON.stringify(blocks)).not.toMatch(/javascript|"link"|"code"|x\.png/u);
  });
});

describe('Composant SceneEditor', () => {
  it('zone de texte nommée, barre de mise en forme au clavier, modification signalée', async () => {
    const onChange = vi.fn();
    const handle = createRef<SceneEditorHandle>();
    render(
      <SceneEditor
        blocks={[createRsBlock(A, paragraph('Une scène fictive'))]}
        label="Texte de la scène « Arrivée »"
        onChange={onChange}
        handle={handle}
        generateId={newId}
      />,
    );

    const text = screen.getByRole('textbox', { name: 'Texte de la scène « Arrivée »' });
    expect(text.getAttribute('aria-multiline')).toBe('true');
    expect(text.getAttribute('contenteditable')).toBe('true');

    const toolbar = screen.getByRole('group', { name: 'Mise en forme' });
    expect(toolbar.querySelectorAll('button')).toHaveLength(13);
    expect(screen.getByRole('button', { name: 'Gras' }).getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByRole('button', { name: 'Titre 2' }).getAttribute('aria-keyshortcuts')).toBe(
      'Control+Alt+2',
    );
    expect((screen.getByRole('button', { name: 'Annuler' }) as HTMLButtonElement).disabled).toBe(
      true,
    );

    expect(handle.current?.blocks()).toEqual([{ id: A, node: paragraph('Une scène fictive') }]);
    expect(onChange).not.toHaveBeenCalled();

    act(() => {
      screen.getByRole('button', { name: 'Titre 1' }).click();
    });
    expect(onChange).toHaveBeenCalled();
    expect(handle.current?.blocks()[0]?.node.type).toBe('heading');
    expect(screen.getByRole('button', { name: 'Titre 1' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
});

describe('Lecture seule et bloc courant (L06.04)', () => {
  it('chapitre verrouillé : texte non modifiable, annoncé, barre grisée ; bloc courant connu', () => {
    const handle = createRef<SceneEditorHandle>();
    const { rerender } = render(
      <SceneEditor
        blocks={[
          { id: A, node: paragraph('un') },
          { id: B, node: paragraph('deux') },
        ]}
        label="Texte"
        onChange={() => undefined}
        handle={handle}
        generateId={newId}
        editable={false}
      />,
    );

    const text = screen.getByRole('textbox', { name: 'Texte' });
    expect(text.getAttribute('contenteditable')).toBe('false');
    expect(text.getAttribute('aria-readonly')).toBe('true');
    expect((screen.getByRole('button', { name: 'Gras' }) as HTMLButtonElement).disabled).toBe(true);
    expect(handle.current?.currentBlockId()).toBe(A);

    rerender(
      <SceneEditor
        blocks={[]}
        label="Texte"
        onChange={() => undefined}
        handle={handle}
        generateId={newId}
        editable
      />,
    );
    expect(text.getAttribute('contenteditable')).toBe('true');
    expect(text.getAttribute('aria-readonly')).toBe('false');
    expect((screen.getByRole('button', { name: 'Gras' }) as HTMLButtonElement).disabled).toBe(
      false,
    );
  });
});

describe('Tableaux, images et notes (L06.05 ; CA-029.02)', () => {
  const ASSET = 'a'.repeat(64);
  const MEDIA: BlockNode[] = [
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Elle attend' },
        {
          type: 'note',
          attrs: { kind: 'footnote' },
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'text', text: 'Note fictive', marks: [{ type: 'italic' }] }],
            },
          ],
        },
        { type: 'text', text: ' le navire.' },
      ],
    } as unknown as BlockNode,
    {
      type: 'table',
      attrs: { headerRow: true },
      content: [
        {
          type: 'tableRow',
          content: [
            {
              type: 'tableCell',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Lieu' }] }],
            },
            {
              type: 'tableCell',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Date' }] }],
            },
          ],
        },
        {
          type: 'tableRow',
          content: [
            {
              type: 'tableCell',
              attrs: { colspan: 2 },
              content: [
                {
                  type: 'paragraph',
                  content: [
                    { type: 'text', text: 'Phare', marks: [{ type: 'bold' }] },
                    {
                      type: 'note',
                      attrs: { kind: 'endnote' },
                      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Fin.' }] }],
                    },
                  ],
                },
                { type: 'paragraph' },
              ],
            },
          ],
        },
      ],
    } as unknown as BlockNode,
    {
      type: 'image',
      attrs: { asset: ASSET, alt: 'Un phare sous la pluie', caption: 'Le phare fictif', width: 60 },
    } as unknown as BlockNode,
    { type: 'sceneBreak' },
  ];

  const mediaEditor = (source?: (asset: string) => Promise<string>) => {
    const blocks = MEDIA.map((node, position) =>
      createRsBlock(`7777777${String(position)}-7777-4777-8777-777777777777`, node),
    );
    const editor = new Editor({
      extensions: createEditorExtensions(newId, source),
      content: blocksToDoc(blocks),
    });
    editors.push(editor);
    return { editor, blocks };
  };

  it('passage par le vrai éditeur : tableau, image et notes restitués à l’identique', () => {
    const { editor, blocks } = mediaEditor();

    expect(blocksOf(editor)).toEqual(blocks.map((block) => ({ id: block.id, node: block.node })));
    expect(diffBlocks('s', blocks, blocksOf(editor))).toEqual([]);
    expect(editor.view.dom.querySelectorAll('th')).toHaveLength(2);
    expect(editor.view.dom.querySelector('td')?.getAttribute('colspan')).toBe('2');
    expect(
      [...editor.view.dom.querySelectorAll('.rs-note')].map((note) => note.textContent),
    ).toEqual(['Note de bas de page : Note fictive', 'Note de fin : Fin.']);
  });

  it('image : texte alternatif et légende affichés, source demandée à l’application', async () => {
    const asked: string[] = [];
    const { editor } = mediaEditor((asset) => {
      asked.push(asset);
      return Promise.resolve('data:image/png;base64,AAAA');
    });
    await Promise.resolve();

    const image = editor.view.dom.querySelector('figure.rs-image img');
    expect(image?.getAttribute('alt')).toBe('Un phare sous la pluie');
    expect(editor.view.dom.querySelector('figcaption')?.textContent).toBe('Le phare fictif');
    expect(asked).toEqual([ASSET]);
    expect(image?.getAttribute('src')).toBe('data:image/png;base64,AAAA');
  });

  it('insérer un tableau 2 × 3 avec en-tête, Tab de case en case, Tab en fin ajoute une ligne', () => {
    const editor = editorWith([[A, 'avant']]);
    caretIn(editor, 0, 1);
    expect(insertTable(editor, 2, 3, true)).toBe(true);
    expect(isInTable(editor.state)).toBe(true);

    const tableBlock = () =>
      blocksOf(editor)[1]?.node as unknown as {
        content: { content: { type: string }[] }[];
        attrs?: unknown;
      };
    expect(tableBlock().attrs).toEqual({ headerRow: true });
    expect(tableBlock().content.map((row) => row.content.length)).toEqual([3, 3]);

    // 6 cases : 5 Tab vont à la dernière, le 6e ajoute une ligne.
    const tab = () =>
      editor.view.someProp('handleKeyDown', (handler) =>
        handler(editor.view, new KeyboardEvent('keydown', { key: 'Tab' })),
      );
    for (let step = 0; step < 5; step += 1) {
      expect(tab()).toBe(true);
    }
    expect(tableBlock().content).toHaveLength(2);
    expect(tab()).toBe(true);
    expect(tableBlock().content).toHaveLength(3);

    expect(tableCommands.addColumn(editor)).toBe(true);
    expect(tableBlock().content.map((row) => row.content.length)).toEqual([4, 4, 4]);
    expect(tableCommands.deleteRow(editor)).toBe(true);
    expect(tableBlock().content).toHaveLength(2);
    expect(tableCommands.deleteTable(editor)).toBe(true);
    expect(blocksOf(editor).map((block) => block.node.type)).toEqual(['paragraph']);
  });

  it('note : seulement dans un paragraphe de premier niveau ou de tableau ; modifiable', () => {
    const editor = editorWith([[A, 'Texte fictif']]);
    caretIn(editor, 0, 5);
    expect(insertNote(editor, 'footnote', 'Première ligne\n\nSeconde ligne')).toBe(true);

    const block = () =>
      blocksOf(editor)[0]?.node as unknown as { content: Record<string, unknown>[] };
    expect(block().content[1]).toEqual({
      type: 'note',
      attrs: { kind: 'footnote' },
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Première ligne' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'Seconde ligne' }] },
      ],
    });

    // Sélection de la note (comme un clic), puis modification.
    editor.view.dispatch(editor.state.tr.setSelection(NodeSelection.create(editor.state.doc, 6)));
    const selected = selectedMedia(editor);
    expect(selected?.kind).toBe('note');
    expect(updateMedia(editor, selected?.position ?? 0, noteAttrs('endnote', 'Corrigée'))).toBe(
      true,
    );
    expect(block().content[1]).toEqual({
      type: 'note',
      attrs: { kind: 'endnote' },
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Corrigée' }] }],
    });

    // Dans un titre : refusé (RS-DOC ne l'admet pas).
    editor.commands.setTextSelection(2);
    editor.commands.setHeading({ level: 2 });
    expect(canInsertNote(editor)).toBe(false);
    expect(insertNote(editor, 'footnote', 'x')).toBe(false);

    // Dans une citation ou une liste : refusé aussi (paragraphes sans note en RS-DOC).
    editor.commands.setParagraph();
    editor.commands.toggleBlockquote();
    expect(editor.state.selection.$from.depth).toBe(2);
    expect(canInsertNote(editor)).toBe(false);
    editor.commands.toggleBlockquote();
    editor.commands.toggleBulletList();
    expect(canInsertNote(editor)).toBe(false);
  });

  it('image insérée : bloc image rattaché, texte alternatif obligatoire côté contrat', () => {
    const editor = editorWith([[A, 'avant']]);
    caretIn(editor, 0, 1);
    expect(insertImage(editor, { asset: ASSET, alt: 'Phare', caption: '' })).toBe(true);
    expect(blocksOf(editor)[1]?.node).toEqual({
      type: 'image',
      attrs: { asset: ASSET, alt: 'Phare' },
    });
  });
});
