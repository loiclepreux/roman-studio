/**
 * Sorties PDF des manuscrits fictifs NAT-001 à NAT-010 pour le contrôle
 * par un lecteur externe (EXP-PDF-127) : chaque PDF est produit par le
 * service complet (validation indépendante comprise) dans
 * fixtures/generated/sorties/ (exclu de Git), avec un manifeste
 * (pages, empreinte, validité) lu par scripts/reader-check.ps1.
 *
 * Usage : pnpm --filter @roman-studio/poc-14a-pdf-export pdf:outputs [NAT-001 …]
 * Seuls les identifiants NAT-001 à NAT-010 sont acceptés (CONF-015).
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { corpus, PDF_NATIVE_DOCUMENTS } from '../fixtures/generators/pdf.ts';
import { confirmExport, prepareExport } from '../src/service.ts';

const fs = new NodeFileSystem();
const requested = process.argv.slice(2).filter((argument) => !argument.startsWith('--'));
const ids = requested.length > 0 ? requested : Object.keys(PDF_NATIVE_DOCUMENTS);
const documents = ids.map((id) => ({ id, document: corpus(id) }));

const output = join(
  fileURLToPath(new URL('..', import.meta.url)),
  'fixtures',
  'generated',
  'sorties',
);
mkdirSync(output, { recursive: true });
const scratch = mkdtempSync(join(tmpdir(), 'rs-poc14a-sorties-'));
const manifest: Record<string, unknown>[] = [];
let failures = 0;

try {
  for (const { id, document } of documents) {
    const workspace = join(scratch, id, 'espace');
    const runtime = join(scratch, id, 'runtime');
    for (const file of document.files) {
      const path = join(workspace, file.path);
      mkdirSync(join(path, '..'), { recursive: true });
      writeFileSync(path, file.bytes);
    }
    mkdirSync(runtime, { recursive: true });
    const start = performance.now();
    const prepared = await prepareExport({
      fs,
      runtime,
      workspace,
      allowedRoots: [output],
      source: { document: document.source },
      destination: { directory: output, name: `${id}.pdf` },
    });
    const result = await confirmExport({
      fs,
      runtime,
      workspace,
      allowedRoots: [output],
      exportId: prepared.exportId,
      token: prepared.report.confirmationToken,
      overwrite: prepared.report.destination.exists,
      acceptLimitations: true,
    });
    const valid = result.validation.valid;
    if (!valid) failures += 1;
    manifest.push({
      id,
      file: `${id}.pdf`,
      words: document.oracle.words,
      pages: result.pages,
      images: document.oracle.images.length,
      sha256: result.sha256,
      size: result.size,
      valid,
      limitations: [...new Set(prepared.report.limitations.map((item) => item.code))],
    });
    process.stdout.write(
      `${id} ${String(result.pages).padStart(5)} pages  ${((performance.now() - start) / 1000).toFixed(1)} s  ${valid ? 'validé' : 'NON VALIDE'}\n`,
    );
  }
  writeFileSync(join(output, 'manifeste.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  process.stdout.write(
    `\nSorties : fixtures/generated/sorties/ (${String(manifest.length)} PDF + manifeste.json)\n`,
  );
} finally {
  rmSync(scratch, { recursive: true, force: true });
}
process.exit(failures === 0 ? 0 : 1);
