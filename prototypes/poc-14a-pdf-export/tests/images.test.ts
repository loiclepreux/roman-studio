/**
 * IMG-001 à IMG-015 : illustrations (ORA-012). PNG et JPEG incorporés
 * (comptés par le validateur), proportions conservées, zone imprimable
 * respectée ; ressources absentes, corrompues, trompeuses ou de format
 * non pris en charge omises et déclarées.
 */
import { describe, expect, it } from 'vitest';

import { picture, replaceImage, single, type NativeBuilder } from '../fixtures/generators/pdf.ts';
import { mmToPt, PAGE } from '../src/config.ts';
import { extractPage, openPdf, type Box } from '../src/extract.ts';
import { AREA, bodyLines, codesOf, expectConform, VARIANT_TIMEOUT } from './variants.ts';

async function imageBoxes(bytes: Uint8Array): Promise<(Box & { page: number })[]> {
  const doc = await openPdf(new Uint8Array(bytes));
  const boxes: (Box & { page: number })[] = [];
  for (let number = 1; number <= doc.numPages; number += 1)
    for (const box of (await extractPage(doc, number)).images) boxes.push({ ...box, page: number });
  await doc.destroy();
  return boxes;
}

const figure = (format: 'png' | 'jpeg', width: number, height: number) => (b: NativeBuilder) => {
  const anchor = b.paragraph('Paragraphe d’ancrage.');
  b.image(anchor, 0, format, width, height, 'Illustration fictive');
  b.paragraph('Paragraphe suivant.');
};

const SHAPES: [string, string, 'png' | 'jpeg', number, number][] = [
  ['IMG-001', 'PNG valide', 'png', 120, 80],
  ['IMG-002', 'JPEG valide', 'jpeg', 120, 80],
  ['IMG-004', 'image portrait', 'png', 60, 120],
  ['IMG-005', 'image paysage', 'jpeg', 160, 60],
  ['IMG-006', 'image carrée', 'png', 90, 90],
  ['IMG-007', 'image de grande largeur', 'png', 2400, 300],
  ['IMG-008', 'image de grande hauteur', 'jpeg', 300, 2400],
];

describe('Illustrations', () => {
  for (const [rule, label, format, width, height] of SHAPES) {
    it(
      `${rule} : ${label} (proportions conservées, zone imprimable)`,
      async () => {
        const result = await expectConform(single(rule, figure(format, width, height)));
        expect(result.validation.counts['images']).toBe(1);
        const [box] = await imageBoxes(result.bytes);
        expect(box).toBeDefined();
        const ratio = ((box?.x1 ?? 0) - (box?.x0 ?? 0)) / ((box?.y1 ?? 1) - (box?.y0 ?? 0));
        expect(Math.abs(ratio / (width / height) - 1)).toBeLessThan(0.02);
        expect(box?.x0).toBeGreaterThanOrEqual(AREA.left - 0.5);
        expect(box?.x1).toBeLessThanOrEqual(AREA.right + 0.5);
        expect(box?.y0).toBeGreaterThanOrEqual(mmToPt(PAGE.margins.bottom) - 0.5);
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'IMG-003 : PNG transparent',
    async () => {
      const document = single('IMG-003', figure('png', 100, 70));
      replaceImage(document, 0, picture('png', 100, 70, 3, { transparent: true }));
      const result = await expectConform(document);
      expect(result.validation.counts['images']).toBe(1);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'IMG-009 et IMG-010 : image proche du bas de page, images consécutives',
    async () => {
      const result = await expectConform(
        single('IMG-009', (b) => {
          for (let index = 0; index < 26; index += 1) b.paragraph(b.text.words(8));
          const anchor = b.paragraph('Ancre basse.');
          for (let index = 0; index < 4; index += 1)
            b.image(
              anchor,
              0,
              index % 2 === 0 ? 'png' : 'jpeg',
              200,
              120,
              `Image ${String(index + 1)}`,
            );
          b.paragraph('Fin.');
        }),
      );
      expect(result.validation.counts['images']).toBe(4);
      const boxes = await imageBoxes(result.bytes);
      for (const box of boxes)
        expect(box.y0).toBeGreaterThanOrEqual(mmToPt(PAGE.margins.bottom) - 0.5);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'IMG-011 : image avec légende (légende sous l’image, ordre conservé)',
    async () => {
      const result = await expectConform(
        single('IMG-011', (b) => {
          const anchor = b.paragraph('Texte avant la figure.');
          b.image(anchor, 0, 'png', 160, 100, 'Figure fictive');
          b.paragraph('Figure 1 — Légende fictive.', { textAlign: 'center' });
        }),
      );
      const [box] = await imageBoxes(result.bytes);
      const caption = (await bodyLines(result.bytes)).find((line) => line.text.includes('Légende'));
      expect(caption?.page).toBe(box?.page);
      expect(caption?.y).toBeLessThan(box?.y0 ?? 0);
    },
    VARIANT_TIMEOUT,
  );

  const OMITTED: [string, string, string, (document: ReturnType<typeof single>) => void][] = [
    [
      'IMG-012',
      'image manquante',
      'RESOURCE_MISSING',
      (document) => void document.files.splice(0, document.files.length),
    ],
    [
      'IMG-013',
      'image corrompue',
      'RESOURCE_CORRUPTED',
      (document) => {
        const bytes = picture('png', 80, 60, 4);
        bytes.fill(0, 60, bytes.length - 20);
        replaceImage(document, 0, bytes);
      },
    ],
    [
      'IMG-014',
      'extension trompeuse (PNG nommé .jpg)',
      'RESOURCE_EXTENSION_MISLEADING',
      (document) =>
        void replaceImage(document, 0, picture('png', 80, 60, 5), {
          extension: 'jpg',
          mime: 'image/jpeg',
        }),
    ],
  ];

  for (const [rule, label, code, damage] of OMITTED) {
    it(
      `${rule} : ${label} (omise et déclarée, texte intact)`,
      async () => {
        const document = single(rule, figure('png', 80, 60));
        damage(document);
        const result = await expectConform(document);
        expect(codesOf(result)).toContain(code);
        expect(result.validation.counts['images']).toBe(0);
        expect(
          result.analysis.report.resources.find((row) => row.status === 'omitted'),
        ).toBeDefined();
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'IMG-015 : formats graphiques supplémentaires (GIF, BMP, SVG) non exportés et déclarés',
    async () => {
      const result = await expectConform(
        single('IMG-015', (b) => {
          const anchor = b.paragraph('Ancre.');
          for (const format of ['gif', 'bmp', 'svg'] as const)
            b.image(anchor, 0, format, 40, 30, `Format ${format}`);
          b.image(anchor, 0, 'png', 40, 30, 'PNG conservé');
        }),
      );
      expect(codesOf(result).filter((code) => code === 'RESOURCE_FORMAT_NOT_EXPORTED').length).toBe(
        3,
      );
      expect(result.validation.counts['images']).toBe(1);
    },
    VARIANT_TIMEOUT,
  );
});
