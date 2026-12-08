/**
 * FNT-001 à FNT-015 : polices et glyphes (ORA-009). Police principale
 * Noto Serif (OFL), variantes, police de secours déclarée, police
 * complémentaire contrôlée (licence d'incorporation, intégrité),
 * sous-ensembles incorporés et correspondances Unicode.
 */
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { PDFDict, PDFDocument, PDFName, StandardFonts } from 'pdf-lib';
import { afterAll, describe, expect, it } from 'vitest';

import { single, type NativeBuilder } from '../fixtures/generators/pdf.ts';
import {
  analyzeOnly,
  bodyLines,
  codesOf,
  expectConform,
  mutateAndValidate,
  VARIANT_TIMEOUT,
} from './variants.ts';

const require = createRequire(import.meta.url);
const NOTO = dirname(require.resolve('@fontsource/noto-serif/400.css'));
const LIBERATION = join(
  dirname(require.resolve('pdfjs-dist/package.json')),
  'standard_fonts',
  'LiberationSans-Regular.ttf',
);
const scratch = mkdtempSync(join(tmpdir(), 'rs-poc14a-polices-'));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

/** Copie du paquet de polices sans les feuilles de style `without`. */
function fontDirectory(name: string, without: string[]): string {
  const directory = join(scratch, name);
  mkdirSync(directory, { recursive: true });
  cpSync(join(NOTO, 'files'), join(directory, 'files'), { recursive: true });
  for (const css of ['400.css', '700.css', '400-italic.css', '700-italic.css'])
    if (!without.includes(css)) cpSync(join(NOTO, css), join(directory, css));
  return directory;
}

/** Police TrueType dont le champ OS/2 fsType vaut `fsType` (0x0002 : incorporation restreinte). */
function withFsType(fsType: number): string {
  const bytes = Buffer.from(readFileSync(LIBERATION));
  const tables = bytes.readUInt16BE(4);
  for (let index = 0; index < tables; index += 1) {
    const record = 12 + index * 16;
    if (bytes.toString('latin1', record, record + 4) === 'OS/2')
      bytes.writeUInt16BE(fsType, bytes.readUInt32BE(record + 8) + 8);
  }
  const path = join(scratch, `restreinte-${String(fsType)}.ttf`);
  writeFileSync(path, bytes);
  return path;
}

const styled = (b: NativeBuilder): void =>
  void b.paragraph([
    'Romain ',
    { text: 'gras', marks: [{ type: 'bold' }] },
    ' ',
    { text: 'italique', marks: [{ type: 'italic' }] },
    ' ',
    { text: 'gras italique', marks: [{ type: 'bold' }, { type: 'italic' }] },
  ]);

