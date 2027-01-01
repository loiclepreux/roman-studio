// @vitest-environment jsdom
import { Editor } from '@tiptap/core';
import { closeHistory } from '@tiptap/pm/history';
import { TextSelection, type Transaction } from '@tiptap/pm/state';
import { afterEach, describe, expect, it } from 'vitest';

import { anchorText, createRsBlock, type BlockNode } from '@roman-studio/shared';

import {
  AnchorTracking,
  anchorRange,
  blockAnchorChars,
  blocksToDoc,
  createEditorExtensions,
  docToBlocks,
  moveCurrentBlock,
  readAnchors,
  selectionAnchor,
  setAnchorQuiet,
  setAnchors,
  type EditorAnchor,
} from '../src/index.ts';

/**
 * Suivi des passages commentés dans l'éditeur (L12.03 ; REQ-FUN-028.04 ;
 * modifications de référence de POC-07, D59). Textes fictifs.
 */

let counter = 0;
const newId = () => `00000000-0000-4000-8000-${String((counter += 1)).padStart(12, '0')}`;
const P1 = '11111111-1111-4111-8111-111111111111';
const P2 = '22222222-2222-4222-8222-222222222222';
const P3 = '33333333-3333-4333-8333-333333333333';

const text = (value: string) => ({ type: 'text' as const, text: value });
const paragraph = (value: string) => ({ type: 'paragraph' as const, content: [text(value)] });

const editors: Editor[] = [];

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

function editorOf(blocks: { id: string; node: BlockNode }[]): Editor {
  const editor = new Editor({
    extensions: [...createEditorExtensions(newId), AnchorTracking],
    content: blocksToDoc(blocks.map((block) => createRsBlock(block.id, block.node))),
  });
  editors.push(editor);
  return editor;
}

const REFERENCE = [
  { id: P1, node: paragraph('Le matin, Élodie ouvrit la porte. Le ciel était bleu.') },
  { id: P2, node: paragraph('Marc attendait près du puits. Le ciel était bleu.') },
  { id: P3, node: paragraph('Elle prit la lettre et sourit.') },
];

const reference = () => editorOf(REFERENCE);

/** Début du contenu du bloc de premier niveau `blockId`. */
function start(editor: Editor, blockId: string): number {
  let found = -1;
  editor.state.doc.forEach((node, offset) => {
    if (found === -1 && node.attrs['blockId'] === blockId) {
      found = offset + 1;
    }
  });

  if (found === -1) {
    throw new Error(`bloc absent : ${blockId}`);
  }

  return found;
}

const at = (editor: Editor, blockId: string, offset: number) => start(editor, blockId) + offset;

function textOf(editor: Editor, blockId: string): string {
  const node = editor.state.doc.nodeAt(start(editor, blockId) - 1);
  return node?.textContent ?? '';
}

/** Ancre sur la première occurrence de `quote` dans le bloc. */
function anchorOn(editor: Editor, id: string, blockId: string, quote: string): EditorAnchor {
  const from = textOf(editor, blockId).indexOf(quote);
  const anchor: EditorAnchor = {
    id,
    blockId,
    from,
    to: from + quote.length,
    quote,
    state: 'attached',
  };
  setAnchors(editor, [...readAnchors(editor.state).filter((a) => a.id !== id), anchor]);
  return anchor;
}

const anchor = (editor: Editor, id = 'a') => {
  const found = readAnchors(editor.state).find((candidate) => candidate.id === id);

  if (found === undefined) {
    throw new Error(`ancre absente : ${id}`);
  }

  return found;
};

/** Une modification de l'auteur : une transaction, une étape d'annulation. */
function edit(editor: Editor, build: (tr: Transaction) => void): void {
  const tr = editor.state.tr;
  build(tr);
  editor.view.dispatch(closeHistory(tr));
}

/** Glisser-déposer : une seule transaction. */
function drag(editor: Editor, from: number, to: number, target: number): void {
  edit(editor, (tr) => {
    const slice = tr.doc.slice(from, to);
    tr.delete(from, to);
    const position = tr.mapping.map(target);
    tr.replace(position, position, slice);
  });
}

function expectAttached(editor: Editor, blockId?: string, id = 'a'): EditorAnchor {
  const current = anchor(editor, id);
  expect(current.state).toBe('attached');
  expect(textOf(editor, current.blockId).slice(current.from, current.to)).toBe(current.quote);

  if (blockId !== undefined) {
    expect(current.blockId).toBe(blockId);
  }

  return current;
}

