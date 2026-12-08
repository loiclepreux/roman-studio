/**
 * Erreurs typées de l'importation DOCX : chaque échec est classé, aucun
 * message ne contient de texte documentaire (CRIT-208, journaux expurgés).
 */
export const IMPORT_ERROR_CODES = [
  'NOT_FOUND',
  'PERMISSION',
  'LOCKED',
  'NOT_A_FILE',
  'UNSUPPORTED_FORMAT',
  'ENCRYPTED',
  'INVALID_ARCHIVE',
  'UNSAFE_ARCHIVE',
  'LIMIT_EXCEEDED',
  'INVALID_PACKAGE',
  'INVALID_XML',
  'UNSAFE_XML',
  'SOURCE_CHANGED',
  'NO_SPACE',
  'IO_ERROR',
  'CANCELLED',
  'WORKER_FAILED',
  'INVALID_RSDOC',
  'ACTIVATION_BLOCKED',
  'NOT_CONFIRMED',
  'INVALID_STATE',
  'TRANSACTION_FAILED',
  'STAGING_UNAVAILABLE',
] as const;

export type ImportErrorCode = (typeof IMPORT_ERROR_CODES)[number];

export class ImportError extends Error {
  readonly code: ImportErrorCode;

  constructor(code: ImportErrorCode, message: string, options?: { cause?: unknown }) {
    super(message, options);
    this.name = 'ImportError';
    this.code = code;
  }
}

export function isImportError(error: unknown, code?: ImportErrorCode): error is ImportError {
  return error instanceof ImportError && (code === undefined || error.code === code);
}

const SYSTEM_CODES: Record<string, ImportErrorCode> = {
  ENOENT: 'NOT_FOUND',
  EACCES: 'PERMISSION',
  EPERM: 'PERMISSION',
  EBUSY: 'LOCKED',
  ENOSPC: 'NO_SPACE',
  EDQUOT: 'NO_SPACE',
  EIO: 'IO_ERROR',
  EISDIR: 'NOT_A_FILE',
};

function systemCode(error: unknown): string | undefined {
  let current: unknown = error;

  for (let depth = 0; depth < 8 && current; depth += 1) {
    if (typeof current === 'object' && 'code' in current && typeof current.code === 'string') {
      return current.code;
    }

    current = current instanceof Error ? current.cause : undefined;
  }

  return undefined;
}

/** Convertit toute erreur en erreur typée (frontière des services). */
export function toImportError(
  error: unknown,
  fallback: ImportErrorCode,
  message: string,
): ImportError {
  if (error instanceof ImportError) {
    return error;
  }

  if (error instanceof Error && error.name === 'AbortError') {
    return new ImportError('CANCELLED', 'Importation annulée.', { cause: error });
  }

  const code = systemCode(error);
  const mapped = code === undefined ? undefined : SYSTEM_CODES[code];

  if (
    code?.startsWith('ERR_SQLITE') ||
    (error instanceof Error && /SQLITE_FULL/u.test(error.message))
  ) {
    return new ImportError(/SQLITE_FULL/u.test(String(error)) ? 'NO_SPACE' : fallback, message, {
      cause: error,
    });
  }

  return new ImportError(mapped ?? fallback, message, { cause: error });
}
