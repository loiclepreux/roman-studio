/**
 * Outils d'essai POC-14A : banc isolé, ressources natives, chaîne
 * analyse → génération → validation sans service.
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import type { NativeDocument } from '../../poc-01b-docx-export/fixtures/generators/native.ts';
import { validateSource, type ValidatedSource } from '../../poc-01b-docx-export/src/source.ts';
import { analyzeCompatibility, type Analysis } from '../src/analyze.ts';
import {
  DEFAULT_LIMITS,
  profileSchema,
  type ExportProfile,
  type ProfileInput,
} from '../src/config.ts';
import { generatePdf } from '../src/engine.ts';
import type { RenderReport } from '../src/render.ts';
import { validatePdf, type ValidationResult } from '../src/validate.ts';
import { exportedImageCount } from '../src/service.ts';

export interface Bench {
  root: string;
  workspace: string;
}

export async function withBench<T>(operation: (bench: Bench) => Promise<T>): Promise<T> {
  const root = mkdtempSync(join(tmpdir(), 'rs-poc14a-'));
  const workspace = join(root, 'workspace');
  mkdirSync(workspace, { recursive: true });
  try {
    return await operation({ root, workspace });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

export function sourceLimits(): Parameters<typeof validateSource>[1] {
  return {
    ...DEFAULT_LIMITS,
    maxXmlBytes: 0,
    maxDocxBytes: 0,
    maxUncompressedBytes: 0,
  } as unknown as Parameters<typeof validateSource>[1];
}

export function installNative(bench: Bench, document: NativeDocument): ValidatedSource {
  for (const file of document.files) {
    const path = join(bench.workspace, file.path);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file.bytes);
  }
  return validateSource(JSON.parse(JSON.stringify(document.source)), sourceLimits());
}

export interface Produced {
  profile: ExportProfile;
  analysis: Analysis;
  path: string;
  bytes: Buffer;
  validation: ValidationResult;
  render: RenderReport;
}

export async function produce(
  bench: Bench,
  source: ValidatedSource,
  profileInput: ProfileInput = {},
  name = 'sortie.pdf',
  options: { fontDirectory?: string } = {},
): Promise<Produced> {
  const profile = profileSchema.parse(profileInput);
  const analysis = await analyzeCompatibility({
    exportId: crypto.randomUUID(),
    source,
    profile,
    profileSha256: '0'.repeat(64),
    workspace: bench.workspace,
    limits: DEFAULT_LIMITS,
    destination: { name, exists: false, sha256: null },
    ...options,
  });
  const work = mkdtempSync(join(bench.root, 'travail-'));
  const generated = await generatePdf({
    source,
    profile,
    images: analysis.images,
    fonts: analysis.fonts,
    limits: DEFAULT_LIMITS,
    workDirectory: work,
  });
  const path = join(bench.root, name);
  writeFileSync(path, generated.bytes);
  const validation = await validatePdf({
    path,
    source,
    profile,
    report: analysis.report,
    exportedImages: exportedImageCount(source, analysis),
    limits: DEFAULT_LIMITS,
    confidential: [bench.root],
  });
  return { profile, analysis, path, bytes: generated.bytes, validation, render: generated.render };
}

/** Texte extrait du PDF (flux de glyphes pdf.js), sans blancs, page par page. */
export async function pdfText(path: string): Promise<string> {
  const { extractAll } = await import('../src/extract.ts');
  const { doc, pages } = await extractAll(path);
  await doc.destroy();
  return pages.map((page) => page.glyphs.map((glyph) => glyph.u).join('')).join('\n');
}

export function compact(text: string): string {
  return text.replace(/\s+/gu, '');
}