describe('Texte d’ancrage : l’éditeur compte comme RS-DOC', () => {
  it('titre, saut de ligne, note, citation, liste, tableau, image : même texte', () => {
    const blocks: { id: string; node: BlockNode }[] = [
      { id: newId(), node: { type: 'heading', attrs: { level: 2 }, content: [text('Le Phare')] } },
      {
        id: newId(),
        node: {
          type: 'paragraph',
          content: [
            text('Il partit '),
            { type: 'hardBreak' },
            text('à l’aube'),
            {
              type: 'note',
              attrs: { kind: 'footnote' },
              content: [paragraph('Vers cinq heures.')],
            },
            text('. 👩‍👧'),
          ],
        } as BlockNode,
      },
      {
        id: newId(),
        node: { type: 'blockquote', content: [paragraph('Un.'), paragraph('Deux.')] },
      },
      {
        id: newId(),
        node: {
          type: 'bulletList',
          content: [
            { type: 'listItem', content: [paragraph('premier')] },
            { type: 'listItem', content: [paragraph('second')] },
          ],
        },
      },
      {
        id: newId(),
        node: {
          type: 'table',
          content: [
            {
              type: 'tableRow',
              content: [
                { type: 'tableCell', content: [paragraph('Personnage')] },
                { type: 'tableCell', content: [paragraph('Âge')] },
              ],
            },
          ],
        } as BlockNode,
      },
    ];
    const editor = editorOf(blocks);
    const fromEditor: string[] = [];
    editor.state.doc.forEach((node, offset) => {
      fromEditor.push(blockAnchorChars(node, offset).text);
    });
    const saved = docToBlocks(editor.getJSON(), newId);

    expect(fromEditor).toEqual(saved.map((block) => anchorText(block.node)));
    expect(fromEditor).toEqual(blocks.map((block) => anchorText(block.node)));
  });
});

describe('Passage sélectionné à commenter (description L12, § 7.1)', () => {
  it('un seul paragraphe : bloc, positions, citation et contexte', () => {
    const editor = reference();
    editor.view.dispatch(
      editor.state.tr.setSelection(
        TextSelection.create(editor.state.doc, at(editor, P1, 17), at(editor, P1, 32)),
      ),
    );

    expect(selectionAnchor(editor.state)).toEqual({
      ok: true,
      blockId: P1,
      from: 17,
      to: 32,
      quote: 'ouvrit la porte',
      prefix: 'Le matin, Élodie ',
      suffix: '. Le ciel était bleu.',
    });
  });

  it('sur deux paragraphes : refusé ; sélection vide : refusée', () => {
    const editor = reference();
    editor.view.dispatch(
      editor.state.tr.setSelection(
        TextSelection.create(editor.state.doc, at(editor, P1, 40), at(editor, P2, 4)),
      ),
    );
    expect(selectionAnchor(editor.state)).toEqual({ ok: false, reason: 'paragraphs' });
    editor.commands.setTextSelection(at(editor, P1, 3));
    expect(selectionAnchor(editor.state)).toEqual({ ok: false, reason: 'empty' });
  });

  it('dans une citation : positions dans le texte d’ancrage du bloc entier', () => {
    const Q = newId();
    const editor = editorOf([
      { id: Q, node: { type: 'blockquote', content: [paragraph('Un.'), paragraph('Deux mots.')] } },
    ]);
    const second = textOf(editor, Q).indexOf('mots');
    const position = start(editor, Q) + 1 + 'Un.'.length + 2 + 'Deux '.length;
    editor.view.dispatch(
      editor.state.tr.setSelection(TextSelection.create(editor.state.doc, position, position + 4)),
    );
    expect(second).toBeGreaterThan(0);
    expect(selectionAnchor(editor.state)).toMatchObject({ ok: true, blockId: Q, from: 9, to: 13 });
  });
});

