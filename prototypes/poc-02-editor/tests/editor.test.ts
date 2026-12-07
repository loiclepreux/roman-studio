// @vitest-environment happy-dom
/**
 * POC-02 — Éditeur RS-DOC : seuils de sortie candidats (matrice V0.3, A29).
 *
 * - 100 opérations annuler/rétablir sans perte de bloc.
 * - Accents et caractères composés conservés à l'identique.
 * - Chapitre de 20 000 mots.
 * - Identifiants de blocs stables (REQ-FUN-027.02, P0).
 *
 * La saisie par IME réelle ne peut pas être simulée de façon fiable dans un
 * DOM de test : elle relève de la procédure manuelle du rapport POC-02.
 */
import { performance } from 'node:perf_hooks';

import { Editor, type JSONContent } from '@tiptap/core';
import { closeHistory } from '@tiptap/pm/history';
import { afterEach, describe, expect, test } from 'vitest';

import { parseRsBlock } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import { findBlocksToIdentify } from '../src/renderer/extensions/BlockId';
import { fromRsBlocks, toRsBlocks, type RsBlockEntry } from '../src/renderer/document/rsDoc';
import { createEditorExtensions } from '../src/renderer/pagination/editorSchema';
import { getTextStatistics } from '../src/renderer/utils/textStatistics';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/u;

const editors: Editor[] = [];

function createEditor(content: JSONContent | string): Editor {
  const editor = new Editor({ extensions: createEditorExtensions(), content });
  editors.push(editor);
  return editor;
}

afterEach(() => {
  for (const editor of editors.splice(0)) {
    editor.destroy();
  }
});

function blockIds(editor: Editor): string[] {
  const ids: string[] = [];
  editor.state.doc.forEach((node) => {
    ids.push(String(node.attrs['blockId']));
  });
  return ids;
}

function paragraphs(...texts: string[]): JSONContent {
  return {
    type: 'doc',
    content: texts.map((text) => ({
      type: 'paragraph',
      content: text ? [{ type: 'text', text }] : [],
    })),
  };
}

/** Exécute une commande comme un événement d'annulation distinct. */
function step(editor: Editor, operation: (editor: Editor) => void): void {
  editor.view.dispatch(closeHistory(editor.state.tr));
  operation(editor);
}

