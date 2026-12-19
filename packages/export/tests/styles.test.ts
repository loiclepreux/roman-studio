import { analyzeDocument } from '@roman-studio/import';
import type { ManuscriptState } from '@roman-studio/writing';
import { beforeAll, describe, expect, it } from 'vitest';

import { buildDocx } from '../src/build.ts';
import { DEFAULT_STYLE, exportStyleSchema, type ExportStyle } from '../src/config.ts';
import { checkPdf } from '../src/pdf/check.ts';
import { expectedPdf } from '../src/pdf/expected.ts';
import { loadPdfFonts } from '../src/pdf/fonts.ts';
import { buildPdfHtml } from '../src/pdf/html.ts';
import { compareExport, inspectPackage } from '../src/validate.ts';
import { richNovel } from './fixtures/novel.ts';
import { pdfTextSizes } from './fixtures/pdfSizes.ts';
import { renderHtml } from './fixtures/renderPdf.ts';
import { unzip } from './fixtures/zip.ts';

/**
 * Styles d'exportation globaux (L09.03 ; CA-056.01) : un style sémantique
 * change tous les éléments qui le portent, en Word comme en PDF ; chaque
 * réglage passe la vérification indépendante.
 */

const STYLE: ExportStyle = {
  ...DEFAULT_STYLE,
  size: 11,
  lineSpacing: 2,
  chapterTitleSize: 24,
  sceneTitleSize: 14,
  chapterOnNewPage: false,
  pageNumbers: false,
  sceneSeparator: '#',
};

let state: ManuscriptState;
let images: ReturnType<typeof richNovel>['images'];

beforeAll(() => {
  ({ state, images } = richNovel());
});

describe('Réglages admis', () => {
  it('valeurs par défaut : le manuscrit A4', () => {
    expect(exportStyleSchema.parse(DEFAULT_STYLE)).toEqual(DEFAULT_STYLE);
    expect(DEFAULT_STYLE).toMatchObject({ size: 12, lineSpacing: 1.5, chapterTitleSize: 20 });
  });

  it('hors limites ou inconnus : refusés', () => {
    for (const wrong of [
      { size: 9 },
      { size: 15 },
      { chapterTitleSize: 29 },
      { sceneTitleSize: 11 },
      { lineSpacing: 1.3 },
      { sceneSeparator: '~~~' },
      { font: 'Arial' },
      { size: 12.5 },
    ]) {
      expect(exportStyleSchema.safeParse({ ...DEFAULT_STYLE, ...wrong }).success).toBe(false);
    }
    expect(exportStyleSchema.safeParse({ ...DEFAULT_STYLE, extra: 1 }).success).toBe(false);
  });
});

describe('Word (CA-056.01)', () => {
  it('titres de chapitre à 24 pt, scènes à 14 pt, texte 11 pt, interligne double', async () => {
    const parts = await unzip(
      await buildDocx({ title: 'Roman fictif', state, images, style: STYLE }),
    );
    const styles = parts.get('word/styles.xml')?.toString('utf8') ?? '';
    const document = parts.get('word/document.xml')?.toString('utf8') ?? '';

    expect(styles).toMatch(/w:styleId="Heading1"[\s\S]*?<w:sz w:val="48"\/>/u);
    expect(styles).toMatch(/w:styleId="Heading2"[\s\S]*?<w:sz w:val="28"\/>/u);
    expect(styles).toMatch(/<w:sz w:val="22"\/>/u);
    expect(styles).toMatch(/w:line="480"/u);
    // Les deux chapitres portent le même style : un seul réglage les change ensemble.
    expect(document.match(/<w:pStyle w:val="Heading1"\/>/gu)).toHaveLength(2);
    // Ni saut de page avant le second chapitre, ni numéros de page.
    expect(document).not.toContain('w:pageBreakBefore');
    expect([...parts.keys()].some((name) => /^word\/footer/u.test(name))).toBe(false);
  });

  it.each(['* * *', '#', '• • •'] as const)(
    'séparateur « %s » : document relu à l’identique par le validateur',
    async (sceneSeparator) => {
      const style = { ...STYLE, sceneSeparator };
      const bytes = await buildDocx({ title: 'Roman fictif', state, images, style });
      const analysis = await analyzeDocument(bytes);
      const read = { report: analysis.report, manuscript: analysis.manuscripts.final };

      expect(compareExport(state, read, style)).toEqual([]);
      expect(await inspectPackage(bytes)).toEqual([]);
    },
  );
});

describe('PDF (CA-056.01)', { timeout: 120_000 }, () => {
  const fonts = loadPdfFonts();

  const render = async (style: ExportStyle) =>
    renderHtml(buildPdfHtml({ title: 'Roman fictif', state, images, fonts, style }));

  it('titres de chapitre relus à 24 pt, sans numéros de page, chapitres à la suite', async () => {
    const pdf = await render(STYLE);
    const result = await checkPdf(pdf, {
      title: 'Roman fictif',
      texts: expectedPdf(state, STYLE).texts,
      pageNumbers: false,
    });
    const sizes = await pdfTextSizes(pdf);

    expect(result.problems).toEqual([]);
    expect(sizes.get('Le phare de l’île')).toBe(24);
    expect(sizes.get('Sans titre')).toBe(24);
    expect(sizes.get('Arrivée')).toBe(14);
    // Sans nouvelle page par chapitre, le roman tient sur moins de pages qu'avec.
    expect(result.pages).toBeLessThan(4);
  });

  it('séparateur « • • • » dessiné par Noto Serif, sans police de secours', async () => {
    const style = { ...DEFAULT_STYLE, sceneSeparator: '• • •' } as const;
    const result = await checkPdf(await render(style), {
      title: 'Roman fictif',
      texts: expectedPdf(state, style).texts,
      pageNumbers: true,
    });

    expect(result.problems).toEqual([]);
  });

  it('réglages différents de ceux du rendu : la vérification le voit', async () => {
    const pdf = await render(STYLE);
    const result = await checkPdf(pdf, {
      title: 'Roman fictif',
      texts: expectedPdf(state, DEFAULT_STYLE).texts,
      pageNumbers: true,
    });

    expect(result.problems).toContain('PAGE_NUMBERS');
    expect(result.problems).toContainEqual(expect.stringMatching(/^TEXT_MISMATCH/u));
  });
});

describe('Caractères dessinés par Noto Serif', () => {
  it('le rapport se fie aux dessins réels, pas aux plages annoncées', () => {
    const fonts = loadPdfFonts();

    // « ⁂ » est dans une plage annoncée par la feuille de style, mais sans dessin.
    expect(
      fonts.faces.some((face) =>
        face.ranges.some(([low, high]) => low <= 0x2042 && 0x2042 <= high),
      ),
    ).toBe(true);
    expect(fonts.covers(0x2042)).toBe(false);
    for (const separator of ['* * *', '#', '• • •']) {
      for (const character of separator) {
        expect(fonts.covers(character.codePointAt(0) ?? 0), separator).toBe(true);
      }
    }
  });
});
