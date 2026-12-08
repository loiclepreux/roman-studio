/**
 * Reprise après interruption (TECH-024, CRIT-177, CRIT-178).
 *
 * - Préparation interrompue : la zone est supprimée (source jamais modifiée).
 * - Attente de confirmation : conservée si le paquet est intact.
 * - Activation interrompue : la base fait foi. Trace d'importation
 *   présente → terminée ; absente → fichiers prévus retirés et retour
 *   en attente de confirmation. Aucun état hybride.
 */
import { join } from 'node:path';

import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { loadPrepared } from './activate.ts';
import {
  importDirectory,
  isPreparing,
  readJournal,
  transition,
  writeJournal,
} from './lifecycle.ts';
import { openImportDatabase } from './workspace.ts';

export type RecoveryOutcome = 'cleaned' | 'kept' | 'completed' | 'rolled-back';

export async function recoverImports(
  fs: FileSystem,
  runtime: string,
  workspace?: string,
): Promise<Map<string, RecoveryOutcome>> {
  const outcomes = new Map<string, RecoveryOutcome>();
  const root = join(runtime, 'imports');
  if (!(await fs.exists(root))) return outcomes;

  for (const importId of await fs.readdir(root)) {
    const directory = importDirectory(runtime, importId);
    let journal;
    try {
      journal = await readJournal(fs, directory);
    } catch {
      await fs.rm(directory);
      outcomes.set(importId, 'cleaned');
      continue;
    }

    if (
      isPreparing(journal.state) ||
      journal.state === 'FAILED' ||
      journal.state === 'CANCELLED' ||
      journal.state === 'RECOVERY'
    ) {
      await fs.rm(directory);
      outcomes.set(importId, 'cleaned');
      continue;
    }

    if (journal.state === 'AWAITING_CONFIRMATION') {
      try {
        await loadPrepared(fs, directory, journal);
        outcomes.set(importId, 'kept');
      } catch {
        await fs.rm(directory);
        outcomes.set(importId, 'cleaned');
      }
      continue;
    }

    if (journal.state === 'COMPLETED') {
      await fs.rm(directory);
      outcomes.set(importId, 'completed');
      continue;
    }

    // COMMITTING ou ROLLBACK : la base de données fait foi.
    if (!workspace) continue;
    const database = openImportDatabase(workspace);
    try {
      const committed =
        database.prepare('SELECT 1 AS ok FROM imports WHERE id = ?').get(importId) !== undefined;
      if (committed) {
        journal = await transition(
          fs,
          directory,
          journal.state === 'COMMITTING' ? journal : { ...journal, state: 'COMMITTING' },
          'RECOVERY',
        );
        await transition(fs, directory, journal, 'COMPLETED');
        await fs.rm(directory);
        outcomes.set(importId, 'completed');
      } else {
        const referenced = database.prepare('SELECT 1 AS ok FROM assets WHERE path = ?');
        for (const path of journal.activation?.files ?? []) {
          if (referenced.get(path) === undefined) await fs.rm(join(workspace, path));
        }
        journal = { ...journal, activation: { files: [] } };
        await writeJournal(fs, directory, journal);
        journal = await transition(
          fs,
          directory,
          journal.state === 'ROLLBACK' ? { ...journal, state: 'COMMITTING' } : journal,
          'RECOVERY',
        );
        await transition(fs, directory, journal, 'AWAITING_CONFIRMATION');
        outcomes.set(importId, 'rolled-back');
      }
    } finally {
      database.close();
    }
  }
  return outcomes;
}
