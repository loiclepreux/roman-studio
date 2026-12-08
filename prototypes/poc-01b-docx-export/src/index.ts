/**
 * Démonstration POC-01B : exporte un roman fictif (NAT-008, notes,
 * commentaires, liens) vers fixtures/generated/demo/, en affichant le
 * rapport de compatibilité présenté à l'auteur avant confirmation.
 *
 * Usage : pnpm --filter @roman-studio/poc-01b-docx-export dev
 */
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { nat008 } from '../fixtures/generators/native.ts';
import { confirmExport, prepareExport } from './service.ts';

const fs = new NodeFileSystem();
const print = (line = ''): void => void process.stdout.write(`${line}\n`);

const output = fileURLToPath(new URL('../fixtures/generated/demo/', import.meta.url));
mkdirSync(output, { recursive: true });
const workspace = mkdtempSync(join(tmpdir(), 'rs-poc01b-demo-'));
const runtime = join(workspace, 'runtime');
const document = nat008();
for (const file of document.files) {
  mkdirSync(dirname(join(workspace, file.path)), { recursive: true });
  writeFileSync(join(workspace, file.path), file.bytes);
}

try {
  const name = `demo-${new Date().toISOString().replace(/[:.]/gu, '-')}.docx`;
  const prepared = await prepareExport({
    fs,
    runtime,
    workspace,
    allowedRoots: [output],
    source: { document: document.source },
    destination: { directory: output, name },
    profile: { paper: 'A5', header: 'Roman fictif — démonstration' },
  });
  const report = prepared.report;
  print('Rapport de compatibilité (présenté à l’auteur avant confirmation)');
  print(`  Blocs : ${String(report.source.blocks)}, chapitres : ${String(report.source.chapters)}`);
  for (const item of report.inventory.filter((entry) => entry.count > 0))
    print(`  ${item.element.padEnd(16)} ${String(item.count).padStart(5)}  ${item.level}`);
  print(
    report.limitations.length === 0
      ? '  Aucune limitation.'
      : `  Limitations : ${report.limitations.map((item) => `${item.code} (${item.level})`).join(', ')}`,
  );
  print(
    `  Exportation ${report.exportAllowed ? 'autorisée' : `bloquée : ${report.blockingReasons.join(', ')}`}`,
  );
  print();
  const result = await confirmExport({
    fs,
    runtime,
    workspace,
    allowedRoots: [output],
    exportId: prepared.exportId,
    token: report.confirmationToken,
    onState: (state) => print(`  … ${state}`),
  });
  print();
  print(`Document validé et publié : ${result.path}`);
  print(
    `  ${String(result.validation.counts.paragraphs)} paragraphes, ${String(result.validation.counts.notes)} notes, ${String(result.validation.counts.comments)} commentaires, ${String(result.validation.counts.links)} liens`,
  );
  print(`  Empreinte SHA-256 : ${result.sha256}`);
  print('  Ouvrez-le dans Word : il doit s’ouvrir sans réparation.');
} finally {
  rmSync(workspace, { recursive: true, force: true });
}
