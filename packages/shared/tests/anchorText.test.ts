import { describe, expect, it } from 'vitest';

import { anchorText, verifyAnchor, type BlockNode } from '../src/index.ts';

/** Texte d'ancrage et vérification hors éditeur (L12.03 ; description L12, § 7.3). Textes fictifs. */

const text = (value: string) => ({ type: 'text' as const, text: value });
const paragraph = (value: string) => ({ type: 'paragraph' as const, content: [text(value)] });

describe('Texte d’ancrage d’un bloc', () => {
  it('paragraphe : texte courant, saut de ligne compté, note et légende absentes', () => {
    expect(
      anchorText({
        type: 'paragraph',
        content: [
          text('Il partit '),
          { type: 'hardBreak' },
          text('à l’aube'),
          { type: 'note', attrs: { kind: 'footnote' }, content: [paragraph('Vers cinq heures.')] },
          text('.'),
        ],
      } as BlockNode),
    ).toBe('Il partit \nà l’aube.');
    expect(
      anchorText({
        type: 'image',
        attrs: { asset: 'a'.repeat(64), alt: 'Carte fictive', caption: 'Carte du royaume' },
      } as BlockNode),
    ).toBe('');
  });

  it('citation, liste, tableau : paragraphes dans l’ordre, séparés par un retour à la ligne', () => {
    expect(
      anchorText({
        type: 'blockquote',
        content: [paragraph('Un.'), paragraph('Deux.')],
      } as BlockNode),
    ).toBe('Un.\nDeux.');
    expect(
      anchorText({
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
      } as BlockNode),
    ).toBe('Personnage\nÂge');
  });
});

describe('Vérification à sa place, sans recherche ailleurs', () => {
  const B = '11111111-1111-4111-8111-111111111111';
  const blocks = new Map<string, BlockNode>([
    [B, paragraph('Le ciel était bleu. Le ciel était bleu.')],
  ]);
  const place = { blockId: B, from: 0, to: 18, quote: 'Le ciel était bleu' };

  it('même bloc, même position, même texte : attachée', () => {
    expect(verifyAnchor(blocks, place)).toBe('attached');
  });

  it('texte différent à cette place : texte modifié, jamais l’autre occurrence identique', () => {
    expect(verifyAnchor(blocks, { ...place, from: 1, to: 19 })).toBe('stale');
    expect(
      verifyAnchor(new Map([[B, paragraph('Le ciel était gris. Le ciel était bleu.')]]), place),
    ).toBe('stale');
  });

  it('bloc absent : orpheline', () => {
    expect(verifyAnchor(new Map(), place)).toBe('orphaned');
  });
});
