import { describe, expect, it } from 'vitest';

import {
  blockPlainText,
  canonicalizeBlock,
  createRsBlock,
  deserializeRsBlock,
  parseRsBlock,
  RS_BLOCK_SCHEMA,
  RsDocError,
  usesVersion2,
  type BlockNode,
} from '../src/rsBlock.ts';

const ID = '00000000-0000-4000-8000-0000000000a1';
const ASSET = 'a'.repeat(64);

const text = (value: string) => ({ type: 'text' as const, text: value });
const paragraph = (value: string) => ({ type: 'paragraph' as const, content: [text(value)] });

const TABLE: BlockNode = {
  type: 'table',
  attrs: { headerRow: true },
  content: [
    {
      type: 'tableRow',
      content: [
        { type: 'tableCell', content: [paragraph('Personnage')] },
        { type: 'tableCell', content: [paragraph('Âge')] },
      ],
    },
    {
      type: 'tableRow',
      content: [
        { type: 'tableCell', attrs: { colspan: 2 }, content: [paragraph('Élise, 34 ans')] },
      ],
    },
  ],
};

const IMAGE: BlockNode = {
  type: 'image',
  attrs: { asset: ASSET, alt: 'Carte fictive', caption: 'Carte du royaume', width: 80 },
};

const NOTE_PARAGRAPH: BlockNode = {
  type: 'paragraph',
  content: [
    text('Il partit à l’aube'),
    { type: 'note', attrs: { kind: 'footnote' }, content: [paragraph('Vers cinq heures.')] },
    text('.'),
  ],
};

function refusal(value: unknown): void {
  expect(() => parseRsBlock(value)).toThrow(RsDocError);
}

describe('RS-DOC v2 : tableau, image, note (L04.01c ; ARB-07, D14)', () => {
  it('un bloc qui utilise un tableau, une image ou une note est écrit en version 2', () => {
    for (const node of [TABLE, IMAGE, NOTE_PARAGRAPH]) {
      const block = createRsBlock(ID, node);

      expect(usesVersion2(node)).toBe(true);
      expect(block.version).toBe(2);
      expect(deserializeRsBlock(canonicalizeBlock(block).json, ID)).toEqual(block);
    }
  });

  it('un bloc sans élément v2 reste en version 1, avec le même JSON canonique qu’avant', () => {
    const block = createRsBlock(ID, paragraph('Il était une fois.'));

    expect(block.version).toBe(1);
    expect(canonicalizeBlock(block).json).toBe(
      `{"id":"${ID}","node":{"content":[{"text":"Il était une fois.","type":"text"}],"type":"paragraph"},"schema":"rs-block","version":1}`,
    );
  });

  it('forme unique : version 2 sans élément v2, ou élément v2 en version 1, refusés', () => {
    refusal({ schema: RS_BLOCK_SCHEMA, version: 2, id: ID, node: paragraph('Simple.') });
    refusal({ schema: RS_BLOCK_SCHEMA, version: 1, id: ID, node: TABLE });
    refusal({ schema: RS_BLOCK_SCHEMA, version: 1, id: ID, node: NOTE_PARAGRAPH });
    refusal({ schema: RS_BLOCK_SCHEMA, version: 3, id: ID, node: TABLE });
  });

  it('tableau dans un tableau, note dans une note, cellule vide : refusés', () => {
    const nested = {
      type: 'table',
      content: [{ type: 'tableRow', content: [{ type: 'tableCell', content: [TABLE] }] }],
    };
    const noteInNote = {
      type: 'paragraph',
      content: [
        {
          type: 'note',
          attrs: { kind: 'footnote' },
          content: [
            {
              type: 'paragraph',
              content: [{ type: 'note', attrs: { kind: 'endnote' }, content: [paragraph('x')] }],
            },
          ],
        },
      ],
    };
    const emptyCell = {
      type: 'table',
      content: [{ type: 'tableRow', content: [{ type: 'tableCell', content: [] }] }],
    };

    for (const node of [nested, noteInNote, emptyCell]) {
      refusal({ schema: RS_BLOCK_SCHEMA, version: 2, id: ID, node });
    }
  });

  it('image : jamais de chemin, d’adresse ni d’attribut inconnu', () => {
    for (const attrs of [
      { asset: 'C:\\Users\\image.png', alt: '' },
      { asset: 'https://example.org/image.png', alt: '' },
      { asset: ASSET.toUpperCase(), alt: '' },
      { asset: ASSET, alt: '', src: 'file:///C:/image.png' },
      { asset: ASSET, alt: '', width: 0 },
    ]) {
      refusal({ schema: RS_BLOCK_SCHEMA, version: 2, id: ID, node: { type: 'image', attrs } });
    }
  });

  it('cellules fusionnées bornées', () => {
    const cell = (colspan: number) => ({
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: [{ type: 'tableCell', attrs: { colspan }, content: [paragraph('x')] }],
        },
      ],
    });

    expect(
      parseRsBlock({ schema: RS_BLOCK_SCHEMA, version: 2, id: ID, node: cell(2) }).version,
    ).toBe(2);
    refusal({ schema: RS_BLOCK_SCHEMA, version: 2, id: ID, node: cell(0) });
    refusal({ schema: RS_BLOCK_SCHEMA, version: 2, id: ID, node: cell(101) });
  });

  it('texte brut : cellules du tableau, légende de l’image, note après le paragraphe', () => {
    expect(blockPlainText(TABLE)).toBe('Personnage\tÂge\nÉlise, 34 ans');
    expect(blockPlainText(IMAGE)).toBe('Carte du royaume');
    expect(blockPlainText(NOTE_PARAGRAPH)).toBe('Il partit à l’aube.\nVers cinq heures.');
  });
});
