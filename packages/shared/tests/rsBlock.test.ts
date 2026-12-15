import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import * as reference from '../../../prototypes/poc-03a-sqlite/src/domain/rsBlock.ts';
import {
  blockPlainText,
  canonicalJson,
  canonicalizeBlock,
  createRsBlock,
  deserializeRsBlock,
  parseRsBlock,
  RS_BLOCK_MAX_BYTES,
  RS_BLOCK_SCHEMA,
  RS_BLOCK_VERSION,
  RsDocError,
  type BlockNodeV1,
} from '../src/rsBlock.ts';

/** Corpus fictif : un bloc de chaque type, marques, accents et typographie française. */
const CORPUS: { id: string; node: BlockNodeV1 }[] = [
  {
    id: '00000000-0000-4000-8000-000000000001',
    node: {
      type: 'paragraph',
      attrs: { textAlign: 'justify', indent: 1, keepWithNext: true },
      content: [
        { type: 'text', text: '« Où êtes-vous ? » demanda Élise — ' },
        { type: 'text', text: 'lentement', marks: [{ type: 'italic' }, { type: 'bold' }] },
        { type: 'hardBreak' },
        { type: 'text', text: 'Cœur, Ça, ô, 1er', marks: [{ type: 'superscript' }] },
        {
          type: 'text',
          text: 'surligné',
          marks: [{ type: 'highlight', attrs: { color: '#ffcc00' } }],
        },
      ],
    },
  },
  {
    id: '00000000-0000-4000-8000-000000000002',
    node: {
      type: 'heading',
      attrs: { level: 2, textAlign: 'center' },
      content: [{ type: 'text', text: 'Chapitre deux : la marée' }],
    },
  },
  {
    id: '00000000-0000-4000-8000-000000000003',
    node: {
      type: 'blockquote',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Citation fictive.' }] },
        { type: 'paragraph' },
      ],
    },
  },
  {
    id: '00000000-0000-4000-8000-000000000004',
    node: {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Un' }] }],
        },
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Deux' }] }],
        },
      ],
    },
  },
  {
    id: '00000000-0000-4000-8000-000000000005',
    node: {
      type: 'orderedList',
      attrs: { start: 3 },
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Trois' }] }],
        },
      ],
    },
  },
  { id: '00000000-0000-4000-8000-000000000006', node: { type: 'sceneBreak' } },
  { id: '00000000-0000-4000-8000-000000000007', node: { type: 'pageBreak' } },
];

const ID = '00000000-0000-4000-8000-0000000000aa';

function entry(index: number): { id: string; node: BlockNodeV1 } {
  const found = CORPUS[index];
  if (!found) {
    throw new Error(`Corpus : entrée ${index} absente.`);
  }
  return found;
}

function block(node: unknown, id = ID): unknown {
  return { schema: RS_BLOCK_SCHEMA, version: RS_BLOCK_VERSION, id, node };
}

/** Cas invalides : chacun doit être refusé par le schéma partagé comme par POC-03A. */
const INVALID: [string, unknown][] = [
  ['propriété inconnue', block({ type: 'paragraph', extra: true })],
  ['nœud inconnu', block({ type: 'table' })],
  [
    'marque inconnue',
    block({ type: 'paragraph', content: [{ type: 'text', text: 'a', marks: [{ type: 'link' }] }] }),
  ],
  [
    'titre de niveau 7',
    block({ type: 'heading', attrs: { level: 7 }, content: [{ type: 'text', text: 'T' }] }),
  ],
  [
    'titre vide',
    block({ type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: '  ' }] }),
  ],
  ['texte vide', block({ type: 'paragraph', content: [{ type: 'text', text: '' }] })],
  ['retrait de 11', block({ type: 'paragraph', attrs: { indent: 11 } })],
  ['citation vide', block({ type: 'blockquote', content: [] })],
  ['liste vide', block({ type: 'bulletList', content: [] })],
  [
    'numéro de liste 0',
    block({
      type: 'orderedList',
      attrs: { start: 0 },
      content: [{ type: 'listItem', content: [{ type: 'paragraph' }] }],
    }),
  ],
  [
    'couleur invalide',
    block({
      type: 'paragraph',
      content: [
        { type: 'text', text: 'a', marks: [{ type: 'highlight', attrs: { color: 'red' } }] },
      ],
    }),
  ],
  ['identifiant invalide', block({ type: 'sceneBreak' }, 'pas-un-uuid')],
  [
    'mauvaise version',
    { schema: RS_BLOCK_SCHEMA, version: 2, id: ID, node: { type: 'sceneBreak' } },
  ],
  ['mauvais schéma', { schema: 'autre', version: 1, id: ID, node: { type: 'sceneBreak' } }],
  [
    'plus de 16 marques',
    block({
      type: 'paragraph',
      content: [
        { type: 'text', text: 'a', marks: Array.from({ length: 17 }, () => ({ type: 'bold' })) },
      ],
    }),
  ],
];