describe('Polices et glyphes', () => {
  it('FNT-001 : police principale indisponible (exportation bloquée)', async () => {
    const report = await analyzeOnly(
      single('FNT-001', styled),
      {},
      { fontDirectory: join(scratch, 'absent') },
    );
    expect(report.exportAllowed).toBe(false);
    expect(report.blockingReasons).toContain('FONT_MISSING');
  });

  it('FNT-002 et FNT-009 : glyphe manquant, substitution non autorisée (bloquée, points de code seuls)', async () => {
    const report = await analyzeOnly(
      single('FNT-002', (b) => void b.paragraph('Clé de sol 𝄞 et hébreu שלום.')),
      { allowFallbackFonts: false },
    );
    expect(report.exportAllowed).toBe(false);
    expect(report.blockingReasons).toContain('GLYPH_MISSING');
    expect(report.uncoveredCharacters).toContain('U+1D11E');
    // Le rapport ne contient jamais le texte lui-même.
    expect(JSON.stringify(report)).not.toContain('𝄞');
  });

  it(
    'FNT-003 à FNT-006 et FNT-010 : Noto Serif et ses variantes incorporées',
    async () => {
      const result = await expectConform(single('FNT-003', styled));
      const fonts = result.validation.counts['fonts'] as string[];
      for (const name of [
        'NotoSerif-Regular',
        'NotoSerif-Bold',
        'NotoSerif-Italic',
        'NotoSerif-BoldItalic',
      ])
        expect(fonts, name).toContain(name);
      const lines = await bodyLines(result.bytes);
      expect(lines.flatMap((line) => line.glyphs).every((glyph) => glyph.embedded)).toBe(true);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'FNT-007 : variante manquante déclarée, rendu synthétisé accepté',
    async () => {
      const directory = fontDirectory('sans-gras-italique', ['700-italic.css']);
      const result = await expectConform(
        single('FNT-007', styled),
        {},
        { fontDirectory: directory },
      );
      const variants = result.analysis.report.limitations.filter(
        (item) => item.code === 'FONT_VARIANT_MISSING',
      );
      expect(variants.map((item) => item.location.item)).toEqual(['700-italic']);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'FNT-008 : police de secours autorisée et déclarée',
    async () => {
      const result = await expectConform(
        single('FNT-008', (b) => void b.paragraph('Clé de sol 𝄞, émoji 😀.')),
      );
      expect(codesOf(result)).toContain('GLYPH_FALLBACK');
      expect(result.analysis.report.uncoveredCharacters).toEqual(
        expect.arrayContaining(['U+1D11E', 'U+1F600']),
      );
    },
    VARIANT_TIMEOUT,
  );

  it(
    'FNT-009 : police non déclarée détectée par le validateur',
    async () => {
      // Le rapport ne déclare aucune substitution ; une police étrangère est ajoutée au PDF.
      const validation = await mutateAndValidate(
        single('FNT-009', (b) => void b.paragraph('Texte fictif.')),
        async (pdf) => {
          const font = await pdf.embedFont(StandardFonts.Helvetica);
          const page = pdf.getPage(0);
          page.drawText('Ajout', { x: 60, y: 300, size: 11, font });
        },
      );
      expect(validation.valid).toBe(false);
      expect(validation.findings.map((finding) => finding.code)).toEqual(
        expect.arrayContaining(['FNT-009']),
      );
    },
    VARIANT_TIMEOUT,
  );

  it('FNT-011 : police à incorporation restreinte refusée', async () => {
    const report = await analyzeOnly(single('FNT-011', styled), { extraFont: withFsType(0x0002) });
    expect(report.exportAllowed).toBe(false);
    expect(report.blockingReasons).toContain('FONT_RESTRICTED');
    // Contrôle : la même police autorisée à l'incorporation est acceptée.
    const allowed = await analyzeOnly(single('FNT-011', styled), { extraFont: withFsType(0) });
    expect(allowed.blockingReasons).toEqual([]);
  });

  it('FNT-012 : police corrompue (tronquée) refusée', async () => {
    const path = join(scratch, 'tronquee.ttf');
    writeFileSync(path, readFileSync(LIBERATION).subarray(0, 600));
    const report = await analyzeOnly(single('FNT-012', styled), { extraFont: path });
    expect(report.exportAllowed).toBe(false);
    expect(report.blockingReasons).toContain('FONT_INVALID');
  });

  it('FNT-013 : fichier de police invalide refusé', async () => {
    const path = join(scratch, 'faux.ttf');
    writeFileSync(path, 'ceci n’est pas une police');
    const report = await analyzeOnly(single('FNT-013', styled), { extraFont: path });
    expect(report.exportAllowed).toBe(false);
    expect(report.blockingReasons).toContain('FONT_INVALID');
  });

  it(
    'FNT-014 et FNT-015 : sous-ensembles incorporés avec table ToUnicode',
    async () => {
      const result = await expectConform(single('FNT-014', styled));
      const pdf = await PDFDocument.load(result.bytes, { updateMetadata: false });
      let fonts = 0;
      for (const [, object] of pdf.context.enumerateIndirectObjects()) {
        if (!(object instanceof PDFDict) || object.get(PDFName.of('Type'))?.toString() !== '/Font')
          continue;
        const subtype = object.get(PDFName.of('Subtype'))?.toString();
        if (subtype === '/CIDFontType2' || subtype === '/CIDFontType0') continue;
        fonts += 1;
        expect(object.get(PDFName.of('BaseFont'))?.toString()).toMatch(/^\/[A-Z]{6}\+/u);
        expect(object.get(PDFName.of('ToUnicode'))).toBeDefined();
      }
      expect(fonts).toBeGreaterThanOrEqual(4);
    },
    VARIANT_TIMEOUT,
  );
});
