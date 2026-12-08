/**
 * Récupération des exportations interrompues (§ 14.14, INT-001 à INT-012).
 *
 * Règles (idempotentes, rejouables après une nouvelle interruption) :
 * - préparation ou analyse interrompue : FAILED ;
 * - attente de confirmation : rien à faire (l'auteur peut confirmer) ;
 * - conversion, génération, validation : fichier .partial supprimé, FAILED ;
 * - publication : si la destination porte l'empreinte validée, la
 *   publication est achevée (COMPLETED) ; sinon le fichier préexistant
 *   est rétabli et l'exportation échoue (FAILED). Jamais de fichier
 *   invalide publié, jamais de perte du fichier préexistant.
 */
import { createHash } from 'node:crypto';
import { join } from 'node:path';

import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import {
  crashIfRequested,
  exportDirectory,
  processAlive,
  readJournal,
  TERMINAL_STATES,
  transition,
  update,
  type ExportJournal,
  type ExportState,
} from './lifecycle.ts';
import { releaseLock } from './service.ts';

export interface RecoveryAction {
  exportId: string;
  from: ExportState;
  to: ExportState;
  actions: string[];
}

async function digestOf(fs: FileSystem, path: string): Promise<string | null> {
  try {
    return createHash('sha256')
      .update(await fs.readFile(path))
      .digest('hex');
  } catch {
    return null;
  }
}

async function remove(
  fs: FileSystem,
  path: string | undefined,
  actions: string[],
  label: string,
): Promise<void> {
  if (!path || !(await fs.exists(path))) return;
  await fs.unlink(path);
  actions.push(label);
}

async function recoverOne(
  fs: FileSystem,
  runtime: string,
  exportId: string,
  crashAt?: string,
): Promise<RecoveryAction | null> {
  const directory = exportDirectory(runtime, exportId);
  let journal: ExportJournal = await readJournal(fs, directory);
  const from = journal.state;
  if (TERMINAL_STATES.includes(from)) {
    // Nettoyage résiduel signalé (ERR-012) : fichiers temporaires restants.
    const publication = journal.publication;
    const actions: string[] = [];
    if (publication && journal.warnings && journal.warnings.length > 0) {
      if (
        from === 'COMPLETED' ||
        publication.step === 'published' ||
        publication.step === 'cleaned'
      ) {
        if ((await digestOf(fs, publication.destination)) === publication.sha256) {
          await remove(fs, publication.previous, actions, 'fichier préexistant conservé supprimé');
        }
      }
      if (publication.step !== 'previous-moved')
        await remove(fs, publication.partial, actions, 'fichier temporaire supprimé');
      if (actions.length > 0) await update(fs, directory, journal, { warnings: [] });
    }
    await releaseLock(fs, journal.lock, exportId);
    return actions.length > 0 ? { exportId, from, to: from, actions } : null;
  }
  if (from === 'AWAITING_CONFIRMATION') return null;
  // Opération en cours dans un processus vivant (CONC-008) : jamais interrompue.
  if (from !== 'RECOVERY' && journal.owner && processAlive(journal.owner.pid)) return null;

  const actions: string[] = [];
  if (from === 'PREPARING' || from === 'ANALYZING') {
    await transition(fs, directory, journal, 'FAILED', {
      error: { code: 'INTERRUPTED', details: [from] },
    });
    return { exportId, from, to: 'FAILED', actions: ['préparation interrompue'] };
  }

  if (from !== 'RECOVERY') journal = await transition(fs, directory, journal, 'RECOVERY');
  crashIfRequested('recovery', crashAt);
  const publication = journal.publication;
  let to: ExportState = 'FAILED';

  if (publication) {
    const destination = await digestOf(fs, publication.destination);
    const reached = journal.history.includes('PUBLISHING');
    if (reached && destination === publication.sha256) {
      // Publication effective et vérifiée : on l'achève.
      await remove(fs, publication.partial, actions, 'fichier temporaire supprimé');
      await remove(fs, publication.previous, actions, 'fichier préexistant remplacé supprimé');
      actions.push('publication achevée');
      to = 'COMPLETED';
    } else {
      if (publication.previous && (await fs.exists(publication.previous))) {
        if (destination === null) {
          await fs.rename(publication.previous, publication.destination);
          actions.push('fichier préexistant rétabli');
        } else {
          actions.push(
            'fichier préexistant conservé à côté de la destination (modification externe)',
          );
        }
      }
      await remove(fs, publication.partial, actions, 'fichier temporaire supprimé');
    }
  }
  if (to === 'COMPLETED') {
    await transition(fs, directory, journal, 'COMPLETED', {
      result: { sha256: publication?.sha256 ?? '', size: publication?.size ?? 0 },
    });
  } else {
    await transition(fs, directory, journal, 'FAILED', {
      error: { code: 'INTERRUPTED', details: [from] },
    });
  }
  await releaseLock(fs, journal.lock, exportId);
  return { exportId, from, to, actions };
}

/** Parcourt les journaux d'exportation et récupère chaque opération interrompue. */
export async function recoverExports(
  fs: FileSystem,
  runtime: string,
  options: { crashAt?: string } = {},
): Promise<RecoveryAction[]> {
  const root = join(runtime, 'exports');
  if (!(await fs.exists(root))) return [];
  const results: RecoveryAction[] = [];
  for (const exportId of (await fs.readdir(root)).sort()) {
    const result = await recoverOne(fs, runtime, exportId, options.crashAt);
    if (result) results.push(result);
  }
  return results;
}