describe('Suivi pendant l’écriture (M01 à M08)', () => {
  it('M01 / TEST-ANCH-01 : texte inséré avant, émoji compris → décalage exact', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    edit(editor, (tr) => tr.insertText('🌙 Ce jour-là, ', at(editor, P1, 0)));
    expect(expectAttached(editor, P1).from).toBe(17 + '🌙 Ce jour-là, '.length);
  });

  it('M02, M03, M04 : après, paragraphe avant, suppression avant', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    edit(editor, (tr) => tr.insertText(' Il pleuvait.', at(editor, P1, textOf(editor, P1).length)));
    expect(expectAttached(editor, P1).from).toBe(17);
    editor.commands.insertContentAt(0, { type: 'paragraph', content: [text('Prologue.')] });
    expect(expectAttached(editor, P1).from).toBe(17);
    edit(editor, (tr) => tr.delete(at(editor, P1, 0), at(editor, P1, 'Le matin, '.length)));
    expect(expectAttached(editor, P1).from).toBe(7);
  });

  it('M05 : paragraphe monté (Alt+Maj+↑) → suit son identifiant', () => {
    const editor = reference();
    anchorOn(editor, 'a', P3, 'la lettre');
    editor.commands.setTextSelection(at(editor, P3, 2));
    expect(moveCurrentBlock(editor, 'up')).toBe(true);
    expect(editor.state.doc.child(1).attrs['blockId']).toBe(P3);
    expectAttached(editor, P3);
  });

  it('M06, M07 : insertion au bord → passage non élargi', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    edit(editor, (tr) => tr.insertText('vite ', at(editor, P1, 17)));
    edit(editor, (tr) => tr.insertText(' du jardin', at(editor, P1, 37)));
    expect(expectAttached(editor, P1)).toMatchObject({ from: 22, to: 37 });
  });

  it('M08 : mise en gras du passage', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    editor.commands.setTextSelection({ from: at(editor, P1, 10), to: at(editor, P1, 40) });
    editor.commands.toggleBold();
    expect(expectAttached(editor, P1)).toMatchObject({ from: 17, to: 32 });
  });
});

describe('Passage modifié (M09 à M14)', () => {
  it('M09 / TEST-ANCH-02 : « bleu » devient « vert » → texte modifié', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'Le ciel était bleu');
    const bleu = at(editor, P1, textOf(editor, P1).indexOf('bleu'));
    edit(editor, (tr) => tr.insertText('vert', bleu, bleu + 4));
    expect(anchor(editor).state).toBe('stale');
  });

  it('M10, M12 : caractère inséré au milieu, accent ajouté → texte modifié', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    anchorOn(editor, 'b', P3, 'Elle prit');
    edit(editor, (tr) => tr.insertText('X', at(editor, P1, 20)));
    edit(editor, (tr) => tr.insertText('É', at(editor, P3, 0), at(editor, P3, 1)));
    expect(anchor(editor, 'a').state).toBe('stale');
    expect(anchor(editor, 'b').state).toBe('stale');
  });

  it('M11 : passage retapé à l’identique → attachée', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    edit(editor, (tr) => tr.insertText('ouvrit la porte', at(editor, P1, 17), at(editor, P1, 32)));
    expectAttached(editor, P1);
  });

  it('M13, M14 : caractère combiné normalisé, émoji composé modifié → texte modifié', () => {
    const editor = editorOf([
      { id: P1, node: paragraph('Le cafe\u0301 était froid.') },
      { id: P2, node: paragraph('La nuit ; 👩‍👧 rentraient.') },
    ]);
    anchorOn(editor, 'a', P1, 'cafe\u0301');
    anchorOn(editor, 'b', P2, '👩‍👧 rentraient');
    const e = at(editor, P1, textOf(editor, P1).indexOf('e\u0301'));
    edit(editor, (tr) => tr.insertText('é', e, e + 2));
    const girl = at(editor, P2, textOf(editor, P2).indexOf('👧'));
    edit(editor, (tr) => tr.insertText('👦', girl, girl + 2));
    expect(anchor(editor, 'a').state).toBe('stale');
    expect(anchor(editor, 'b').state).toBe('stale');
  });
});

describe('Divisions et fusions (M15 à M19)', () => {
  it('M15 : Entrée avant le passage → suit dans le paragraphe qui le contient', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'Le ciel était bleu');
    editor.commands.setTextSelection(at(editor, P1, 'Le matin, Élodie ouvrit la porte. '.length));
    editor.commands.splitBlock();
    const current = expectAttached(editor);
    expect(current.from).toBe(0);
    expect(editor.state.doc.childCount).toBe(4);
  });

  it('M16 : Entrée après le passage → reste dans son paragraphe', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    editor.commands.setTextSelection(at(editor, P1, 33));
    editor.commands.splitBlock();
    expectAttached(editor, P1);
  });

  it('M17 : Entrée au milieu du passage → texte modifié', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    editor.commands.setTextSelection(at(editor, P1, 24));
    editor.commands.splitBlock();
    expect(anchor(editor).state).toBe('stale');
  });

  it('M18, M19 : fusion avec le précédent, avec le suivant (Retour arrière)', () => {
    const editor = reference();
    anchorOn(editor, 'a', P2, 'près du puits');
    anchorOn(editor, 'b', P1, 'ouvrit la porte');
    editor.commands.setTextSelection(at(editor, P2, 0));
    editor.commands.joinBackward();
    expect(editor.state.doc.childCount).toBe(2);
    const merged = expectAttached(editor);
    expect(textOf(editor, merged.blockId).slice(merged.from, merged.to)).toBe('près du puits');
    expectAttached(editor, merged.blockId, 'b');
  });
});

