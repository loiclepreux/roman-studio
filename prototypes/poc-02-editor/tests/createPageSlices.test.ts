import { describe, expect, it } from 'vitest';

import { createPageSlices } from '../src/renderer/pagination/createPageSlices';

describe('createPageSlices', () => {
  it('conserve une page vide', () => {
    expect(createPageSlices(0, 1000, [], [])).toHaveLength(1);
  });

  it('répartit un document sur trois pages', () => {
    const pages = createPageSlices(2500, 1000, [], []);

    expect(pages.map((page) => page.height)).toEqual([1000, 1000, 500]);
  });

  it('évite de couper une ligne', () => {
    const pages = createPageSlices(1500, 1000, [{ top: 980, bottom: 1010 }], []);

    expect(pages[0]?.end).toBe(980);
    expect(pages[1]?.start).toBe(980);
  });

  it('respecte un saut manuel', () => {
    const pages = createPageSlices(800, 1000, [], [300]);

    expect(pages.map((page) => page.height)).toEqual([300, 500]);
  });

  it('respecte les sauts consécutifs', () => {
    expect(createPageSlices(800, 1000, [], [300, 300])).toHaveLength(3);
  });

  it('ne perd aucune portion du document', () => {
    const pages = createPageSlices(3500, 1000, [], [500, 2300]);

    expect(pages.reduce((sum, page) => sum + page.height, 0)).toBe(3500);
  });

  it('ne crée pas de page supplémentaire inutile', () => {
    expect(createPageSlices(1000, 1000, [], [])).toHaveLength(1);
  });

  it('refuse une hauteur invalide', () => {
    expect(() => createPageSlices(1000, 0, [], [])).toThrow(RangeError);
  });
});
