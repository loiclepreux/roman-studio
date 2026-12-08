/**
 * Processus enfant des campagnes d'interruption (CORPUS-012, CORPUS-013).
 *
 * Usage : node --experimental-strip-types crashRunner.ts '<json>'
 * Le processus s'arrête brutalement (code 137) au point `crashAt`.
 * S'il atteint la fin sans s'arrêter, il écrit « COMPLETED ».
 */
import { createBackup } from '../../src/backupService.ts';
import type { InterruptionPoint } from '../../src/faults.ts';
import { NodeFileSystem } from '../../src/fileSystem.ts';
import { recoverOperations } from '../../src/recovery.ts';
import { DEFAULT_RETENTION } from '../../src/retention.ts';
import { restoreBackup } from '../../src/restoreService.ts';

interface Job {
  mode: 'backup' | 'restore' | 'recover';
  crashAt: InterruptionPoint;
  root: string;
  workspace: string;
  backups: string;
  runtime: string;
  archive?: string;
  retention?: boolean;
}

const job = JSON.parse(process.argv[2] ?? '{}') as Job;
const fs = new NodeFileSystem();
const control = { crashAt: job.crashAt };

if (job.mode === 'backup') {
  await createBackup({
    fs,
    workspace: job.workspace,
    destination: job.backups,
    runtime: job.runtime,
    allowedRoots: [job.root],
    ...(job.retention ? { retention: DEFAULT_RETENTION } : {}),
    control,
  });
} else if (job.mode === 'restore') {
  await restoreBackup({
    fs,
    archive: job.archive ?? '',
    workspace: job.workspace,
    runtime: job.runtime,
    allowedRoots: [job.root],
    control,
  });
} else {
  await recoverOperations(fs, job.runtime, control);
}

process.stdout.write('COMPLETED\n');
