/**
 * STY-001 à STY-016 : styles et formatage (ORA-005, ORA-007). Les
 * marques sont contrôlées par le validateur (police grasse/italique,
 * filets de soulignement et de rature) ; alignements, retraits,
 * espacements, tailles et couleurs par la géométrie extraite.
 * Tolérance horizontale : règle G1 (0,75 pt) + TOL-003 (0,25 mm).
 */
import { describe, expect, it } from 'vitest';

import { single, type NativeBuilder } from '../fixtures/generators/pdf.ts';
import { mmToPt } from '../src/config.ts';
import type { ProfileInput } from '../src/config.ts';
import { AREA, bodyLines, codesOf, expectConform, VARIANT_TIMEOUT, type Line } from './variants.ts';

const TOLERANCE = 0.75 + mmToPt(0.25);
const MARK = 'Repère';

function long(builder: NativeBuilder): string {
  return `${MARK} ${builder.text.words(90)}`;
}

/** Lignes du paragraphe repéré (de la ligne commençant par le repère jusqu'au paragraphe suivant). */
async function paragraphLines(bytes: Uint8Array, count?: number): Promise<Line[]> {
  const lines = await bodyLines(bytes);
  const start = lines.findIndex((line) => line.text.trimStart().startsWith(MARK));
  expect(start).toBeGreaterThanOrEqual(0);
  return lines.slice(start, count === undefined ? undefined : start + count);
}

const MARKS: [string, string, Parameters<NativeBuilder['paragraph']>[0], (line: Line) => void][] = [
  [
    'STY-001',
    'gras',
    [`${MARK} `, { text: 'texte gras fictif', marks: [{ type: 'bold' }] }],
    (line) => expect(line.glyphs.some((glyph) => glyph.bold)).toBe(true),
  ],
  [
    'STY-002',
    'italique',
    [`${MARK} `, { text: 'texte italique fictif', marks: [{ type: 'italic' }] }],
    (line) => expect(line.glyphs.some((glyph) => glyph.italic)).toBe(true),
  ],
  [
    'STY-003',
    'soulignement',
    [`${MARK} `, { text: 'texte souligné fictif', marks: [{ type: 'underline' }] }],
    () => undefined,
  ],
  [
    'STY-004',
    'texte barré',
    [`${MARK} `, { text: 'texte barré fictif', marks: [{ type: 'strike' }] }],
    () => undefined,
  ],
  [
    'STY-005',
    'gras et italique combinés',
    [`${MARK} `, { text: 'gras italique', marks: [{ type: 'bold' }, { type: 'italic' }] }],
    (line) => expect(line.glyphs.some((glyph) => glyph.bold && glyph.italic)).toBe(true),
  ],
  [
    'STY-006',
    'combinaison de plusieurs styles',
    [
      `${MARK} `,
      {
        text: 'tous les styles',
        marks: [{ type: 'bold' }, { type: 'italic' }, { type: 'underline' }, { type: 'strike' }],
      },
      ' puis ',
      { text: 'exposant', marks: [{ type: 'superscript' }] },
    ],
    (line) => expect(line.glyphs.some((glyph) => glyph.bold && glyph.italic)).toBe(true),
  ],
];

