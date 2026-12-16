import { describe, expect, it } from 'vitest';

import { canonicalJson, createRsBlock, type BlockNode } from '@roman-studio/shared';

import { blocksToDoc, diffBlocks, docToBlocks, PRESERVED_NODE } from '../src/convert.ts';

/** Conversion RS-DOC ↔ éditeur (L06.02). Textes fictifs. */

const ids = (() => {
  let next = 0;
  return () => `00000000-0000-4000-8000-${String((next += 1)).padStart(12, '0')}`;
})();

const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
const D = '44444444-4444-4444-8444-444444444444';

const paragraph = (text: string): BlockNode => ({
  type: 'paragraph',
  content: [{ type: 'text', text }],
});

/** Blocs couvrant tout ce que l'éditeur doit restituer à l'identique. */
const RICH: { id: string; node: BlockNode }[] = [
  {
    id: A,
    node: {
      type: 'heading',
      attrs: { level: 2, textAlign: 'center' },
      content: [{ type: 'text', text: 'Le Phare fictif' }],
    },
  },
  {
    id: B,
    node: {
      type: 'paragraph',
      attrs: { indent: 1, keepWithNext: true, textAlign: 'justify' },
      content: [
        { type: 'text', text: 'Elle ' },
        { type: 'text', text: 'attend', marks: [{ type: 'bold' }, { type: 'italic' }] },
        { type: 'hardBreak' },
        {
          type: 'text',
          text: 'x',
          marks: [{ type: 'superscript' }, { type: 'underline' }, { type: 'strike' }],
        },
        { type: 'text', text: ' fin', marks: [{ type: 'highlight', attrs: { color: '#ffee00' } }] },
      ],
    },
  },
  {
    id: C,
    node: {
      type: 'blockquote',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Citation fictive.' }] }],
    },
  },
  {
    id: D,
    node: {
      type: 'orderedList',
      attrs: { start: 3 },
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'un' }] }],
        },
        { type: 'listItem', content: [{ type: 'paragraph' }] },
      ],
    },
  },
];

describe('Aller-retour sans perte (CA-029.01)', () => {
  it('titres, marques, attributs importés, citation, liste : restitués à l’identique', () => {
    const blocks = RICH.map((block) => createRsBlock(block.id, block.node));
    const back = docToBlocks(blocksToDoc(blocks), ids);

    expect(back.map((block) => block.id)).toEqual([A, B, C, D]);
    expect(back.map((block) => canonicalJson(block.node))).toEqual(
      RICH.map((block) => canonicalJson(block.node)),
    );
    expect(diffBlocks('s', blocks, back)).toEqual([]);
  });

  it('tableau, image, note et séparateurs : protégés, jamais modifiés ni perdus', () => {
    const preserved: BlockNode[] = [
      { type: 'sceneBreak' },
      { type: 'pageBreak' },
      {
        type: 'table',
        content: [
          {
            type: 'tableRow',
            content: [
              {
                type: 'tableCell',
                content: [{ type: 'paragraph', content: [{ type: 'text', text: 'case' }] }],
              },
            ],
          },
        ],
      } as unknown as BlockNode,
      {
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Avec note' },
          {
            type: 'note',
            attrs: { kind: 'footnote' },
            content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Note fictive.' }] }],
          },
        ],
      } as unknown as BlockNode,
    ];
    const blocks = preserved.map((node) => createRsBlock(ids(), node));
    const doc = blocksToDoc(blocks);

    expect(doc.content?.map((node) => node.type)).toEqual(Array(4).fill(PRESERVED_NODE));
    expect(doc.content?.map((node) => node.attrs?.['label'])).toEqual([
      'Changement de scène',
      'Saut de page',
      'Tableau (modifiable dans une prochaine version)',
      'Contenu avec note (modifiable dans une prochaine version)',
    ]);
    expect(diffBlocks('s', blocks, docToBlocks(doc, ids))).toEqual([]);
  });

  it('scène vide : un paragraphe vide à l’écran', () => {
    expect(blocksToDoc([]).content).toEqual([{ type: 'paragraph', attrs: { rsAttrs: null } }]);
  });

  it('titre vide : enregistré comme paragraphe vide (RS-DOC refuse un titre vide)', () => {
    const [block] = docToBlocks(
      { type: 'doc', content: [{ type: 'heading', attrs: { level: 1, blockId: A } }] },
      ids,
    );
    expect(block).toEqual({ id: A, node: { type: 'paragraph' } });
  });

  it('titre ou liste dans une citation : le texte est gardé en paragraphes', () => {
    const [block] = docToBlocks(
      {
        type: 'doc',
        content: [
          {
            type: 'blockquote',
            attrs: { blockId: A },
            content: [
              { type: 'heading', attrs: { level: 2 }, content: [{ type: 'text', text: 'T' }] },
              {
                type: 'bulletList',
                content: [
                  {
                    type: 'listItem',
                    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'L' }] }],
                  },
                ],
              },
            ],
          },
        ],
      },
      ids,
    );
    expect(block?.node).toEqual({
      type: 'blockquote',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'T' }] },
        { type: 'paragraph', content: [{ type: 'text', text: 'L' }] },
      ],
    });
  });

  it('identifiant manquant ou en double : un nouvel identifiant, jamais deux blocs identiques', () => {
    const blocks = docToBlocks(
      {
        type: 'doc',
        content: [
          { type: 'paragraph', attrs: { blockId: A } },
          { type: 'paragraph', attrs: { blockId: A } },
          { type: 'paragraph' },
        ],
      },
      ids,
    );
    expect(blocks[0]?.id).toBe(A);
    expect(new Set(blocks.map((block) => block.id)).size).toBe(3);
  });
});

describe('Modifications minimales (CA-027.01, CA-027.02)', () => {
  const pA = { id: A, node: paragraph('p0') };
  const pB = { id: B, node: paragraph('p1') };
  const pC = { id: C, node: paragraph('p2') };
  const before = [pA, pB, pC];

  it('rien de changé : aucune écriture', () => {
    expect(diffBlocks('s', before, before)).toEqual([]);
  });

  it('un bloc déplacé garde son identifiant : un seul déplacement', () => {
    const after = [pC, pA, pB];
    const changes = diffBlocks('s', before, after);
    expect(changes).toEqual([{ op: 'moveBlock', blockId: C, sceneId: 's', index: 0 }]);
  });

  it('ajout, modification et suppression : chacun à sa place', () => {
    const after = [
      { id: A, node: paragraph('p0 modifié') },
      { id: D, node: paragraph('nouveau') },
      pC,
    ];
    expect(diffBlocks('s', before, after)).toEqual([
      { op: 'removeBlock', blockId: B },
      { op: 'setBlock', blockId: A, node: paragraph('p0 modifié') },
      { op: 'insertBlock', sceneId: 's', blockId: D, index: 1, node: paragraph('nouveau') },
    ]);
  });

  it('appliquer les modifications redonne exactement l’ordre voulu', () => {
    const shuffled = [{ id: D, node: paragraph('d') }, pC, { id: A, node: paragraph('a') }];
    let order = before.map((block) => block.id);

    for (const change of diffBlocks('s', before, shuffled)) {
      if (change.op === 'removeBlock') {
        order = order.filter((id) => id !== change.blockId);
      } else if (change.op === 'insertBlock') {
        order.splice(change.index, 0, change.blockId);
      } else if (change.op === 'moveBlock') {
        order = order.filter((id) => id !== change.blockId);
        order.splice(change.index, 0, change.blockId);
      }
    }

    expect(order).toEqual([D, C, A]);
  });
});
