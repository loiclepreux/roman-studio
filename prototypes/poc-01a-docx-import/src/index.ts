/**
 * Démonstration POC-01A (données fictives) : préparation d'un DOCX,
 * lecture du rapport, confirmation explicite, relecture du manuscrit.
 *
 * Usage : pnpm --filter @roman-studio/poc-01a-docx-import dev
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { ProjectService } from '../../poc-03a-sqlite/src/services/projectService.ts';
import { RevisionService } from '../../poc-03a-sqlite/src/services/revisionService.ts';
import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { createWorkspace } from '../../poc-05-backup/src/workspace/workspace.ts';
import { corpusNovel } from '../fixtures/generators/corpus.ts';
import { buildDocx } from '../fixtures/generators/docxSpec.ts';
import { confirmImport } from './activate.ts';
import { prepareImport } from './prepare.ts';
import { openImportDatabase } from './workspace.ts';

function print(line = ''): void {
  process.stdout.write(`${line}\n`);
}

const fs = new NodeFileSystem();
const root = mkdtempSync(join(tmpdir(), 'rs-poc01a-demo-'));

try {
  const workspace = join(root, 'espace');
  (await createWorkspace(fs, workspace)).close();
  const database = openImportDatabase(workspace);
  const project = new ProjectService(database).createProject('Projet fictif');
  const source = join(root, 'roman-fictif.docx');
  writeFileSync(source, buildDocx(corpusNovel(10, 0.2)));
  print('Document fictif généré : roman-fictif.docx');

  const prepared = await prepareImport({
    fs,
    source,
    runtime: join(root, 'runtime'),
    onProgress: (event) => print(`  ${String(event.percent).padStart(3)} %  ${event.state}`),
  });
  const report = prepared.report;
  print(
    `Rapport : ${String(report.structure.chapters.length)} chapitres, ${String(report.structure.blocks)} blocs, ${String(report.anomalies.length)} signalements, activation ${report.activationAllowed ? 'autorisée' : 'BLOQUÉE'}`,
  );
  print(
    `Contrôle textuel indépendant : ${report.integrity.textChecks.every((check) => check.equal) ? 'identique' : 'DIVERGENT'} ; Mammoth (comparatif) : ${String(report.integrity.mammoth?.missing ?? 0)} écart(s)`,
  );
  for (const row of report.inventory.filter((item) => item.detected > 0)) {
    print(`  ${row.element.padEnd(16)} ${String(row.detected).padStart(5)}  ${row.level}`);
  }

  const result = await confirmImport({
    fs,
    runtime: join(root, 'runtime'),
    workspace,
    importId: prepared.importId,
    projectId: project.id,
    confirm: true,
    database,
  });
  const head = new RevisionService(database).readHead(result.manuscriptId);
  print(
    `Manuscrit activé : ${String(head.chapters.length)} chapitres, révision ${String(head.sequence)}, ${String(result.assets)} ressources.`,
  );
  database.close();
} finally {
  rmSync(root, { recursive: true, force: true });
}
