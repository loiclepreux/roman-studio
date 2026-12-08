/**
 * PAG-001 à PAG-024 : pagination (ORA-008), en-têtes, pieds de page et
 * numérotation. Le validateur contrôle l'ordre, les sauts imposés, la
 * zone imprimable, les bandes d'en-tête et de pied et les pages
 * blanches ; les essais ajoutent des contrôles géométriques ciblés et
 * deux mutations (page blanche insérée, contenu superposé).
 */
import { describe, expect, it } from 'vitest';

import { prose, single, type NativeBuilder } from '../fixtures/generators/pdf.ts';
import { mmToPt, PAGE } from '../src/config.ts';
import type { ProfileInput } from '../src/config.ts';
import {
  AREA,
  bodyLines,
  duplicateContent,
  expectConform,
  mutateAndValidate,
  VARIANT_TIMEOUT,
  type Line,
} from './variants.ts';

const TOLERANCE = 0.75 + mmToPt(0.25);
const INDENT = AREA.left + mmToPt(5);

const byPage = (lines: Line[]): Map<number, Line[]> => {
  const pages = new Map<number, Line[]>();
  for (const line of lines) pages.set(line.page, [...(pages.get(line.page) ?? []), line]);
  return pages;
};

/** Le titre repéré n'est jamais la dernière ligne de sa page. */
function notLastOnPage(lines: Line[], title: string): void {
  const index = lines.findIndex((line) => line.text.trim() === title);
  expect(index).toBeGreaterThanOrEqual(0);
  const line = lines[index] as Line;
  expect(lines[index + 1]?.page).toBe(line.page);
}

/** Paragraphes alternant les longueurs pour placer `title` près du bas de page. */
function fillThen(builder: NativeBuilder, lines: number, add: (b: NativeBuilder) => void): void {
  // Une page A5 contient environ 30 lignes de corps (11 pt × 1,4).
  for (let index = 0; index < lines; index += 1) builder.paragraph(builder.text.words(8));
  add(builder);
  prose(builder, 200, 50);
}

const SIMPLE: [
  string,
  string,
  (b: NativeBuilder) => void,
  ProfileInput?,
  ((lines: Line[], pages: number) => void)?,
][] = [
  [
    'PAG-001',
    'paragraphe partagé entre deux pages',
    (b) => fillThen(b, 26, (x) => void x.paragraph(x.text.words(120))),
    {},
    (_, pages) => expect(pages).toBeGreaterThanOrEqual(2),
  ],
  [
    'PAG-002',
    'mot exceptionnellement long',
    (b) => void b.paragraph(`Début ${'anticonstitutionnellement'.repeat(12)} fin.`),
  ],
  ['PAG-004', 'paragraphe occupant environ une page', (b) => void b.paragraph(b.text.words(330))],
  [
    'PAG-005',
    'paragraphe occupant plusieurs pages',
    (b) => void b.paragraph(b.text.words(1400)),
    {},
    (_, pages) => expect(pages).toBeGreaterThanOrEqual(4),
  ],
  [
    'PAG-006',
    'saut de page explicite',
    (b) => {
      b.paragraph('Avant le saut.');
      b.pageBreak();
      b.paragraph('Après le saut.');
    },
    {},
    (_, pages) => expect(pages).toBe(2),
  ],
  [
    'PAG-007',
    'sauts de page consécutifs (page blanche attendue)',
    (b) => {
      b.paragraph('Avant les sauts.');
      b.pageBreak();
      b.pageBreak();
      b.paragraph('Après les sauts.');
    },
    {},
    (_, pages) => expect(pages).toBe(3),
  ],
  [
    'PAG-010',
    'chapitre très court',
    (b) => {
      b.paragraph('Court.');
      b.chapter('Deuxième');
      b.paragraph('Suite.');
    },
  ],
  [
    'PAG-011',
    'chapitre très long',
    (b) => void prose(b, 9000, 90),
    {},
    (_, pages) => expect(pages).toBeGreaterThan(25),
  ],
  [
    'PAG-012',
    'séparateur de scène en fin de page',
    (b) => fillThen(b, 29, (x) => void x.newScene()),
  ],
  ['PAG-014', 'dernière ligne proche de la marge basse', (b) => void prose(b, 2000, 37)],
  [
    'PAG-015',
    'premier caractère contre la marge gauche',
    (b) => void b.paragraph(b.text.words(60), { textAlign: 'left' }),
    { firstLineIndentMm: 0 },
    (lines) => expect(Math.abs((lines[1]?.x0 ?? 0) - AREA.left)).toBeLessThanOrEqual(TOLERANCE),
  ],
  [
    'PAG-016',
    'dernier caractère contre la marge droite',
    (b) => void b.paragraph(b.text.words(60), { textAlign: 'right' }),
    {},
    (lines) => {
      for (const line of lines.slice(1))
        expect(line.x1).toBeLessThanOrEqual(AREA.right + TOLERANCE);
      expect(Math.abs((lines[1]?.x1 ?? 0) - AREA.right)).toBeLessThanOrEqual(TOLERANCE + 3);
    },
  ],
  [
    'PAG-017',
    'illustration proche du bas de page',
    (b) =>
      fillThen(
        b,
        25,
        (x) =>
          void x.image(x.paragraph('Ancre.'), 0, 'png', 300, 200, 'Illustration fictive basse'),
      ),
  ],
  [
    'PAG-018',
    'tableau partagé entre plusieurs pages',
    (b) =>
      void b.table(
        Array.from({ length: 60 }, (_, row) => [
          { paragraphs: [`Ligne ${String(row + 1)}`] },
          { paragraphs: [b.text.words(6)] },
        ]),
      ),
    {},
    (_, pages) => expect(pages).toBeGreaterThanOrEqual(2),
  ],
];

