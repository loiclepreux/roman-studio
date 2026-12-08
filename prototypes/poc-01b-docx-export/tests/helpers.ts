/**
 * Outils d'essai POC-01B : bac à sable (espace de travail POC-05),
 * écriture des ressources natives, chaîne analyse → génération →
 * validation sans service (essais du moteur et du validateur).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { analyzeCompatibility, type Analysis } from '../src/analyze.ts';
import {
  DEFAULT_LIMITS,
  profileSchema,
  type ExportProfile,
  type ProfileInput,
} from '../src/config.ts';
import { generateDocx } from '../src/engine.ts';
import { validateSource, type ValidatedSource } from '../src/source.ts';
import { validateDocx, type ValidationResult } from '../src/validate.ts';
import type { NativeDocument } from '../fixtures/generators/native.ts';

export interface Bench {
  root: string;
  workspace: string;
}

export async function withBench<T>(operation: (bench: Bench) => Promise<T>): Promise<T> {
  const root = mkdtempSync(join(tmpdir(), 'rs-poc01b-'));
  const workspace = join(root, 'workspace');
  mkdirSync(workspace, { recursive: true });
  try {
    return await operation({ root, workspace });
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

export function installNative(bench: Bench, document: NativeDocument): ValidatedSource {
  for (const file of document.files) {
    const path = join(bench.workspace, file.path);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, file.bytes);
  }
  return validateSource(JSON.parse(JSON.stringify(document.source)), DEFAULT_LIMITS);
}

export interface Produced {
  profile: ExportProfile;
  analysis: Analysis;
  path: string;
  bytes: Buffer;
  validation: ValidationResult;
}

/** Analyse, génère et valide (sans publication) ; fichier écrit dans le banc. */
export async function produce(
  bench: Bench,
  source: ValidatedSource,
  profileInput: ProfileInput = {},
  name = 'sortie.docx',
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
  });
  const bytes = await generateDocx({ source, profile, resources: analysis.resources });
  const path = join(bench.root, name);
  writeFileSync(path, bytes);
  const validation = await validateDocx({
    path,
    source,
    profile,
    report: analysis.report,
    resources: analysis.resources,
    limits: DEFAULT_LIMITS,
    confidential: [bench.root],
  });
  return { profile, analysis, path, bytes, validation };
}