describe('Identifiants de blocs stables', () => {
  test('Chaque bloc reçoit un UUID unique à l’ouverture', () => {
    const editor = createEditor(paragraphs('Un', 'Deux', 'Trois'));
    const ids = blockIds(editor);

    expect(ids).toHaveLength(3);
    expect(ids.every((id) => UUID.test(id))).toBe(true);
    expect(new Set(ids).size).toBe(3);
  });

  test('Les identifiants existants sont conservés au chargement', () => {
    const blocks: RsBlockEntry[] = [
      {
        id: crypto.randomUUID(),
        node: { type: 'paragraph', content: [{ type: 'text', text: 'A' }] },
      },
      {
        id: crypto.randomUUID(),
        node: { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'B' }] },
      },
    ];
    const editor = createEditor(fromRsBlocks(blocks));

    expect(blockIds(editor)).toEqual(blocks.map((block) => block.id));
  });

  test('Scinder « abc|def » : « abc » garde son identifiant, « def » en reçoit un nouveau', () => {
    const editor = createEditor(paragraphs('abcdef'));
    const [original] = blockIds(editor);

    editor.chain().setTextSelection(4).splitBlock().run();

    const ids = blockIds(editor);
    expect(editor.state.doc.child(0).textContent).toBe('abc');
    expect(ids[0]).toBe(original);
    expect(ids[1]).not.toBe(original);
    expect(UUID.test(ids[1] ?? '')).toBe(true);
  });

  test('Entrée en début de bloc : le texte garde son identifiant', () => {
    const editor = createEditor(paragraphs('Texte'));
    const [original] = blockIds(editor);

    editor.chain().setTextSelection(1).splitBlock().run();

    const ids = blockIds(editor);
    expect(editor.state.doc.child(1).textContent).toBe('Texte');
    expect(ids[1]).toBe(original);
    expect(ids[0]).not.toBe(original);
  });

  test('Fusionner deux blocs conserve l’identifiant du premier', () => {
    const editor = createEditor(paragraphs('Premier', 'Second'));
    const [first] = blockIds(editor);

    editor.chain().setTextSelection(10).joinBackward().run();

    expect(editor.state.doc.childCount).toBe(1);
    expect(editor.state.doc.child(0).textContent).toBe('PremierSecond');
    expect(blockIds(editor)).toEqual([first]);
  });

  test('Déplacer un bloc conserve son identifiant', () => {
    const editor = createEditor(paragraphs('A', 'B', 'C'));
    const before = blockIds(editor);
    const nodeC = editor.state.doc.child(2);
    const positionC = editor.state.doc.content.size - nodeC.nodeSize;

    const tr = editor.state.tr.delete(positionC, positionC + nodeC.nodeSize).insert(0, nodeC);
    editor.view.dispatch(tr);

    expect(blockIds(editor)).toEqual([before[2], before[0], before[1]]);
  });

  test.each([
    ['citation', (e: Editor) => e.chain().setTextSelection(2).toggleBlockquote().run()],
    ['liste à puces', (e: Editor) => e.chain().setTextSelection(2).toggleBulletList().run()],
    ['liste numérotée', (e: Editor) => e.chain().setTextSelection(2).toggleOrderedList().run()],
  ])('ARB-03 — transformé en %s, le paragraphe garde son identifiant', (_label, wrap) => {
    const editor = createEditor(paragraphs('Paragraphe', 'Suivant'));
    const [original, next] = blockIds(editor);

    wrap(editor);
    expect(blockIds(editor)).toEqual([original, next]);

    // Retour au paragraphe : l'identifiant est toujours le même.
    editor.commands.undo();
    expect(blockIds(editor)).toEqual([original, next]);
    expect(editor.state.doc.child(0).type.name).toBe('paragraph');

    // Envelopper puis retirer l'enveloppe par la même commande.
    wrap(editor);
    wrap(editor);
    expect(editor.state.doc.child(0).type.name).toBe('paragraph');
    expect(blockIds(editor)).toEqual([original, next]);
  });

  test('Un bloc collé en double reçoit un nouvel identifiant', () => {
    const editor = createEditor(paragraphs('Original'));
    const [original] = blockIds(editor);

    editor.commands.insertContentAt(editor.state.doc.content.size, {
      type: 'paragraph',
      attrs: { blockId: original },
      content: [{ type: 'text', text: 'Copie' }],
    });

    const ids = blockIds(editor);
    expect(ids[0]).toBe(original);
    expect(ids[1]).not.toBe(original);
    expect(findBlocksToIdentify(editor.state.doc)).toEqual([]);
  });
});

