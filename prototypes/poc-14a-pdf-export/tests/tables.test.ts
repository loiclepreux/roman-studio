/**
 * TBL-001 à TBL-016 : tableaux (ORA-011). Le validateur compare les
 * cellules en ordre de lecture (frontières de blocs, cellules vides) ;
 * les essais ajoutent l'ordre des lignes et des colonnes, la géométrie
 * et les limitations déclarées.
 */
import { describe, expect, it } from 'vitest';

import { restyle, single, type NativeBuilder } from '../fixtures/generators/pdf.ts';
import { mmToPt } from '../src/config.ts';
import { AREA, bodyLines, codesOf, expectConform, VARIANT_TIMEOUT, type Line } from './variants.ts';

type Cell = {
  paragraphs: string[];
  span?: number;
  merge?: 'restart' | 'continue';
  nested?: string[][];
};
const cell = (...paragraphs: string[]): Cell => ({ paragraphs });

const find = (lines: Line[], text: string): Line => {
  const line = lines.find((candidate) => candidate.text.includes(text));
  expect(line, text).toBeDefined();
  return line as Line;
};

/** Abscisse du premier glyphe de `text` (même ligne possible pour plusieurs cellules). */
const xOf = (lines: Line[], text: string): number => {
  const line = find(lines, text);
  return line.glyphs[line.text.indexOf(text)]?.x ?? Number.NaN;
};

