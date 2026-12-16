import { describe, expect, it } from 'vitest';

import {
  colors,
  contrastRatio,
  MIN_TEXT_CONTRAST,
  themeVariables,
  USED_PAIRS,
  type ColorToken,
} from '../src/tokens.ts';

describe('Jetons Royal Midnight (L05.01 ; REQ-FUN-017.01, 018.01)', () => {
  it('palette du cahier des charges', () => {
    expect(colors).toEqual({
      background: '#101622',
      surface: '#1B2636',
      slate: '#26364C',
      accent: '#C9A66B',
      text: '#E9D6AD',
      paper: '#F4EFE5',
      success: '#70C89B',
      warning: '#E0B55E',
      error: '#E17D85',
    });
  });

  it('variables CSS : une par jeton, espacements 4 à 32 px, rayon 6 px', () => {
    const variables = themeVariables();

    expect(variables['--rs-color-accent']).toBe('#C9A66B');
    expect([1, 2, 3, 4, 5, 6].map((step) => variables[`--rs-space-${String(step)}`])).toEqual([
      '4px',
      '8px',
      '12px',
      '16px',
      '24px',
      '32px',
    ]);
    expect(variables['--rs-radius']).toBe('6px');
    expect(variables['--rs-font-manuscript']).not.toBe(variables['--rs-font-interface']);
  });
});

describe('Contraste du texte (L05.01 ; REQ-FUN-024.02)', () => {
  it.each(USED_PAIRS)('%s sur %s : au moins 4,5:1', (foreground, background) => {
    expect(contrastRatio(colors[foreground], colors[background])).toBeGreaterThanOrEqual(
      MIN_TEXT_CONTRAST,
    );
  });

  it('valeurs de référence du calcul WCAG', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });

  it('règle : le rouge d’erreur n’est jamais posé sur le fond ardoise (4,36:1)', () => {
    expect(contrastRatio(colors.error, colors.slate)).toBeLessThan(MIN_TEXT_CONTRAST);
    const forbidden: readonly ColorToken[] = ['error', 'slate'];
    expect(
      USED_PAIRS.some(
        ([foreground, background]) => foreground === forbidden[0] && background === forbidden[1],
      ),
    ).toBe(false);
  });
});
