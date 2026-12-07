import { describe, expect, it } from 'vitest';

import { paginateBlocks } from '../src/renderer/pagination/paginateBlocks';

import type { MeasuredBlock } from '../src/renderer/pagination/measureDocument';

function block(position: number, top: number, height: number, manualBreak = false): MeasuredBlock {
  return {
    position,
    type: manualBreak ? 'pageBreak' : 'paragraph',
    top,
    bottom: top + height,
    height,
    manualBreak,
  };
}

describe('paginateBlocks', () => {
  it('conserve une page pour un document vide', () => {
    expect(paginateBlocks([], 1000)).toHaveLength(1);
  });

  it('place un paragraphe sur une page', () => {
    const pages = paginateBlocks([block(0, 0, 200)], 1000);

    expect(pages).toHaveLength(1);
    expect(pages[0]?.usedHeight).toBe(200);
  });

  it('conserve plusieurs blocs sur une page', () => {
    const pages = paginateBlocks([block(0, 0, 300), block(1, 320, 300)], 1000);

    expect(pages).toHaveLength(1);
    expect(pages[0]?.usedHeight).toBe(620);
  });

  it('déplace un bloc qui ne tient plus', () => {
    const pages = paginateBlocks([block(0, 0, 700), block(1, 720, 400)], 1000);

    expect(pages).toHaveLength(2);
  });

  it('respecte un saut de page manuel', () => {
    const pages = paginateBlocks(
      [block(0, 0, 100), block(1, 100, 30, true), block(2, 130, 100)],
      1000,
    );

    expect(pages).toHaveLength(2);
  });

  it('respecte les sauts consécutifs', () => {
    const pages = paginateBlocks([block(0, 0, 30, true), block(1, 30, 30, true)], 1000);

    expect(pages).toHaveLength(3);
  });

  it('répartit un bloc trop grand', () => {
    const pages = paginateBlocks([block(0, 0, 2500)], 1000);

    expect(pages).toHaveLength(3);

    expect(pages.map((page) => page.usedHeight)).toEqual([1000, 1000, 500]);
  });

  it('ne perd aucune hauteur de bloc', () => {
    const pages = paginateBlocks([block(0, 0, 2500)], 1000);

    const total = pages
      .flatMap((page) => page.fragments)
      .reduce((sum, fragment) => sum + fragment.height, 0);

    expect(total).toBe(2500);
  });

  it('ne crée pas de page vide supplémentaire', () => {
    expect(paginateBlocks([block(0, 0, 1000)], 1000)).toHaveLength(1);
  });

  it('numérote les pages dans le bon ordre', () => {
    const pages = paginateBlocks([block(0, 0, 2500)], 1000);

    expect(pages.map((page) => page.number)).toEqual([1, 2, 3]);
  });

  it('refuse une hauteur de page invalide', () => {
    expect(() => paginateBlocks([], 0)).toThrow(RangeError);
  });

  it('refuse une mesure non finie', () => {
    expect(() => paginateBlocks([block(0, 0, Infinity)], 1000)).toThrow(RangeError);
  });
});
