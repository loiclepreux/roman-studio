/**
 * Règle T8 (constatée sous Windows : émojis composés rendus par la police
 * de secours du système sans table ToUnicode). Un glyphe sans
 * correspondance Unicode n'est admis que pour une suite de graphèmes
 * entièrement déclarés sans glyphe Noto Serif dans le rapport ; il ne
 * peut jamais masquer un texte ordinaire ni compter plus de glyphes que
 * de caractères déclarés.
 */
import { inflateSync } from 'node:zlib';

import { PDFDict, PDFName, PDFRawStream, PDFRef, type PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';

import { single } from '../fixtures/generators/pdf.ts';
import type { ExpectedToken } from '../src/expected.ts';
import type { Glyph, PageContent } from '../src/extract.ts';
import { align, mainStream, type Token, type ValidationFinding } from '../src/validate.ts';
import { mutateAndValidate, VARIANT_TIMEOUT } from './variants.ts';

const char = (c: string): ExpectedToken => ({
  type: 'char',
  c,
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  highlight: null,
  generated: false,
  block: 0,
  rtl: false,
});
const GAP: Token = { kind: 'gap', page: 1 };
const glyph = (u: string, x: number): Token => ({
  kind: 'glyph',
  page: 1,
  glyph: { u, x, y: 100, w: 5, size: 11 } as Glyph,
});

function run(text: string, extracted: (string | Token)[], declared: number[]): ValidationFinding[] {
  const expected = [...text].map(char);
  const stream: Token[] = [
    { kind: 'line', page: 1 },
    ...extracted.map((u, index) => (typeof u === 'string' ? glyph(u, index * 6) : u)),
  ];
  const findings: ValidationFinding[] = [];
  align(expected, stream, findings, new Set(declared));
  return findings;
}

/** Réécrit la table ToUnicode des polices choisies : chaque glyphe vers U+0000 (non identifiable). */
function nullToUnicode(
  pdf: PDFDocument,
  target: (name: string) => boolean,
  keep: readonly string[] = [],
): void {
  for (const [, object] of pdf.context.enumerateIndirectObjects()) {
    if (!(object instanceof PDFDict) || object.get(PDFName.of('Type'))?.toString() !== '/Font')
      continue;
    if (!target(object.get(PDFName.of('BaseFont'))?.toString() ?? '')) continue;
    const reference = object.get(PDFName.of('ToUnicode'));
    const stream = reference ? pdf.context.lookup(reference) : undefined;
    if (!(stream instanceof PDFRawStream) || !(reference instanceof PDFRef)) continue;
    const cmap = inflateSync(Buffer.from(stream.contents)).toString('latin1');
    const hex = (value: string): number => Number.parseInt(value.slice(1, -1), 16);
    const nulled = cmap
      .replace(
        /beginbfchar([\s\S]*?)endbfchar/gu,
        (_, body: string) =>
          `beginbfchar${body.replace(/(<[0-9A-Fa-f]+>)\s*(<[0-9A-Fa-f]+>)/gu, (_m, code: string, target: string) => `${code} ${keep.includes(target.toUpperCase()) ? target : '<0000>'}`)}endbfchar`,
      )
      .replace(
        /beginbfrange([\s\S]*?)endbfrange/gu,
        (_, body: string) =>
          `beginbfrange${body.replace(/(<[0-9A-Fa-f]+>)\s*(<[0-9A-Fa-f]+>)\s*(?:<[0-9A-Fa-f]+>|\[[^\]]*\])/gu, (_m, low: string, high: string) => `${low} ${high} [${Array.from({ length: hex(high) - hex(low) + 1 }, () => '<0000>').join(' ')}]`)}endbfrange`,
      );
    pdf.context.assign(reference, pdf.context.flateStream(Buffer.from(nulled, 'latin1')));
  }
}

const FAMILY = '\u{1F469}\u200D\u{1F469}\u200D\u{1F467}';
const DECLARED = [0x1f469, 0x1f467];

describe('Règle T8 : glyphes sans correspondance Unicode', () => {
  it('admis pour un émoji composé déclaré (un ou plusieurs glyphes)', () => {
    expect(run(`a ${FAMILY} b`, ['a', ' ', '', ' ', 'b'], DECLARED)).toEqual([]);
    expect(
      run(`a ${FAMILY} b`, ['a', ' ', '\u0000', '\u0000', '\u0000', ' ', 'b'], DECLARED),
    ).toEqual([]);
  });

  it('cas Windows constatés : glyphes séparés par des écarts, glyphe identifié suivi d’un glyphe sans correspondance', () => {
    // Famille : trois glyphes sans correspondance séparés par de petits écarts, puis la virgule.
    expect(
      run(`a ${FAMILY}, b`, ['a', ' ', '', GAP, '', GAP, '', ',', ' ', 'b'], DECLARED),
    ).toEqual([]);
    // Drapeau arc-en-ciel : 🏳 identifié puis 🌈 sans correspondance ; pouce et teinte.
    const flag = '\u{1F3F3}\uFE0F\u200D\u{1F308}';
    const thumb = '\u{1F44D}\u{1F3FD}';
    const declared = [...DECLARED, 0x1f3f3, 0x1f308, 0x1f44d, 0x1f3fd];
    expect(
      run(
        `${FAMILY} ${flag} ${thumb}.`,
        ['', '', '', ' ', '\u{1F3F3}', '', ' ', '\u{1F44D}', '', '.'],
        declared,
      ),
    ).toEqual([]);
    // Glyphe identifié hors de l'ordre attendu : refusé.
    expect(
      run(`${flag} ${thumb}.`, ['\u{1F44D}', '', ' ', '\u{1F3F3}', '', '.'], declared),
    ).not.toEqual([]);
  });

  it('relevé Windows exact (UNI-018) : famille en 3 glyphes, le 3ᵉ de chasse nulle placé en arrière', () => {
    // Abscisses et chasses relevées par scripts/dump-glyphs.ts sur le poste de référence.
    const rows: [string, number, number][] = [
      ['F', 56.92, 6.49],
      ['a', 62.97, 6.19],
      ['m', 69.16, 10.39],
      ['i', 79.55, 3.52],
      ['l', 83.06, 3.41],
      ['l', 86.47, 3.41],
      ['e', 89.88, 5.88],
      [' ', 95.76, 2.86],
      ['', 100.9, 4.52],
      ['', 106.16, 5.8],
      ['', 103.45, 0],
      [',', 112.4, 2.75],
      [' ', 115.15, 2.86],
      ['d', 118.01, 6.75],
      ['r', 124.76, 5.18],
      ['a', 129.72, 6.19],
      ['p', 135.91, 6.75],
      ['e', 142.66, 5.88],
      ['a', 148.54, 6.19],
      ['u', 154.73, 6.98],
      [' ', 161.71, 2.86],
      ['\u{1F3F3}\uFE0F\u200D\u{1F308}', 164.57, 15.1],
      [',', 179.67, 2.75],
      [' ', 182.41, 2.86],
      ['p', 185.27, 6.75],
      ['o', 192.02, 6.34],
      ['u', 198.37, 6.98],
      ['c', 205.35, 5.41],
      ['e', 210.76, 5.88],
      [' ', 216.64, 2.86],
      ['\u{1F44D}\u{1F3FD}', 219.5, 15.1],
      ['.', 234.6, 2.75],
    ];
    const page = {
      number: 1,
      width: 419.53,
      height: 595.28,
      rotate: 0,
      glyphs: rows.map(([u, x, w]) => ({ u, x, y: 500, w, size: 11 }) as Glyph),
      rects: [],
      images: [],
    } as unknown as PageContent;
    const { tokens } = mainStream([page], { top: 51, bottom: 57, lineSpacing: 1.4 });
    const text = `Famille ${FAMILY}, drapeau \u{1F3F3}\uFE0F\u200D\u{1F308}, pouce \u{1F44D}\u{1F3FD}.`;
    const findings: ValidationFinding[] = [];
    const counts = { unmapped: 0 };
    align(
      [...text].map(char),
      tokens,
      findings,
      new Set([...DECLARED, 0x1f3f3, 0x1f308, 0x1f44d, 0x1f3fd]),
      counts,
    );
    expect(findings).toEqual([]);
    expect(counts.unmapped).toBe(3);
    // Sans déclaration dans le rapport, le même relevé reste refusé.
    const refused: ValidationFinding[] = [];
    align([...text].map(char), tokens, refused, new Set());
    expect(refused).not.toEqual([]);
  });

  it('refusé si les caractères ne sont pas déclarés dans le rapport', () => {
    expect(run(`a ${FAMILY} b`, ['a', ' ', '', ' ', 'b'], [])).not.toEqual([]);
  });

  it('refusé pour un texte ordinaire (aucune perte masquée)', () => {
    expect(run('abc', ['a', '', 'c'], DECLARED)).not.toEqual([]);
  });

  it('refusé si les glyphes sans correspondance dépassent les caractères déclarés', () => {
    expect(
      run(`a ${FAMILY} b`, ['a', ' ', '', '', '', '', '', '', ' ', 'b'], DECLARED),
    ).not.toEqual([]);
  });

  it(
    'reproduction : glyphes de la police de secours sans correspondance (cas Windows) admis, Noto Serif refusée',
    async () => {
      const document = () =>
        single(
          'UNI-018',
          (b) =>
            void b.paragraph(
              `Famille ${FAMILY}, drapeau \u{1F3F3}\uFE0F\u200D\u{1F308}, pouce \u{1F44D}\u{1F3FD} fin.`,
            ),
        );
      const fallback = await mutateAndValidate(document(), (pdf) =>
        // Comme sous Windows : 🏳 et 👍 identifiés, les autres glyphes d'émojis non.
        nullToUnicode(pdf, (name) => !/NotoSerif/u.test(name), ['<D83CDFF3>', '<D83DDC4D>']),
      );
      expect(fallback.findings, JSON.stringify(fallback.findings)).toEqual([]);
      expect(fallback.counts.unmappedGlyphs).toBeGreaterThan(0);
      const noto = await mutateAndValidate(document(), (pdf) =>
        nullToUnicode(pdf, (name) => /NotoSerif/u.test(name)),
      );
      expect(noto.valid).toBe(false);
    },
    VARIANT_TIMEOUT,
  );
});