describe('Pagination', () => {
  for (const [rule, label, fill, profile, check] of SIMPLE) {
    it(
      `${rule} : ${label}`,
      async () => {
        const result = await expectConform(single(rule, fill), profile ?? {});
        check?.(await bodyLines(result.bytes), result.validation.pages);
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'PAG-003 et PAG-013 : titre et sous-titre jamais isolés en bas de page',
    async () => {
      for (const filler of [27, 28, 29, 30]) {
        const result = await expectConform(
          single('PAG-003', (b) =>
            fillThen(b, filler, (x) => {
              x.heading(2, 'Sous-titre repère');
              x.paragraph(x.text.words(40));
              for (let index = 0; index < filler; index += 1) x.paragraph(x.text.words(8));
              x.chapter('Titre repère');
            }),
          ),
          { chapterNewPage: false },
        );
        const lines = await bodyLines(result.bytes);
        notLastOnPage(lines, 'Sous-titre repère');
        notLastOnPage(lines, 'Titre repère');
      }
    },
    VARIANT_TIMEOUT,
  );

  it(
    'PAG-008 et PAG-009 : chapitre sur nouvelle page, chapitre vide',
    async () => {
      const result = await expectConform(
        single('PAG-008', (b) => {
          b.paragraph(b.text.words(20));
          b.chapter('Chapitre vide');
          b.chapter('Troisième chapitre');
          b.paragraph(b.text.words(20));
        }),
      );
      const lines = await bodyLines(result.bytes);
      for (const title of ['Chapitre vide', 'Troisième chapitre']) {
        const index = lines.findIndex((line) => line.text.trim() === title);
        expect(lines[index - 1]?.page).not.toBe(lines[index]?.page);
      }
      expect(result.validation.pages).toBe(3);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'PAG-019 à PAG-021 : numérotation continue, en-tête et pied sur chaque page',
    async () => {
      const header = 'Titre courant fictif';
      const result = await expectConform(
        single('PAG-019', (b) => void prose(b, 2500, 60)),
        { header },
      );
      const { openPdf, extractPage } = await import('../src/extract.ts');
      const doc = await openPdf(new Uint8Array(result.bytes));
      expect(doc.numPages).toBeGreaterThan(5);
      for (let number = 1; number <= doc.numPages; number += 1) {
        const page = await extractPage(doc, number);
        const top = page.glyphs
          .filter((glyph) => glyph.y >= page.height - mmToPt(PAGE.margins.top))
          .map((glyph) => glyph.u);
        const bottom = page.glyphs
          .filter((glyph) => glyph.y <= mmToPt(PAGE.margins.bottom))
          .map((glyph) => glyph.u);
        expect(top.join('')).toBe(header);
        expect(bottom.join('')).toBe(String(number));
      }
      await doc.destroy();
    },
    VARIANT_TIMEOUT,
  );

  it(
    'PAG-022 : page blanche involontaire détectée',
    async () => {
      const validation = await mutateAndValidate(
        single('PAG-022', (b) => void prose(b, 600, 60)),
        (pdf) => void pdf.insertPage(1, [mmToPt(PAGE.widthMm), mmToPt(PAGE.heightMm)]),
      );
      expect(validation.valid).toBe(false);
      expect(validation.findings.map((finding) => finding.code)).toContain('PAG-022');
    },
    VARIANT_TIMEOUT,
  );

  it(
    'PAG-023 : chevauchement détecté (contenu dupliqué décalé de 3 pt)',
    async () => {
      const validation = await mutateAndValidate(
        single('PAG-023', (b) => void prose(b, 200, 50)),
        (pdf) => duplicateContent(pdf, 0, 0, 3),
      );
      expect(validation.valid).toBe(false);
      expect(validation.findings.map((finding) => finding.code)).toContain('PAG-023');
    },
    VARIANT_TIMEOUT,
  );

  it(
    'PAG-024 : veuves et orphelines (au moins deux lignes de chaque côté)',
    async () => {
      const result = await expectConform(
        single('PAG-024', (b) => {
          for (let index = 0; index < 80; index += 1)
            b.paragraph(b.text.words(25 + ((index * 7) % 40)));
        }),
      );
      const pages = byPage(await bodyLines(result.bytes));
      let checked = 0;
      for (const [number, lines] of pages) {
        const next = pages.get(number + 1);
        if (!next) continue;
        const last = lines.at(-1) as Line;
        const first = next[0] as Line;
        // Orpheline : première ligne d'un paragraphe (retrait) seule en bas de page.
        expect(Math.abs(last.x0 - INDENT) > TOLERANCE, `orpheline page ${String(number)}`).toBe(
          true,
        );
        // Veuve : dernière ligne (courte) d'un paragraphe seule en haut de page.
        const firstIsContinuation = Math.abs(first.x0 - INDENT) > TOLERANCE;
        const nextStartsParagraph = Math.abs((next[1]?.x0 ?? INDENT) - INDENT) <= TOLERANCE;
        expect(firstIsContinuation && nextStartsParagraph, `veuve page ${String(number + 1)}`).toBe(
          false,
        );
        checked += 1;
      }
      expect(checked).toBeGreaterThan(5);
    },
    VARIANT_TIMEOUT,
  );
});
