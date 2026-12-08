/**
 * Points d'interruption déterministes (CORPUS-012, CORPUS-013).
 *
 * En production, `checkpoint` ne fait que vérifier l'annulation. Dans les
 * essais, un processus enfant reçoit `crashAt` : il s'arrête brutalement
 * (`process.exit`, aucun bloc `finally`, aucun nettoyage) au point désigné,
 * comme lors d'une coupure de courant.
 */
import { BackupError } from './errors.ts';

export const BACKUP_POINTS = [
  'backup:prepare',
  'backup:sqlite',
  'backup:assets',
  'backup:hash',
  'backup:compress',
  'backup:write',
  'backup:verify',
  'backup:publish',
  'backup:rotate',
  'backup:cleanup',
] as const;

export const RESTORE_POINTS = [
  'restore:prepare',
  'restore:manifest',
  'restore:extract-sqlite',
  'restore:extract-assets',
  'restore:verify-hashes',
  'restore:verify-logic',
  'restore:recovery-copy',
  'restore:before-switch',
  'restore:switch',
  'restore:after-commit',
  'restore:cleanup',
  'recovery:run',
] as const;

export type InterruptionPoint = (typeof BACKUP_POINTS)[number] | (typeof RESTORE_POINTS)[number];

export interface RunControl {
  signal?: AbortSignal | undefined;
  /** Arrêt brutal au point désigné (essais uniquement). */
  crashAt?: InterruptionPoint | undefined;
  /** Phase critique : l'annulation est différée jusqu'à sa fin. */
  critical?: boolean;
}

export function checkpoint(point: InterruptionPoint, control: RunControl | undefined): void {
  if (control?.crashAt === point) {
    process.exit(137);
  }

  if (control?.signal?.aborted && !control.critical) {
    throw new BackupError('CANCELLED', 'Opération annulée.');
  }
}