describe('Seuil POC-02 — 100 annuler/rétablir sans perte', () => {
  test('100 opérations annulées puis rétablies : états et identifiants identiques', () => {
    const editor = createEditor(paragraphs('Il était une fois.', 'Deuxième paragraphe.', 'Fin.'));

    const operations: ((editor: Editor) => void)[] = [
      (e) =>
        e
          .chain()
          .setTextSelection(e.state.doc.content.size - 1)
          .insertContent(' encore')
          .run(),
      (e) => e.chain().setTextSelection({ from: 1, to: 4 }).toggleBold().run(),
      (e) => e.chain().setTextSelection(3).splitBlock().run(),
      (e) => e.chain().setTextSelection(1).insertContent('« Été » ').run(),
      (e) => e.chain().setTextSelection(2).setNode('heading', { level: 2 }).run(),
      (e) => e.chain().setTextSelection(2).setParagraph().run(),
      (e) => e.chain().setTextSelection({ from: 2, to: 5 }).toggleItalic().run(),
      // Tiptap crée une étape même si l'alignement est inchangé : on alterne.
      (e) =>
        e
          .chain()
          .setTextSelection(2)
          .setTextAlign(
            e.state.doc.child(0).attrs['textAlign'] === 'justify' ? 'center' : 'justify',
          )
          .run(),
      (e) =>
        e
          .chain()
          .setTextSelection(e.state.doc.content.size - 1)
          .insertContent({ type: 'pageBreak' })
          .run(),
      (e) => e.chain().setTextSelection({ from: 1, to: 3 }).deleteSelection().run(),
    ];

    const states: JSONContent[] = [editor.getJSON()];

    // 100 opérations effectives (une opération sans effet n'est pas comptée).
    for (let attempt = 0; states.length <= 100 && attempt < 1000; attempt += 1) {
      const operation = operations[attempt % operations.length];
      if (operation) {
        step(editor, operation);
      }

      const state = editor.getJSON();
      if (JSON.stringify(state) !== JSON.stringify(states.at(-1))) {
        states.push(state);
      }
    }

    expect(states).toHaveLength(101);

    for (let index = 100; index > 0; index -= 1) {
      expect(editor.getJSON()).toEqual(states[index]);
      editor.commands.undo();
    }
    expect(editor.getJSON()).toEqual(states[0]);

    for (let index = 1; index <= 100; index += 1) {
      editor.commands.redo();
      expect(editor.getJSON()).toEqual(states[index]);
    }

    expect(findBlocksToIdentify(editor.state.doc)).toEqual([]);
  });
});

describe('Accents et caractères composés', () => {
  const samples = [
    'Élodie, Ève et Œdipe — « déjà‑vu » ; ça !',
    'Æsir, ŒUVRE, ÿ, ï, ô, û, ñ',
    'é (é décomposé) et é (précomposé)',
    'Apostrophe typographique : l’été',
    'Espaces fines : « citation »',
    'Émojis 🌙✨ et idéogrammes 漢字',
  ];

  test.each(samples)('« %s » est conservé à l’identique', (text) => {
    const editor = createEditor(paragraphs(''));

    editor.chain().setTextSelection(1).insertContent(text).run();

    const { blocks, losses } = toRsBlocks(editor.getJSON());
    const node = blocks[0]?.node;
    const stored = node?.type === 'paragraph' ? node.content?.[0] : undefined;

    expect(editor.state.doc.textContent).toBe(text);
    expect(stored?.type === 'text' ? stored.text : null).toBe(text);
    expect(losses).toEqual([]);

    // Aller-retour : RS-DOC → éditeur.
    const reopened = createEditor(fromRsBlocks(blocks));
    expect(reopened.state.doc.textContent).toBe(text);
  });
});

describe('Conversion RS-DOC', () => {
  test('Les blocs produits sont valides pour POC-03A', () => {
    const editor = createEditor({
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Prologue' }] },
        {
          type: 'paragraph',
          attrs: { textAlign: 'justify' },
          content: [
            { type: 'text', text: 'Gras', marks: [{ type: 'bold' }] },
            { type: 'text', text: ' souligné', marks: [{ type: 'italic' }, { type: 'underline' }] },
            { type: 'hardBreak' },
            {
              type: 'text',
              text: 'surligné',
              marks: [{ type: 'highlight', attrs: { color: '#C9A66B' } }],
            },
          ],
        },
        {
          type: 'blockquote',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Cité' }] }],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Point' }] }],
            },
          ],
        },
        { type: 'horizontalRule' },
        { type: 'pageBreak' },
      ],
    });

    const { blocks, losses } = toRsBlocks(editor.getJSON());

    expect(losses).toEqual([]);
    expect(blocks).toHaveLength(6);

    for (const block of blocks) {
      expect(() =>
        parseRsBlock({ schema: 'rs-block', version: 1, id: block.id, node: block.node }, block.id),
      ).not.toThrow();
    }

    // Aller-retour sans perte de structure ni d'identifiant.
    const reopened = createEditor(fromRsBlocks(blocks));
    expect(toRsBlocks(reopened.getJSON()).blocks).toEqual(blocks);
  });

  test('La mise en forme directe est signalée, jamais perdue silencieusement', () => {
    const editor = createEditor({
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          attrs: { firstLineIndent: 10 },
          content: [
            {
              type: 'text',
              text: 'Grand',
              marks: [{ type: 'textStyle', attrs: { fontSize: '24px' } }],
            },
            {
              type: 'text',
              text: ' lien',
              marks: [{ type: 'link', attrs: { href: 'https://example.org' } }],
            },
          ],
        },
      ],
    });

    const { blocks, losses } = toRsBlocks(editor.getJSON());
    const elements = losses.map((loss) => loss.element).join(' | ');

    expect(elements).toMatch(/firstLineIndent/u);
    expect(elements).toMatch(/fontSize/u);
    expect(elements).toMatch(/marque link/u);
    expect(losses.every((loss) => loss.blockId === blocks[0]?.id)).toBe(true);
    // Le texte, lui, est intégralement conservé.
    const node = blocks[0]?.node;
    expect(
      node?.type === 'paragraph'
        ? node.content?.map((inline) => (inline.type === 'text' ? inline.text : '')).join('')
        : '',
    ).toBe('Grand lien');
  });
});

