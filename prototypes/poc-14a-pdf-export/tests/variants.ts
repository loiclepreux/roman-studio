/**
 * Outils des familles de variantes : un document fictif par variante,
 * exporté puis contrôlé par le validateur indépendant.
 */
import { expect } from 'vitest';

import type { NativeDocument } from '../fixtures/generators/pdf.ts';
import { analyzeCompatibility, type CompatibilityReport } from '../src/analyze.ts';
import { DEFAULT_LIMITS, mmToPt, PAGE, profileSchema, type ProfileInput } from '../src/config.ts';
import { extractPage, openPdf, type Glyph } from '../src/extract.ts';
import { installNative, pdfText, produce, withBench, type Produced } from './helpers.ts';

export interface Checked extends Produced {
  text: string;
}

/** Exporte `document` et renvoie le résultat (validation comprise) et le texte extrait. */
export async function exportOf(
  document: NativeDocument,
  profile: ProfileInput = {},
): Promise<Checked> {
  return withBench(async (bench) => {
    const source = installNative(bench, document);
    const produced = await produce(bench, source, profile);
    return { ...produced, text: await pdfText(produced.path) };
  });
}

/** Exportation attendue conforme : rapport autorisé, aucun écart du validateur. */
export async function expectConform(
  document: NativeDocument,
  profile: ProfileInput = {},
): Promise<Checked> {
  const result = await exportOf(document, profile);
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
