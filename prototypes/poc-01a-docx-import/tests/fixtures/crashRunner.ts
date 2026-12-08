/**
 * Processus enfant de la campagne d'interruption (CORPUS-024).
 *
 * Usage : node --experimental-strip-types crashRunner.ts '<json>'
 * Le processus s'arrête brutalement (code 137) au point `crashAt`.
 * Sinon il écrit le résultat JSON sur la sortie standard.
 */
import { NodeFileSystem } from '../../../poc-05-backup/src/fileSystem.ts';
import { confirmImport } from '../../src/activate.ts';
import { prepareImport } from '../../src/prepare.ts';

interface Job {
  mode: 'prepare' | 'confirm';
  crashAt?: string;
  source: string;
  runtime: string;
  workspace: string;
  projectId: string;
  importId?: string;
}

const job = JSON.parse(process.argv[2] ?? '{}') as Job;
const fs = new NodeFileSystem();

if (job.mode === 'prepare') {
  const prepared = await prepareImport({
    fs,
    source: job.source,
    runtime: job.runtime,
    compareMammoth: true,
    ...(job.crashAt ? { crashAt: job.crashAt } : {}),
  });
  process.stdout.write(JSON.stringify({ importId: prepared.importId }));
} else {
  const result = await confirmImport({
    fs,
    runtime: job.runtime,
    workspace: job.workspace,
    importId: job.importId ?? '',
    projectId: job.projectId,
    confirm: true,
    ...(job.crashAt ? { crashAt: job.crashAt } : {}),
  });
  process.stdout.write(JSON.stringify(result));
}
