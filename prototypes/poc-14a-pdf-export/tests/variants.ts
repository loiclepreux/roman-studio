/**
 * Outils des familles de variantes : un document fictif par variante,
 * exporté puis contrôlé par le validateur indépendant.
 */
import { expect } from 'vitest';

import type { NativeDocument } from '../fixtures/generators/pdf.ts';
import { analyzeCompatibility, type CompatibilityReport } from '../src/analyze.ts';
import { DEFAULT_LIMITS, profileSchema, type ProfileInput } from '../src/config.ts';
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
