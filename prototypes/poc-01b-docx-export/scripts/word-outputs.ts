/**
 * Vérification Microsoft Word (§ 14.17, REC) : produit les 20 documents
 * à ouvrir dans Word (10 natifs NAT-001..010, 10 réexportations
 * REX-001..010 des corpus POC-01A), par le service complet (préparation,
 * confirmation, validation, publication).
 *
 * Sortie : fixtures/generated/word-output/*.docx et manifest.json
 * (textes attendus, fictifs ; dossier exclu de Git). Ensuite :
 *   powershell.exe -ExecutionPolicy Bypass -File scripts/word-check.ps1
 *
 * Usage : pnpm --filter @roman-studio/poc-01b-docx-export word:outputs
 */
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { REFERENCE_DOCUMENTS } from '../../poc-01a-docx-import/fixtures/generators/corpus.ts';
import {
  activated,
  confirm,
  prepare,
  withSandbox,
  writeDocument,
} from '../../poc-01a-docx-import/tests/helpers.ts';
import { NodeFileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { NATIVE_DOCUMENTS } from '../fixtures/generators/native.ts';
import { confirmExport, prepareExport, type SourceSelection } from '../src/service.ts';

const fs = new NodeFileSystem();
const output = fileURLToPath(new URL('../fixtures/generated/word-output/', import.meta.url));
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });

const manifest: Record<string, { text: string[] }> = {};

/** Texte attendu : paragraphes non vides, hors marqueurs de saut. */
function visible(tokens: readonly string[]): string[] {
  return tokens.filter(
    (token) => token.trim() !== '' && !/^⟨(PAGE|SECTION:[A-Za-z]+)⟩$/u.test(token),
  );
}

async function exportTo(name: string, workspace: string, source: SourceSelection): Promise<void> {
  const runtime = mkdtempSync(join(tmpdir(), 'rs-poc01b-word-'));
  try {
    const prepared = await prepareExport({
      fs,
      runtime,
      workspace,
      allowedRoots: [output],
      source,
      destination: { directory: output, name },
    });
    if (!prepared.report.exportAllowed)
      throw new Error(
        `${name} : exportation bloquée (${prepared.report.blockingReasons.join(', ')})`,
      );
    await confirmExport({
      fs,
      runtime,
      workspace,
      allowedRoots: [output],
      exportId: prepared.exportId,
      token: prepared.report.confirmationToken,
    });
  } finally {
    rmSync(runtime, { recursive: true, force: true });
  }
}

for (const [id, make] of Object.entries(NATIVE_DOCUMENTS)) {
  const document = make();
  const workspace = mkdtempSync(join(tmpdir(), 'rs-poc01b-native-'));
  try {
    for (const file of document.files) {
      mkdirSync(dirname(join(workspace, file.path)), { recursive: true });
      writeFileSync(join(workspace, file.path), file.bytes);
    }
    await exportTo(`${id}.docx`, workspace, { document: document.source });
    manifest[`${id}.docx`] = { text: visible(document.oracle.main) };
    process.stdout.write(`${id} exporté\n`);
  } finally {
    rmSync(workspace, { recursive: true, force: true });
  }
}

let index = 0;
for (const [corpus, make] of Object.entries(REFERENCE_DOCUMENTS)) {
  index += 1;
  const id = `REX-${String(index).padStart(3, '0')}`;
  await withSandbox(async (sandbox) => {
    const prepared = await prepare(sandbox, writeDocument(sandbox, `${corpus}.docx`, make()));
    const result = await confirm(sandbox, prepared.importId);
    const expected = activated(sandbox.database, result.manuscriptId);
    await exportTo(`${id}.docx`, sandbox.workspace, {
      database: sandbox.database,
      projectId: sandbox.projectId,
      manuscriptId: result.manuscriptId,
      revisionId: result.revisionId,
    });
    manifest[`${id}.docx`] = { text: visible(expected.streams.main) };
    process.stdout.write(`${id} (réexportation de ${corpus}) exporté\n`);
  });
}

writeFileSync(join(output, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
const count = readdirSync(output).filter((name) => name.endsWith('.docx')).length;
process.stdout.write(`${String(count)} documents fictifs écrits dans ${output}\n`);
process.stdout.write(
  'Étape suivante : powershell.exe -ExecutionPolicy Bypass -File scripts/word-check.ps1\n',
);
