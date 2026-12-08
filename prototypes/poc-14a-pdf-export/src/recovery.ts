/**
 * Récupération POC-14A : règles de POC-01B (indépendantes du format),
 * plus la suppression du dossier de travail privé (HTML, rendu brut)
 * des exportations terminées ou récupérées. Idempotente.
 */
import { rm } from 'node:fs/promises';
import { join } from 'node:path';

import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import {
  readJournal,
  TERMINAL_STATES,
  exportDirectory,
} from '../../poc-01b-docx-export/src/lifecycle.ts';
import {
  recoverExports as recoverJournals,
  type RecoveryAction,
} from '../../poc-01b-docx-export/src/recovery.ts';
import { workDirectory } from './service.ts';

export type { RecoveryAction };

export async function recoverExports(
  fs: FileSystem,
  runtime: string,
  options: { crashAt?: string } = {},
): Promise<RecoveryAction[]> {
  const results = await recoverJournals(fs, runtime, options);
  const root = join(runtime, 'exports');
  if (!(await fs.exists(root))) return results;
  for (const exportId of (await fs.readdir(root)).sort()) {
    const work = workDirectory(runtime, exportId);
    if (!(await fs.exists(work))) continue;
    const journal = await readJournal(fs, exportDirectory(runtime, exportId)).catch(() => null);
    if (!journal || !TERMINAL_STATES.includes(journal.state)) continue;
    await rm(work, { recursive: true, force: true });
    const existing = results.find((result) => result.exportId === exportId);
    if (existing) existing.actions.push('dossier de travail supprimé');
    else
      results.push({
        exportId,
        from: journal.state,
        to: journal.state,
        actions: ['dossier de travail supprimé'],
      });
  }
  return results;
}
