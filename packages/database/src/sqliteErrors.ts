import { AppError } from '@roman-studio/core';

/**
 * Erreurs de stockage traduites pour l'utilisateur (REQ-FUN-010.04,
 * CA-075.02, L04.02a).
 *
 * Disque plein : SQLite annule l'instruction ou toute la transaction ;
 * rien n'est écrit à moitié et la dernière révision enregistrée reste
 * lisible. L'utilisateur reçoit un message explicite, sans chemin ni
 * détail technique. L'erreur reste « réessayable » (IO_ERROR) : une fois
 * de la place libérée, la même commande peut être renvoyée.
 */
export const DISK_FULL_MESSAGE =
  "Espace disque insuffisant : la modification n'a pas été enregistrée. " +
  'La dernière version enregistrée est intacte. Libérez de la place puis réessayez.';

/** Code SQLite principal « base ou disque plein ». */
const SQLITE_FULL = 13;

/** Code principal d'une erreur SQLite (sans la partie étendue), sinon undefined. */
export function sqlitePrimaryCode(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('errcode' in error)) {
    return undefined;
  }

  const code = (error as { errcode: unknown }).errcode;
  return typeof code === 'number' ? code & 0xff : undefined;
}

export function isDiskFull(error: unknown): boolean {
  if (sqlitePrimaryCode(error) === SQLITE_FULL) {
    return true;
  }

  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code: unknown }).code === 'ENOSPC'
  );
}

/** Remplace une erreur « disque plein » par une AppError explicite ; sinon inchangée. */
export function translateStorageError(error: unknown): unknown {
  if (error instanceof AppError || !isDiskFull(error)) {
    return error;
  }

  return new AppError('IO_ERROR', DISK_FULL_MESSAGE, { cause: error });
}
