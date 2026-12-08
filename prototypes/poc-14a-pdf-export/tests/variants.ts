/**
 * Outils des familles de variantes : un document fictif par variante,
 * exporté puis contrôlé par le validateur indépendant.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { PDFArray, PDFDocument, PDFName } from 'pdf-lib';
import { expect } from 'vitest';

import type { NativeDocument } from '../fixtures/generators/pdf.ts';
import { analyzeCompatibility, type CompatibilityReport } from '../src/analyze.ts';
import { DEFAULT_LIMITS, mmToPt, PAGE, profileSchema, type ProfileInput } from '../src/config.ts';
import { extractPage, openPdf, type Glyph } from '../src/extract.ts';
import { exportedImageCount } from '../src/service.ts';
import { validatePdf, type ValidationResult } from '../src/validate.ts';
import { installNative, pdfText, produce, withBench, type Produced } from './helpers.ts';

export interface Checked extends Produced {
  text: string;
}

/** Options d'essai : dossier de polices substitué (FNT-001, FNT-007). */
export interface VariantOptions {
  fontDirectory?: string;
}

/** Exporte `document` et renvoie le résultat (validation comprise) et le texte extrait. */
export async function exportOf(
  document: NativeDocument,
  profile: ProfileInput = {},
  options: VariantOptions = {},
): Promise<Checked> {
  return withBench(async (bench) => {
    const source = installNative(bench, document);
    const produced = await produce(bench, source, profile, 'sortie.pdf', options);
    return { ...produced, text: await pdfText(produced.path) };
  });
}

/** Exportation attendue conforme : rapport autorisé, aucun écart du validateur. */
export async function expectConform(
  document: NativeDocument,
  profile: ProfileInput = {},
  options: VariantOptions = {},
): Promise<Checked> {
  const result = await exportOf(document, profile, options);
  expect(result.analysis.report.blockingReasons).toEqual([]);
  expect(
    result.validation.findings,
    JSON.stringify(result.validation.findings.slice(0, 3)),
  ).toEqual([]);
  expect(result.validation.valid).toBe(true);
  return result;
}

export function codesOf(result: Pick<Produced, 'analysis'>): string[] {
  return result.analysis.report.limitations.map((limitation) => limitation.code);
}

export const VARIANT_TIMEOUT = 120_000;

/** Analyse seule (aucune génération) : rapport de compatibilité. */
export async function analyzeOnly(
  document: NativeDocument,
  profile: ProfileInput = {},
  options: VariantOptions = {},
): Promise<CompatibilityReport> {
  return withBench(async (bench) => {
    const source = installNative(bench, document);
    const parsed = profileSchema.parse(profile);
    const analysis = await analyzeCompatibility({
      exportId: crypto.randomUUID(),
      source,
      profile: parsed,
      profileSha256: '0'.repeat(64),
      workspace: bench.workspace,
      limits: DEFAULT_LIMITS,
      destination: { name: 'sortie.pdf', exists: false, sha256: null },
      ...options,
    });
    return analysis.report;
  });
}

export interface Line {
  page: number;
  y: number;
  x0: number;
  x1: number;
  size: number;
  text: string;
  glyphs: Glyph[];
}

/** Lignes du corps (hors bandes d'en-tête et de pied), dans l'ordre de lecture. */
export async function bodyLines(bytes: Uint8Array): Promise<Line[]> {
  const doc = await openPdf(new Uint8Array(bytes));
  const pages = [];
  for (let number = 1; number <= doc.numPages; number += 1)
    pages.push(await extractPage(doc, number));
  await doc.destroy();
  const lines: Line[] = [];
  for (const page of pages) {
    let current: Line | null = null;
    for (const glyph of page.glyphs) {
      if (
        glyph.y >= page.height - mmToPt(PAGE.margins.top) ||
        glyph.y <= mmToPt(PAGE.margins.bottom)
      )
        continue;
      if (
        !current ||
        Math.abs(glyph.y - current.y) > 0.6 * glyph.size ||
        glyph.x < current.x1 - 1
      ) {
        current = {
          page: page.number,
          y: glyph.y,
          x0: glyph.x,
          x1: glyph.x + glyph.w,
          size: glyph.size,
          text: '',
          glyphs: [],
        };
        lines.push(current);
      }
      current.glyphs.push(glyph);
      current.text += glyph.u;
      current.size = Math.max(current.size, glyph.size);
      if (glyph.u.trim() !== '') current.x1 = Math.max(current.x1, glyph.x + glyph.w);
    }
  }
  return lines;
}

/** Bornes horizontales de la zone de texte (points). */
export const AREA = {
  left: mmToPt(PAGE.margins.left),
  right: mmToPt(PAGE.widthMm - PAGE.margins.right),
  center: mmToPt(PAGE.widthMm) / 2,
};

/**
 * Exporte `document`, altère le PDF produit (octets bruts ou objets
 * pdf-lib), puis le soumet de nouveau au validateur indépendant.
 */
export async function damageAndValidate(
  document: NativeDocument,
  damage: (bytes: Buffer) => Buffer | Promise<Buffer>,
  profile: ProfileInput = {},
): Promise<ValidationResult> {
  return withBench(async (bench) => {
    const source = installNative(bench, document);
    const produced = await produce(bench, source, profile);
    expect(produced.validation.valid).toBe(true);
    const path = join(bench.root, 'altere.pdf');
    writeFileSync(path, await damage(Buffer.from(produced.bytes)));
    return validatePdf({
      path,
      source,
      profile: produced.profile,
      report: produced.analysis.report,
      exportedImages: exportedImageCount(source, produced.analysis),
      limits: DEFAULT_LIMITS,
      confidential: [bench.root],
    });
  });
}

/** Mutation au niveau des objets PDF (pdf-lib), enregistrement en table de références classique. */
export function mutateAndValidate(
  document: NativeDocument,
  mutate: (pdf: PDFDocument) => void | Promise<void>,
  profile: ProfileInput = {},
): Promise<ValidationResult> {
  return damageAndValidate(
    document,
    async (bytes) => {
      const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
      await mutate(pdf);
      return Buffer.from(
        await pdf.save({
          useObjectStreams: false,
          updateFieldAppearances: false,
          addDefaultPage: false,
        }),
      );
    },
    profile,
  );
}

/** Ajoute au contenu de la page une copie décalée de son propre contenu. */
export function duplicateContent(
  pdf: PDFDocument,
  pageIndex: number,
  dx: number,
  dy: number,
): void {
  const page = pdf.getPage(pageIndex);
  const contents = page.node.get(PDFName.of('Contents'));
  const refs = contents instanceof PDFArray ? contents.asArray() : [contents];
  const open = pdf.context.register(
    pdf.context.stream(`q 1 0 0 1 ${String(dx)} ${String(dy)} cm\n`),
  );
  const close = pdf.context.register(pdf.context.stream('\nQ\n'));
  const before = pdf.context.register(pdf.context.stream('q\n'));
  page.node.set(
    PDFName.of('Contents'),
    pdf.context.obj([before, ...refs, close, open, ...refs, close]),
  );
}
