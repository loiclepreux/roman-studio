/**
 * Démonstration POC-14A : exportation PDF A5 d'un manuscrit fictif
 * (NAT-001 par défaut, ou NAT-00x passé en argument), avec rapport de
 * compatibilité, confirmation, validation indépendante et publication
 * contrôlée dans un dossier temporaire.
 *
 * Usage : pnpm --filter @roman-studio/poc-14a-pdf-export dev [NAT-005]
 */
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { corpus } from '../fixtures/generators/pdf.ts';
import { confirmExport, prepareExport } from './service.ts';

const id = process.argv[2] ?? 'NAT-001';
const document = corpus(id);
const root = mkdtempSync(join(tmpdir(), 'rs-poc14a-demo-'));
const workspace = join(root, 'espace');
const output = join(root, 'exports');
const runtime = join(root, 'runtime');
for (const directory of [workspace, output, runtime]) mkdirSync(directory, { recursive: true });
for (const file of document.files) {
  const path = join(workspace, file.path);
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, file.bytes);
}

const fs = new NodeFileSystem();
const prepared = await prepareExport({
  fs,
  runtime,
  workspace,
  allowedRoots: [output],
  source: { document: document.source },
  profile: { title: document.source.title },
  destination: { directory: output, name: `${id}.pdf` },
});
const report = prepared.report;
process.stdout.write(`Rapport de compatibilité (${id}, profil ${report.profile}) :\n`);
for (const item of report.inventory)
  process.stdout.write(
    `  ${item.element.padEnd(10)} ${String(item.count).padStart(6)}  ${item.level}\n`,
  );
const codes = new Map<string, number>();
for (const limitation of report.limitations)
  codes.set(
    `${limitation.level} ${limitation.code}`,
    (codes.get(`${limitation.level} ${limitation.code}`) ?? 0) + 1,
  );
for (const [code, count] of codes)
  process.stdout.write(`  limitation ${code} × ${String(count)}\n`);
process.stdout.write(
  `  exportation ${report.exportAllowed ? 'autorisée' : `bloquée (${report.blockingReasons.join(', ')})`}\n\n`,
);

if (report.exportAllowed) {
  const result = await confirmExport({
    fs,
    runtime,
    workspace,
    allowedRoots: [output],
    exportId: prepared.exportId,
    token: report.confirmationToken,
    acceptLimitations: true,
    onState: (state) => process.stdout.write(`  état : ${state}\n`),
  });
  process.stdout.write(
    `\nPDF validé et publié : ${result.path}\n  ${String(result.pages)} pages, ${String(result.size)} octets, SHA-256 ${result.sha256.slice(0, 16)}…\n  rendu ${(result.durations.render / 1000).toFixed(2)} s, validation ${(result.durations.validation / 1000).toFixed(2)} s, total ${(result.durations.total / 1000).toFixed(2)} s\n`,
  );
}