describe('Déplacements et ambiguïtés (M21 à M26)', () => {
  it('M21 : glissé-déposé dans le paragraphe → relocalisé', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    drag(editor, at(editor, P1, 17), at(editor, P1, 32), at(editor, P1, 0));
    expect(expectAttached(editor, P1).from).toBe(0);
  });

  it('M22 : copié-collé → reste sur l’original', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    edit(editor, (tr) =>
      tr.insertText(' ouvrit la porte', at(editor, P1, textOf(editor, P1).length)),
    );
    expect(expectAttached(editor, P1).from).toBe(17);
  });

  it('M23 : paragraphe remplacé par deux copies collées → à résoudre', () => {
    const editor = reference();
    anchorOn(editor, 'a', P3, 'la lettre');
    const node = editor.state.doc.nodeAt(start(editor, P3) - 1);

    if (node === null) {
      throw new Error('P3 absent');
    }

    const begin = start(editor, P3) - 1;
    edit(editor, (tr) =>
      tr.replaceWith(begin, begin + node.nodeSize, [
        node.type.create({ blockId: null }, node.content),
        node.type.create({ blockId: null }, node.content),
      ]),
    );
    expect(anchor(editor).state).toBe('ambiguous');
    expect(anchorRange(editor.state, 'a')).toBeNull();
  });

  it('M24 : glissé dans un paragraphe précédent → orpheline', () => {
    const editor = reference();
    anchorOn(editor, 'a', P2, 'près du puits');
    const from = textOf(editor, P2).indexOf('près du puits');
    drag(editor, at(editor, P2, from), at(editor, P2, from + 13), at(editor, P1, 0));
    expect(textOf(editor, P1).startsWith('près du puits')).toBe(true);
    expect(anchor(editor).state).toBe('orphaned');
  });

  it('M25 : phrase identique ailleurs → jamais rattachée à l’autre', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'Le ciel était bleu');
    const sky = at(editor, P1, textOf(editor, P1).indexOf('Le ciel'));
    edit(editor, (tr) => tr.delete(sky, sky + 'Le ciel était bleu'.length));
    expect(textOf(editor, P2)).toContain('Le ciel était bleu');
    expect(anchor(editor).state).toBe('orphaned');
  });

  it('passage effacé et texte semblable inséré dans la même transaction → orpheline', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'Le ciel était bleu');
    const sky = at(editor, P1, textOf(editor, P1).indexOf('Le ciel'));
    edit(editor, (tr) => {
      tr.delete(sky, sky + 'Le ciel était bleu.'.length);
      tr.insertText('Le ciel était bleu et gris. ', tr.mapping.map(at(editor, P3, 0)));
    });
    expect(textOf(editor, P3).startsWith('Le ciel était bleu et gris.')).toBe(true);
    expect(anchor(editor).state).toBe('orphaned');
  });

  it('M26 : contexte modifié, passage intact → attachée', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    edit(editor, (tr) => tr.insertText('Lina', at(editor, P1, 10), at(editor, P1, 16)));
    expectAttached(editor, P1);
  });
});

