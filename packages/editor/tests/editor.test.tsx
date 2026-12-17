// @vitest-environment jsdom
import { createRef } from 'react';

import { Editor } from '@tiptap/core';
import { TextSelection } from '@tiptap/pm/state';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { createRsBlock, type BlockNode } from '@roman-studio/shared';

import {
  blocksToDoc,
  createEditorExtensions,
  docToBlocks,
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
