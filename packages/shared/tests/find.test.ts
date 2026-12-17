import { describe, expect, it } from 'vitest';

import { blockSegments, findMatches, queryWords, type BlockNode } from '../src/index.ts';

/** Règles de recherche (L07.04 ; REQ-FUN-033.01). Textes fictifs. */

const found = (text: string, query: string, matchCase = false) =>
  findMatches(text, query, { matchCase }).map((match) => text.slice(match.start, match.end));

describe('Recherche : mots entiers, majuscules, accents, apostrophes', () => {
  it('sans tenir compte des majuscules ni des accents ; mots entiers seulement', () => {
    expect(found('L’Île, une île, la bile, ILE et îles.', 'ile')).toEqual(['Île', 'île', 'ILE']);
    expect(found('Été comme été : ete.', 'Été')).toEqual(['Été', 'été', 'ete']);
  });

  it('« Respecter majuscules et accents » : seulement la forme exacte', () => {
    expect(found('Île, île, ile, ÎLE.', 'île', true)).toEqual(['île']);
    expect(found('Île, île, ile, ÎLE.', 'Île', true)).toEqual(['Île']);
  });

  it('apostrophes droites et typographiques confondues, dans les deux sens', () => {
    expect(found("l’aube et l'aube", "l'aube")).toEqual(['l’aube', "l'aube"]);
    expect(found("l’aube et l'aube", 'l’aube')).toEqual(['l’aube', "l'aube"]);
    expect(found('aujourd’hui', 'hui')).toEqual(['hui']);
  });

  it('expression de plusieurs mots : dans l’ordre, espaces ordinaires ou insécables', () => {
    expect(found('le vieux phare, le\u00a0vieux  phare, vieux le phare', 'le vieux phare')).toEqual(
      ['le vieux phare', 'le\u00a0vieux  phare'],
    );
  });

  it('positions exactes dans le texte d’origine, même avec un accent écrit à part', () => {
    const decomposed = 'Une e\u0301toile, une étoile.';
    const matches = findMatches(decomposed, 'etoile');
    expect(matches.map((match) => decomposed.slice(match.start, match.end))).toEqual([
      'e\u0301toile',
      'étoile',
    ]);
  });

  it('caractères spéciaux de la recherche pris tels quels (jamais une expression)', () => {
    expect(found('Quoi ? (vraiment) a.b ab [x]', '(vraiment)')).toEqual(['(vraiment)']);
    expect(found('a.b ab', 'a.b')).toEqual(['a.b']);
    expect(found('[x] x', '[x]')).toEqual(['[x]']);
    expect(found('tout .* rien', '.*')).toEqual(['.*']);
  });

  it('recherche vide ou texte vide : aucune occurrence', () => {
    expect(found('texte', '   ')).toEqual([]);
    expect(found('', 'texte')).toEqual([]);
  });

  it('mots pour l’index : repliés, sans ponctuation', () => {
    expect(queryWords('  L’Île   du Phare ! ')).toEqual(['l', 'ile', 'du', 'phare']);
    expect(queryWords('?!')).toEqual([]);
  });
});

describe('Morceaux de texte d’un bloc', () => {
  it('paragraphe avec note : texte courant, puis note à part', () => {
    const node = {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Le phare' },
        {
          type: 'note',
          attrs: { kind: 'footnote' },
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Note fictive' }] }],
        },
        { type: 'hardBreak' },
        { type: 'text', text: 'brille.' },
      ],
    } as unknown as BlockNode;

    expect(blockSegments(node)).toEqual([
      // L'appel de note se trouve juste après « Le phare » (position 8).
      { kind: 'text', text: 'Le phare\nbrille.', anchors: [8] },
      { kind: 'note', text: 'Note fictive', anchors: [] },
    ]);
  });

  it('tableau, liste, citation : un morceau par paragraphe ; image : sa légende', () => {
    const cell = (text: string) => ({
      type: 'tableCell',
      content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
    });
    expect(
      blockSegments({
        type: 'table',
        content: [{ type: 'tableRow', content: [cell('A'), cell('B')] }],
      } as unknown as BlockNode).map((segment) => segment.text),
    ).toEqual(['A', 'B']);
    expect(
      blockSegments({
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
      } as unknown as BlockNode).map((segment) => segment.text),
    ).toEqual(['Un', 'Deux']);
    expect(
      blockSegments({
        type: 'image',
        attrs: { asset: 'a'.repeat(64), alt: 'Phare', caption: 'Le phare fictif' },
      } as BlockNode),
    ).toEqual([{ kind: 'caption', text: 'Le phare fictif', anchors: [] }]);
    expect(blockSegments({ type: 'sceneBreak' } as BlockNode)).toEqual([]);
  });
});