describe('Seuil POC-02 — chapitre de 20 000 mots', () => {
  const WORDS = ['nuit', 'ville', 'lumière', 'été', 'rivière', 'silence', 'mémoire', 'forêt'];

  function chapter(): RsBlockEntry[] {
    return Array.from({ length: 500 }, (_, paragraph) => ({
      id: crypto.randomUUID(),
      node: {
        type: 'paragraph' as const,
        content: [
          {
            type: 'text' as const,
            text: Array.from(
              { length: 40 },
              (_, word) => WORDS[(paragraph + word) % WORDS.length],
            ).join(' '),
          },
        ],
      },
    }));
  }

  test('Chargement, saisie, conversion et statistiques', () => {
    const blocks = chapter();

    let start = performance.now();
    const editor = createEditor(fromRsBlocks(blocks));
    const loadMs = performance.now() - start;

    expect(blockIds(editor)).toEqual(blocks.map((block) => block.id));

    const keystrokes: number[] = [];
    for (let index = 0; index < 50; index += 1) {
      start = performance.now();
      editor.commands.insertContentAt(editor.state.doc.content.size - 1, 'a');
      keystrokes.push(performance.now() - start);
    }
    keystrokes.sort((left, right) => left - right);

    start = performance.now();
    const { blocks: saved, losses } = toRsBlocks(editor.getJSON());
    const convertMs = performance.now() - start;

    const statistics = getTextStatistics(editor.getText({ blockSeparator: '\n' }));

    expect(saved).toHaveLength(500);
    expect(losses).toEqual([]);
    expect(statistics.paragraphs).toBe(500);
    // 20 000 mots, le dernier mot ayant reçu 50 lettres supplémentaires.
    expect(statistics.words).toBe(20000);

    // Mesures indicatives (DOM de test sans mise en page) : à confirmer
    // dans Electron sur le PC de référence (A21 : saisie < 50 ms).
    const median = ((keystrokes[24] ?? 0) + (keystrokes[25] ?? 0)) / 2;
    expect(median).toBeLessThan(50);
    expect(loadMs).toBeLessThan(5000);
    expect(convertMs).toBeLessThan(1000);
  });
});

describe('Statistiques du texte', () => {
  test('Compte les paragraphes séparés par un retour à la ligne', () => {
    expect(getTextStatistics('Un.\nDeux.\n\nTrois.').paragraphs).toBe(3);
  });

  test('Ignore la ponctuation isolée de la typographie française', () => {
    expect(getTextStatistics('Bonjour ! « Ça va ? » — Oui ; merci : 3 fois.').words).toBe(7);
  });

  test('Ne compte pas les séparateurs de blocs comme des caractères', () => {
    expect(getTextStatistics('ab\ncd').characters).toBe(4);
    expect(getTextStatistics('').words).toBe(0);
  });
});
