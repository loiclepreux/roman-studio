/**
 * Reprise après une sauvegarde interrompue (reprise du POC-05).
 *
 * Au démarrage, chaque opération inachevée du journal est examinée. La
 * décision combine la phase inscrite et l'état réel des fichiers, car une
 * coupure peut survenir entre une action et son inscription :
 * - archive publiée (renommée) : gardée, elle a été vérifiée avant ;
 * - sinon : archive provisoire et empreinte retirées, jamais publiées.
 * Les copies temporaires sont toujours retirées. La reprise peut elle-même
 * être coupée et relancée.
 *
 * Enfin, dans le dossier des sauvegardes, les restes sans opération
 * (archive provisoire, empreinte sans archive) sont retirés : une seule
 * instance de l'application écrit dans ce dossier.
 */
import { join } from 'node:path';

import { BACKUP_EXTENSION, CHECKSUM_SUFFIX, PARTIAL_SUFFIX } from './config.ts';
import { checkpoint, type RunControl } from './faults.ts';
import { NodeFileSystem, type FileSystem } from './fileSystem.ts';
import { OperationJournal, type JournalEntry } from './journal.ts';
import { parseArchiveDate } from './rotation.ts';

export interface RecoveryReport {
  /** Opérations inachevées traitées. */
  readonly operations: number;
  /** Archives publiées gardées (coupure après la publication). */
  readonly kept: number;
  /** Fichiers provisoires ou orphelins retirés du dossier des sauvegardes. */
  readonly removed: number;
}

async function recoverOne(
  fs: FileSystem,
  entry: JournalEntry,
  control: RunControl | undefined,
): Promise<{ kept: boolean; removed: number }> {
  const { archive, partial, staging } = entry.paths;
  const published = entry.phase === 'backup:published' || (await fs.exists(archive));
  let removed = 0;

  if (await fs.exists(partial)) {
    await fs.rm(partial);
    removed += 1;
  }

  checkpoint('recovery:run', control);

  if (!published && (await fs.exists(`${archive}${CHECKSUM_SUFFIX}`))) {
    await fs.rm(`${archive}${CHECKSUM_SUFFIX}`);
    removed += 1;
  }

  await fs.rm(staging);
  return { kept: published, removed };
}

/** Restes sans opération : archives provisoires et empreintes sans archive. */
async function sweep(fs: FileSystem, destination: string): Promise<number> {
  const stats = await fs.lstat(destination).catch(() => undefined);

  if (stats?.isDirectory() !== true) {
    return 0;
  }

  const names = new Set(await fs.readdir(destination));
  let removed = 0;

  for (const name of names) {
    const partial = name.endsWith(`${BACKUP_EXTENSION}${PARTIAL_SUFFIX}`);
    const orphanChecksum =
      name.endsWith(CHECKSUM_SUFFIX) &&
      parseArchiveDate(name.slice(0, -CHECKSUM_SUFFIX.length)) !== null &&
      !names.has(name.slice(0, -CHECKSUM_SUFFIX.length));

    if (
      (partial && parseArchiveDate(name.slice(0, -PARTIAL_SUFFIX.length)) !== null) ||
      orphanChecksum
    ) {
      await fs.rm(join(destination, name));
      removed += 1;
    }
  }

  return removed;
}

/** Termine ou annule les sauvegardes interrompues ; à appeler avant toute sauvegarde. */
export async function recoverBackups(options: {
  readonly runtime: string;
  readonly destinations: readonly string[];
  readonly fs?: FileSystem;
  readonly control?: RunControl;
}): Promise<RecoveryReport> {
  const fs = options.fs ?? new NodeFileSystem();
  const journal = new OperationJournal(fs, options.runtime);
  const { entries } = await journal.pending();
  let kept = 0;
  let removed = 0;

  for (const entry of entries) {
    const outcome = await recoverOne(fs, entry, options.control);
    kept += outcome.kept ? 1 : 0;
    removed += outcome.removed;
    await journal.remove(entry.id);
  }

  for (const destination of options.destinations) {
    removed += await sweep(fs, destination);
  }

  // Copies temporaires restantes (opération jamais inscrite).
  await fs.rm(join(options.runtime, 'staging'));

  return { operations: entries.length, kept, removed };
}
