/**
 * Reprise après interruption (TECH-016, BKP-055 à BKP-059, BKP-065).
 *
 * Au démarrage, chaque opération non terminée du journal est examinée.
 * La décision combine la phase enregistrée et l'état réel des fichiers,
 * car une coupure peut survenir entre une action et sa journalisation.
 *
 * Sauvegarde : une archive non publiée est supprimée (jamais déclarée
 * valide) ; une archive publiée est conservée ; le reste est nettoyé.
 *
 * Restauration : avant validation, l'espace actif d'origine est remis en
 * place ; si la bascule est complète et l'espace restauré valide, la
 * restauration est terminée. La reprise est idempotente : elle peut elle-même
 * être interrompue et relancée.
 */
import { join } from 'node:path';

import { CHECKSUM_SUFFIX } from './config.ts';
import { checkpoint, type RunControl } from './faults.ts';
import type { FileSystem } from './fileSystem.ts';
import { OperationJournal, type JournalEntry } from './journal.ts';
import { quickCheckWorkspace } from './restoreService.ts';

export interface RecoveryReport {
  id: string;
  kind: 'backup' | 'restore';
  outcome: 'cleaned' | 'kept-published' | 'rolled-back' | 'completed' | 'unchanged';
}

function path(entry: JournalEntry, key: string): string {
  const value = entry.paths[key];

  if (value === undefined) {
    throw new Error(`Journal incomplet : ${key}`);
  }

  return value;
}

async function recoverBackup(
  fs: FileSystem,
  entry: JournalEntry,
  control: RunControl | undefined,
): Promise<RecoveryReport['outcome']> {
  const archive = path(entry, 'archive');
  const published = entry.phase === 'backup:published' || (await fs.exists(archive));

  await fs.rm(path(entry, 'partial'));
  // Point d'interruption au milieu de la reprise elle-même.
  checkpoint('recovery:run', control);

  if (!published) {
    await fs.rm(`${archive}${CHECKSUM_SUFFIX}`);
  }

  await fs.rm(path(entry, 'staging'));
  await fs.rm(path(entry, 'lock'));

  return published ? 'kept-published' : 'cleaned';
}

async function recoverRestore(
  fs: FileSystem,
  entry: JournalEntry,
  control: RunControl | undefined,
): Promise<RecoveryReport['outcome']> {
  const workspace = path(entry, 'workspace');
  const staging = path(entry, 'staging');
  const stagingRoot = path(entry, 'stagingRoot');
  const recovery = path(entry, 'recovery');

  const hasWorkspace = await fs.exists(workspace);
  const hasStaging = await fs.exists(staging);
  const hasRecovery = await fs.exists(recovery);

  const rollback = async (): Promise<'rolled-back' | 'unchanged'> => {
    if (hasRecovery) {
      if (await fs.exists(workspace)) {
        await fs.mkdir(stagingRoot);
        await fs.rename(workspace, join(stagingRoot, `rejected-${String(Date.now())}`));
      }
      // Point le plus délicat : espace actif absent, copie de récupération présente.
      checkpoint('recovery:run', control);
      await fs.rename(recovery, workspace);
      await fs.rm(stagingRoot);
      return 'rolled-back';
    }

    await fs.rm(stagingRoot);
    return 'unchanged';
  };

  if (entry.phase === 'restore:committed') {
    checkpoint('recovery:run', control);
    await fs.rm(recovery);
    await fs.rm(stagingRoot);
    return 'completed';
  }

  // Bascule effectuée (journalisée ou non) : l'espace restauré est en place.
  const switchDone =
    entry.phase === 'restore:switched' ||
    ((entry.phase === 'restore:switching' || entry.phase === 'restore:active-moved') &&
      hasWorkspace &&
      !hasStaging);

  if (switchDone) {
    try {
      quickCheckWorkspace(workspace);
      await fs.rm(recovery);
      await fs.rm(stagingRoot);
      return 'completed';
    } catch {
      return rollback();
    }
  }

  // Avant la bascule : l'espace d'origine est rétabli s'il a été déplacé.
  if (hasRecovery) {
    return rollback();
  }

  // Déplacement non effectué : l'espace actif n'a jamais été touché.
  checkpoint('recovery:run', control);
  await fs.rm(stagingRoot);
  return 'unchanged';
}

/** Termine ou annule toutes les opérations interrompues. */
export async function recoverOperations(
  fs: FileSystem,
  runtime: string,
  control?: RunControl,
): Promise<RecoveryReport[]> {
  const journal = new OperationJournal(fs, runtime);
  const reports: RecoveryReport[] = [];

  for (const entry of await journal.pending()) {
    const outcome =
      entry.kind === 'backup'
        ? await recoverBackup(fs, entry, control)
        : await recoverRestore(fs, entry, control);

    await journal.remove(entry.id);
    reports.push({ id: entry.id, kind: entry.kind, outcome });
  }

  return reports;
}
