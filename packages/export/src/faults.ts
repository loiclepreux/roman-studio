/**
 * Points d'interruption de l'exportation (L09.01 ; REQ-FUN-064.04).
 *
 * En fonctionnement normal, `checkpoint` ne fait que vérifier l'annulation.
 * Dans les essais, un processus enfant reçoit `crashAt` : il s'arrête
 * brutalement au point désigné, sans nettoyage, comme lors d'une coupure.
 */
import { ExportError, exportMessage } from './errors.ts';

export const EXPORT_POINTS = [
  'export:partial',
  'export:validate',
  'export:aside',
  'export:publish',
  'export:cleanup',
] as const;

export type ExportPoint = (typeof EXPORT_POINTS)[number] | 'recovery:run';

export interface ExportControl {
  readonly signal?: AbortSignal | undefined;
  /** Arrêt brutal au point désigné (essais uniquement). */
  readonly crashAt?: ExportPoint | undefined;
}

export function checkpoint(point: ExportPoint, control: ExportControl | undefined): void {
  if (control?.crashAt === point) {
    process.kill(process.pid, 'SIGKILL');
    // Sous Windows, l'arrêt peut ne pas être immédiat : rien ne continue.
    for (;;) {
      // attente de l'arrêt
    }
  }
}

/** L'annulation n'est plus possible une fois la publication commencée. */
export function throwIfCancelled(control: ExportControl | undefined): void {
  if (control?.signal?.aborted === true) {
    throw new ExportError('CANCELLED', exportMessage('CANCELLED'));
  }
}
