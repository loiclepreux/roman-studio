/**
 * Erreurs typées de l'exportation DOCX. Les messages ne contiennent
 * jamais de texte documentaire (journaux expurgés, EXP-DOCX-190).
 */
export const EXPORT_ERROR_CODES = [
  'SOURCE_NOT_FOUND',
  'SOURCE_INVALID',
  'SOURCE_CHANGED',
  'PERMISSION',
  'LOCKED',
  'NO_SPACE',
  'IO_ERROR',
  'DESTINATION_FORBIDDEN',
  'DESTINATION_EXISTS',
  'DESTINATION_CHANGED',
  'DESTINATION_UNAVAILABLE',
  'LIMIT_EXCEEDED',
  'EXPORT_BLOCKED',
  'NOT_CONFIRMED',
  'CONFIRMATION_INVALID',
  'GENERATION_FAILED',
  'VALIDATION_FAILED',
  'WORKER_FAILED',
  'CANCELLED',
  'INVALID_STATE',
  'PROFILE_INVALID',
] as const;

export type ExportErrorCode = (typeof EXPORT_ERROR_CODES)[number];

export class ExportError extends Error {
  readonly code: ExportErrorCode;
  readonly details: readonly string[];

  constructor(
    code: ExportErrorCode,
    message: string,
    options?: { cause?: unknown; details?: readonly string[] },
  ) {
    super(message, options?.cause === undefined ? undefined : { cause: options.cause });
    this.name = 'ExportError';
    this.code = code;
    this.details = options?.details ?? [];
  }
}

export function isExportError(error: unknown, code?: ExportErrorCode): error is ExportError {
  return error instanceof ExportError && (code === undefined || error.code === code);
}

const SYSTEM: Record<string, ExportErrorCode> = {
  ENOENT: 'DESTINATION_UNAVAILABLE',
  EACCES: 'PERMISSION',
  EPERM: 'PERMISSION',
  EBUSY: 'LOCKED',
  ENOSPC: 'NO_SPACE',
  EDQUOT: 'NO_SPACE',
  EIO: 'IO_ERROR',
};

export function toExportError(
  error: unknown,
  fallback: ExportErrorCode,
  message: string,
): ExportError {
  if (error instanceof ExportError) return error;
  if (error instanceof Error && error.name === 'AbortError')
    return new ExportError('CANCELLED', 'Exportation annulée.', { cause: error });
  let current: unknown = error;
  for (let depth = 0; depth < 8 && current; depth += 1) {
    if (typeof current === 'object' && 'code' in current && typeof current.code === 'string') {
      const mapped = SYSTEM[current.code];
      if (mapped) return new ExportError(mapped, message, { cause: error });
    }
    current = current instanceof Error ? current.cause : undefined;
  }
  return new ExportError(fallback, message, { cause: error });
}
