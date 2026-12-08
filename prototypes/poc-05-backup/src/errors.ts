/**
 * Erreurs typées de sauvegarde et de restauration.
 * Les messages ne contiennent jamais de contenu de manuscrit (journaux expurgés).
 */
export const BACKUP_ERROR_CODES = [
  'INVALID_ARCHIVE',
  'INVALID_MANIFEST',
  'UNSAFE_ARCHIVE',
  'INTEGRITY',
  'INCOMPATIBLE',
  'DESTINATION_UNAVAILABLE',
  'DESTINATION_FORBIDDEN',
  'NO_SPACE',
  'PERMISSION',
  'LOCKED',
  'IO_ERROR',
  'CANCELLED',
  'SOURCE_INVALID',
] as const;

export type BackupErrorCode = (typeof BACKUP_ERROR_CODES)[number];

export class BackupError extends Error {
  override readonly name = 'BackupError';

  readonly code: BackupErrorCode;

  constructor(code: BackupErrorCode, message: string, options: { cause?: unknown } = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.code = code;
  }
}

export function isBackupError(error: unknown, code?: BackupErrorCode): error is BackupError {
  return error instanceof BackupError && (code === undefined || error.code === code);
}

const SYSTEM_CODES: Record<string, BackupErrorCode> = {
  ENOSPC: 'NO_SPACE',
  EDQUOT: 'NO_SPACE',
  EACCES: 'PERMISSION',
  EPERM: 'PERMISSION',
  EROFS: 'PERMISSION',
  EBUSY: 'LOCKED',
  ENOENT: 'DESTINATION_UNAVAILABLE',
  ENOTDIR: 'DESTINATION_UNAVAILABLE',
  EIO: 'IO_ERROR',
  ABORT_ERR: 'CANCELLED',
};

/** Convertit une erreur système en erreur typée, sans perdre la cause. */
export function toBackupError(
  error: unknown,
  fallback: BackupErrorCode,
  message: string,
): BackupError {
  if (error instanceof BackupError) {
    return error;
  }

  const code = (error as { code?: unknown } | null)?.code;
  const mapped = typeof code === 'string' ? SYSTEM_CODES[code] : undefined;

  if (error instanceof Error && error.name === 'AbortError') {
    return new BackupError('CANCELLED', 'Opération annulée.', { cause: error });
  }

  if (/database is locked|SQLITE_BUSY/iu.test(error instanceof Error ? error.message : '')) {
    return new BackupError('LOCKED', 'Base de données occupée.', { cause: error });
  }

  return new BackupError(mapped ?? fallback, message, { cause: error });
}