describe('RS-DOC v1 partagé — blocs valides', () => {
  it.each(CORPUS)('accepte le bloc $node.type et relit sa forme canonique', ({ id, node }) => {
    const created = createRsBlock(id, node);
    const canonical = canonicalizeBlock(created);

    expect(canonicalJson(deserializeRsBlock(canonical.json, id))).toBe(canonical.json);
    expect(canonical.text).toBe(blockPlainText(node));
  });

  it('extrait le texte brut attendu', () => {
    expect(blockPlainText(entry(0).node)).toBe(
      '« Où êtes-vous ? » demanda Élise — lentement\nCœur, Ça, ô, 1ersurligné',
    );
    expect(blockPlainText(entry(3).node)).toBe('Un\nDeux');
    expect(blockPlainText({ type: 'sceneBreak' })).toBe('');
  });

  it('trie les clés et ignore les valeurs undefined dans le JSON canonique', () => {
    expect(canonicalJson({ b: 1, a: [true, null], c: undefined })).toBe('{"a":[true,null],"b":1}');
  });
});

describe('RS-DOC v1 partagé — refus', () => {
  it.each(INVALID)('refuse : %s', (_label, value) => {
    expect(() => parseRsBlock(value)).toThrow(RsDocError);
  });

  it('refuse un bloc qui référence un autre identifiant', () => {
    expect(() => parseRsBlock(block({ type: 'sceneBreak' }), entry(0).id)).toThrow(
      'Le bloc référence un autre identifiant.',
    );
  });

  it('refuse un JSON syntaxiquement invalide', () => {
    expect(() => deserializeRsBlock('{"schema":')).toThrow('JSON syntaxiquement invalide.');
  });

  it('refuse un bloc de plus de 1 Mio, en octets UTF-8', () => {
    const text = 'é'.repeat(RS_BLOCK_MAX_BYTES / 2 + 1);
    expect(() => deserializeRsBlock(JSON.stringify(text))).toThrow('Bloc RS-DOC trop volumineux.');
  });

  it("porte le code INVALID de l'annexe A13", () => {
    try {
      parseRsBlock(null);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(RsDocError);
      expect((error as RsDocError).code).toBe('INVALID');
    }
  });
});

describe('Compatibilité avec la référence POC-03A (décision du 2026-12-13)', () => {
  it.each(CORPUS)('JSON canonique et texte identiques pour $node.type', ({ id, node }) => {
    const shared = canonicalizeBlock(createRsBlock(id, node));
    const poc = reference.canonicalizeBlock(reference.createRsBlock(id, node));

    expect(shared.json).toBe(poc.json);
    expect(shared.text).toBe(poc.text);
  });

  it.each(INVALID)('mêmes refus que POC-03A : %s', (_label, value) => {
    expect(() => reference.parseRsBlock(value)).toThrow();
    expect(() => parseRsBlock(value)).toThrow();
  });
});

describe('Indépendance vis-à-vis de Node.js (REQ-FUN-007.03)', () => {
  it("le module partagé n'importe aucun module Node.js et n'utilise pas Buffer", () => {
    const source = readFileSync(new URL('../src/rsBlock.ts', import.meta.url), 'utf8');

    expect(source).not.toMatch(/from ['"]node:/u);
    expect(source).not.toMatch(/\bBuffer\b/u);
    expect(source).not.toMatch(/\brequire\(/u);
  });
});