describe('Suppressions et annulation (M27 à M30)', () => {
  it('M27, M28 / TEST-ANCH-03 : passage ou paragraphe supprimé → orpheline, citation gardée', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    anchorOn(editor, 'b', P3, 'la lettre');
    edit(editor, (tr) => tr.delete(at(editor, P1, 10), at(editor, P1, 33)));
    const begin = start(editor, P3) - 1;
    edit(editor, (tr) => tr.delete(begin, begin + textOf(editor, P3).length + 2));
    expect(anchor(editor, 'a')).toMatchObject({ state: 'orphaned', quote: 'ouvrit la porte' });
    expect(anchor(editor, 'b')).toMatchObject({ state: 'orphaned', blockId: P3, from: 10, to: 19 });
  });

  it('M29 : suppression annulée (Ctrl+Z) → attachée de nouveau', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    edit(editor, (tr) => tr.delete(at(editor, P1, 10), at(editor, P1, 33)));
    edit(editor, (tr) => tr.insertText('Puis ', at(editor, P2, 0)));
    expect(anchor(editor).state).toBe('orphaned');
    editor.commands.undo();
    expect(anchor(editor).state).toBe('orphaned');
    editor.commands.undo();
    expect(expectAttached(editor, P1)).toMatchObject({ from: 17, to: 32 });
  });

  it('M29 bis : passage effacé puis frappes groupées en une étape → un Ctrl+Z le rend', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    editor.commands.setTextSelection({ from: at(editor, P1, 17), to: at(editor, P1, 32) });
    editor.commands.deleteSelection();
    editor.commands.insertContent('f');
    editor.commands.insertContent('erma');
    expect(textOf(editor, P1)).toContain('Élodie ferma.');
    expect(anchor(editor).state).toBe('orphaned');
    editor.commands.undo();
    expect(textOf(editor, P1)).toContain('ouvrit la porte');
    expect(expectAttached(editor, P1)).toMatchObject({ from: 17, to: 32 });
  });

  it('passage remplacé par une frappe : texte modifié, puis Ctrl+Z → attachée', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    editor.commands.setTextSelection({ from: at(editor, P1, 17), to: at(editor, P1, 32) });
    editor.commands.insertContent('ferma');
    expect(anchor(editor).state).toBe('stale');
    editor.commands.undo();
    expectAttached(editor, P1);
  });

  it('M30 : annuler puis rétablir une modification du passage', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'Le ciel était bleu');
    const bleu = at(editor, P1, textOf(editor, P1).indexOf('bleu'));
    edit(editor, (tr) => tr.insertText('vert', bleu, bleu + 4));
    expect(anchor(editor).state).toBe('stale');
    editor.commands.undo();
    expectAttached(editor, P1);
    editor.commands.redo();
    expect(anchor(editor).state).toBe('stale');
  });
});

describe('Ouverture d’une scène : positions enregistrées reprises', () => {
  it('attachée et texte modifié reprennent leur passage ; à résoudre et orpheline restent telles', () => {
    const editor = reference();
    const stored: EditorAnchor[] = [
      { id: 'a', blockId: P1, from: 17, to: 32, quote: 'ouvrit la porte', state: 'attached' },
      { id: 'b', blockId: P2, from: 5, to: 14, quote: 'attendrit', state: 'stale' },
      { id: 'c', blockId: P3, from: 0, to: 4, quote: 'Elle', state: 'ambiguous' },
      { id: 'd', blockId: P3, from: 0, to: 4, quote: 'Elle', state: 'orphaned' },
    ];
    setAnchors(editor, stored);
    expect(readAnchors(editor.state)).toEqual(stored);
    edit(editor, (tr) => tr.insertText('Puis ', at(editor, P2, 0)));
    expect(anchor(editor, 'b')).toMatchObject({ state: 'stale', from: 10, to: 19 });
    expect(anchor(editor, 'c').state).toBe('ambiguous');
  });

  it('bloc absent ou positions impossibles : orpheline, jamais rattachée ailleurs', () => {
    const editor = reference();
    setAnchors(editor, [
      { id: 'a', blockId: newId(), from: 0, to: 4, quote: 'Elle', state: 'attached' },
      { id: 'b', blockId: P3, from: 20, to: 99, quote: 'sourit', state: 'attached' },
    ]);
    expect(readAnchors(editor.state).map((current) => current.state)).toEqual([
      'orphaned',
      'orphaned',
    ]);
  });
});

describe('Surlignage des passages commentés (L12.05)', () => {
  const marked = (editor: Editor) =>
    [...editor.view.dom.querySelectorAll('.rs-annotated')].map((element) => element.textContent);

  it('passage suivi surligné, suit la frappe ; commentaire résolu : plus surligné ; rien dans le texte', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    expect(marked(editor)).toEqual(['ouvrit la porte']);

    edit(editor, (tr) => tr.insertText('Hier. ', at(editor, P1, 0)));
    expect(marked(editor)).toEqual(['ouvrit la porte']);
    expect(JSON.stringify(editor.getJSON())).not.toContain('rs-annotated');

    setAnchorQuiet(editor, 'a', true);
    expect(marked(editor)).toEqual([]);
    expect(anchor(editor)).toMatchObject({ state: 'attached', quiet: true });
    setAnchorQuiet(editor, 'a', false);
    expect(marked(editor)).toEqual(['ouvrit la porte']);
  });

  it('passage perdu : plus surligné', () => {
    const editor = reference();
    anchorOn(editor, 'a', P1, 'ouvrit la porte');
    edit(editor, (tr) => tr.delete(at(editor, P1, 17), at(editor, P1, 32)));
    expect(marked(editor)).toEqual([]);
  });
});