const VARIANTS: [
  string,
  string,
  (b: NativeBuilder) => void,
  ((lines: Line[], codes: string[], pages: number) => void)?,
][] = [
  [
    'TBL-001',
    'tableau simple à deux colonnes',
    (b) => void b.table([[cell('Gauche'), cell('Droite')]]),
  ],
  [
    'TBL-002',
    'tableau à plusieurs lignes',
    (b) =>
      void b.table(
        Array.from({ length: 8 }, (_, row) => [
          cell(`L${String(row + 1)}A`),
          cell(`L${String(row + 1)}B`),
        ]),
      ),
  ],
  [
    'TBL-003',
    'cellule vide',
    (b) => void b.table([[cell('Pleine'), cell(), cell('Pleine aussi')]]),
  ],
  [
    'TBL-004',
    'cellule à plusieurs paragraphes',
    (b) =>
      void b.table([
        [cell('Premier paragraphe.', 'Deuxième paragraphe.', 'Troisième.'), cell('Seul')],
      ]),
  ],
  [
    'TBL-005',
    'cellule au texte long',
    (b) => void b.table([[cell(b.text.words(120)), cell('Court')]]),
  ],
  [
    'TBL-006',
    'cellule accentuée',
    (b) => void b.table([[cell('Éléphant, garçon, œuvre'), cell('À côté, naïve, Noël')]]),
  ],
  [
    'TBL-008',
    'ordre des lignes',
    (b) => void b.table([[cell('Rang un')], [cell('Rang deux')], [cell('Rang trois')]]),
    (lines) => {
      const [one, two, three] = ['Rang un', 'Rang deux', 'Rang trois'].map((text) =>
        find(lines, text),
      );
      expect(one?.y).toBeGreaterThan(two?.y ?? 0);
      expect(two?.y).toBeGreaterThan(three?.y ?? 0);
    },
  ],
  [
    'TBL-009',
    'ordre des colonnes',
    (b) => void b.table([[cell('Colonne1'), cell('Colonne2'), cell('Colonne3')]]),
    (lines) => {
      const [one, two, three] = ['Colonne1', 'Colonne2', 'Colonne3'].map((text) =>
        xOf(lines, text),
      );
      expect(one).toBeLessThan(two ?? 0);
      expect(two).toBeLessThan(three ?? 0);
    },
  ],
  [
    'TBL-010',
    'tableau sur plusieurs pages',
    (b) =>
      void b.table(
        Array.from({ length: 70 }, (_, row) => [
          cell(`Ligne ${String(row + 1)}`),
          cell(b.text.words(8)),
        ]),
      ),
    (_, __, pages) => expect(pages).toBeGreaterThanOrEqual(3),
  ],
  [
    'TBL-011',
    'tableau proche du bas de page',
    (b) => {
      for (let index = 0; index < 27; index += 1) b.paragraph(b.text.words(8));
      b.table([
        [cell('Bas A'), cell('Bas B')],
        [cell('Bas C'), cell('Bas D')],
      ]);
    },
  ],
  [
    'TBL-012',
    'tableau de largeur maximale compatible (6 colonnes)',
    (b) =>
      void b.table([
        Array.from({ length: 6 }, (_, column) =>
          cell(`Col ${String(column + 1)} ${b.text.words(3)}`),
        ),
      ]),
    (lines, codes) => {
      expect(codes).not.toContain('TABLE_COMPRESSED');
      for (const line of lines) expect(line.x1).toBeLessThanOrEqual(AREA.right + 1);
    },
  ],
  [
    'TBL-013',
    'tableau trop large (9 colonnes) : resserré et déclaré',
    (b) =>
      void b.table([
        Array.from({ length: 9 }, (_, column) => cell(`C${String(column + 1)} ${b.text.words(4)}`)),
      ]),
    (lines, codes) => {
      expect(codes).toContain('TABLE_COMPRESSED');
      for (const line of lines) expect(line.x1).toBeLessThanOrEqual(AREA.right + 1);
    },
  ],
  [
    'TBL-014',
    'ligne trop haute pour une page : tableau linéarisé et déclaré',
    (b) =>
      void b.table([
        [cell(b.text.words(900)), cell('Voisine courte')],
        [cell('Suite A'), cell('Suite B')],
      ]),
    (_, codes, pages) => {
      expect(codes).toContain('TABLE_LINEARIZED');
      expect(pages).toBeGreaterThanOrEqual(2);
    },
  ],
  [
    'TBL-015',
    'cellules fusionnées (colspan, rowspan) converties et déclarées',
    (b) =>
      void b.table([
        [
          { paragraphs: ['Fusion horizontale'], span: 2 },
          { paragraphs: ['Fusion verticale'], merge: 'restart' },
        ],
        [cell('Bas gauche'), cell('Bas milieu'), { paragraphs: [], merge: 'continue' }],
      ]),
    (lines, codes) => {
      expect(codes).toContain('TABLE_MERGED_CELLS');
      const wide = find(lines, 'Fusion horizontale');
      expect(wide.x0).toBeLessThan(AREA.left + mmToPt(5));
    },
  ],
  [
    'TBL-016',
    'tableau imbriqué aplati et déclaré',
    (b) =>
      void b.table([
        [{ paragraphs: ['Hôte'], nested: [['Imbriqué 1', 'Imbriqué 2']] }, cell('Voisine')],
      ]),
    (_, codes) => expect(codes).toContain('TABLE_NESTED_FLATTENED'),
  ],
];

describe('Tableaux', () => {
  for (const [rule, label, fill, check] of VARIANTS) {
    it(
      `${rule} : ${label}`,
      async () => {
        const result = await expectConform(
          single(rule, (b) => {
            b.paragraph('Avant le tableau.');
            fill(b);
            b.paragraph('Après le tableau.');
          }),
        );
        check?.(await bodyLines(result.bytes), codesOf(result), result.validation.pages);
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'TBL-007 : cellule contenant des styles',
    async () => {
      const document = single('TBL-007', (b) => {
        b.table([[cell('Cellule grasse'), cell('Cellule italique'), cell('Cellule soulignée')]]);
      });
      restyle(document, 'Cellule grasse', [{ type: 'bold' }]);
      restyle(document, 'Cellule italique', [{ type: 'italic' }]);
      restyle(document, 'Cellule soulignée', [{ type: 'underline' }]);
      const result = await expectConform(document);
      const lines = await bodyLines(result.bytes);
      expect(find(lines, 'Cellule grasse').glyphs.find((glyph) => glyph.u === 'C')?.bold).toBe(
        true,
      );
      expect(
        find(lines, 'Cellule italique')
          .glyphs.filter((glyph) => glyph.u.trim() !== '')
          .some((glyph) => glyph.italic),
      ).toBe(true);
    },
    VARIANT_TIMEOUT,
  );
});