describe('Styles et formatage', () => {
  for (const [rule, label, parts, check] of MARKS) {
    it(
      `${rule} : ${label}`,
      async () => {
        const result = await expectConform(single(rule, (b) => void b.paragraph(parts)));
        const [line] = await paragraphLines(result.bytes, 1);
        if (line) check(line);
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'STY-007 : alignement à gauche',
    async () => {
      const result = await expectConform(
        single('STY-007', (b) => void b.paragraph(long(b), { textAlign: 'left' })),
      );
      const lines = await paragraphLines(result.bytes);
      for (const line of lines.slice(1, 3))
        expect(Math.abs(line.x0 - AREA.left)).toBeLessThanOrEqual(TOLERANCE);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'STY-008 : alignement centré',
    async () => {
      const result = await expectConform(
        single('STY-008', (b) => void b.paragraph(long(b), { textAlign: 'center' })),
      );
      const lines = await paragraphLines(result.bytes);
      for (const line of lines.slice(1, 3))
        expect(Math.abs((line.x0 + line.x1) / 2 - AREA.center)).toBeLessThanOrEqual(
          2 * TOLERANCE + 3,
        );
    },
    VARIANT_TIMEOUT,
  );

  it(
    'STY-009 : alignement à droite',
    async () => {
      const result = await expectConform(
        single('STY-009', (b) => void b.paragraph(long(b), { textAlign: 'right' })),
      );
      const lines = await paragraphLines(result.bytes);
      for (const line of lines.slice(1, 3))
        expect(Math.abs(line.x1 - AREA.right)).toBeLessThanOrEqual(TOLERANCE + 3);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'STY-010 : texte justifié (toutes les lignes pleines sauf la dernière)',
    async () => {
      const result = await expectConform(
        single('STY-010', (b) => void b.paragraph(long(b), { textAlign: 'justify' })),
      );
      const lines = await paragraphLines(result.bytes);
      const full = lines.slice(0, 3);
      expect(full.length).toBe(3);
      for (const line of full)
        expect(Math.abs(line.x1 - AREA.right)).toBeLessThanOrEqual(TOLERANCE + 3);
    },
    VARIANT_TIMEOUT,
  );

  const PROFILED: [string, string, ProfileInput, (lines: Line[]) => void][] = [
    [
      'STY-011',
      'taille de police compatible (12 pt)',
      { bodySize: 12 },
      (lines) => expect(lines[0]?.size).toBeCloseTo(12, 1),
    ],
    [
      'STY-012',
      'couleur de texte compatible',
      { textColor: '#1A3C6E' },
      (lines) =>
        expect(
          lines[0]?.glyphs
            .filter((glyph) => glyph.u.trim() !== '')
            .every((glyph) => glyph.color === '#1a3c6e'),
        ).toBe(true),
    ],
    [
      'STY-014',
      'retrait de première ligne (8 mm)',
      { firstLineIndentMm: 8 },
      (lines) => {
        expect(Math.abs((lines[0]?.x0 ?? 0) - (AREA.left + mmToPt(8)))).toBeLessThanOrEqual(
          TOLERANCE,
        );
        expect(Math.abs((lines[1]?.x0 ?? 0) - AREA.left)).toBeLessThanOrEqual(TOLERANCE);
      },
    ],
    [
      'STY-015',
      'interligne personnalisé compatible (1,8)',
      { lineSpacing: 1.8 },
      (lines) => {
        const step = (lines[0]?.y ?? 0) - (lines[1]?.y ?? 0);
        expect(Math.abs(step - 11 * 1.8)).toBeLessThanOrEqual(0.5);
      },
    ],
  ];

  for (const [rule, label, profile, check] of PROFILED) {
    it(
      `${rule} : ${label}`,
      async () => {
        const result = await expectConform(
          single(rule, (b) => void b.paragraph(long(b))),
          profile,
        );
        check(await paragraphLines(result.bytes));
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'STY-013 : espacement entre paragraphes (6 pt)',
    async () => {
      const result = await expectConform(
        single('STY-013', (b) => {
          b.paragraph(`${MARK} ${b.text.words(4)}`);
          b.paragraph(`Suivant ${b.text.words(4)}`);
        }),
        { paragraphSpacingPt: 6 },
      );
      const [first, second] = await paragraphLines(result.bytes, 2);
      expect(Math.abs((first?.y ?? 0) - (second?.y ?? 0) - (11 * 1.4 + 6))).toBeLessThanOrEqual(
        0.5,
      );
    },
    VARIANT_TIMEOUT,
  );

  it(
    'STY-016 : style incompatible déclaré (couleur illisible ; les surlignages invalides sont refusés dès RS-DOC)',
    async () => {
      const result = await expectConform(
        single('STY-016', (b) => void b.paragraph(`${MARK} ${b.text.words(6)}`)),
        { textColor: '#F0F0F0' },
      );
      expect(codesOf(result)).toContain('STYLE_INCOMPATIBLE');
      // Couleur illisible remplacée par le noir ; aucune perte de texte.
      const [line] = await paragraphLines(result.bytes, 1);
      expect(
        line?.glyphs
          .filter((glyph) => glyph.u.trim() !== '')
          .every((glyph) => glyph.color === '#000000'),
      ).toBe(true);
    },
    VARIANT_TIMEOUT,
  );
});
