/**
 * Processus enfant des campagnes d'interruption (INT-001 à INT-012).
 * Le processus s'arrête brutalement (code 137) au point `crashAt`.
 * Sinon il écrit le résultat JSON sur la sortie standard.
 */
import { readFileSync } from 'node:fs';

import { NodeFileSystem } from '../../../poc-05-backup/src/fileSystem.ts';
import { recoverExports } from '../../src/recovery.ts';
import { confirmExport, prepareExport } from '../../src/service.ts';

interface Job {
  mode: 'prepare' | 'confirm' | 'recover';
  crashAt?: string;
  runtime: string;
  workspace: string;
  output: string;
  name: string;
  sourceFile?: string;
  exportId?: string;
  token?: string;
  overwrite?: boolean;
}

const job = JSON.parse(process.argv[2] ?? '{}') as Job;
const fs = new NodeFileSystem();
const crash = job.crashAt ? { crashAt: job.crashAt } : {};

if (job.mode === 'prepare') {
  const prepared = await prepareExport({
    fs,
    runtime: job.runtime,
    workspace: job.workspace,
    allowedRoots: [job.output],
    source: { document: JSON.parse(readFileSync(job.sourceFile ?? '', 'utf8')) as unknown },
    destination: { directory: job.output, name: job.name },
    ...crash,
  });
  process.stdout.write(
    JSON.stringify({ exportId: prepared.exportId, token: prepared.report.confirmationToken }),
  );
} else if (job.mode === 'confirm') {
  const result = await confirmExport({
    fs,
    runtime: job.runtime,
    workspace: job.workspace,
    allowedRoots: [job.output],
    exportId: job.exportId ?? '',
    token: job.token ?? '',
    overwrite: job.overwrite === true,
    ...crash,
  });
  process.stdout.write(JSON.stringify({ sha256: result.sha256 }));
} else {
  const actions = await recoverExports(fs, job.runtime, crash);
  process.stdout.write(JSON.stringify(actions));
}
