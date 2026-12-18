/**
 * Points d'interruption (repris du POC-05).
 *
 * En fonctionnement normal, `checkpoint` ne fait que vérifier l'annulation.
 * Dans les essais, un processus enfant reçoit `crashAt` : il s'arrête
 * brutalement au point désigné (aucun bloc `finally`, aucun nettoyage),
 * comme lors d'une coupure de courant.
 */
import { BackupError } from './errors.ts';

export const BACKUP_POINTS = [
  'backup:prepare',
  'backup:sqlite',
  'backup:files',
  'backup:compress',
  'backup:written',
  'backup:verify',
  'backup:publish',
  'backup:rotate',
  'backup:cleanup',
] as const;

/** Copie vers le second dossier (L08.04). */
export const COPY_POINTS = ['copy:write', 'copy:verify', 'copy:publish'] as const;

/** Restauration (L08.05) : préparation, puis bascule au démarrage. */
export const RESTORE_POINTS = [
  'restore:extract',
  'restore:aside',
  'restore:switch',
  'restore:verify',
  'restore:cleanup',
] as const;

export type InterruptionPoint =
  | (typeof BACKUP_POINTS)[number]
  | (typeof COPY_POINTS)[number]
  | (typeof RESTORE_POINTS)[number]
  | 'recovery:run';

export interface RunControl {
  readonly signal?: AbortSignal | undefined;
  /** Arrêt brutal au point désigné (essais uniquement). */
  readonly crashAt?: InterruptionPoint | undefined;
  /** Phase critique : l'annulation est différée jusqu'à sa fin. */
  readonly critical?: boolean;
}

export function checkpoint(point: InterruptionPoint, control: RunControl | undefined): void {
  if (control?.crashAt === point) {
    process.kill(process.pid, 'SIGKILL');
    // Sous Windows, l'arrêt peut ne pas être immédiat : rien ne continue.
    for (;;) {
      // attente de l'arrêt
    }
  }

  if (control?.signal?.aborted === true && control.critical !== true) {
    throw new BackupError('CANCELLED', 'Sauvegarde annulée.');
  }
}
