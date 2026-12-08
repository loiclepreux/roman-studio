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
import type { Glyph } from '../src/extract.ts';
import { align, type Token, type ValidationFinding } from '../src/validate.ts';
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
