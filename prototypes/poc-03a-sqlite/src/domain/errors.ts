/**
 * Codes d'erreur communs de l'annexe A13 (cahier des charges V5.0).
 */
export const ERROR_CODES = [
  'INVALID',
  'FORBIDDEN',
  'LOCKED',
  'NOT_FOUND',
  'CONFLICT',
  'IO_ERROR',
  'CANCELLED',
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

export class DomainError extends Error {
  override readonly name = 'DomainError';

  readonly code: ErrorCode;

  readonly retryable: boolean;

  constructor(code: ErrorCode, message: string, options: { cause?: unknown } = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });

    this.code = code;
    this.retryable = code === 'CONFLICT' || code === 'IO_ERROR' || code === 'LOCKED';
  }
}

export function isDomainError(error: unknown, code?: ErrorCode): error is DomainError {
  return error instanceof DomainError && (code === undefined || error.code === code);
}

const SQLITE_IO_PATTERN = /disk I\/O|database or disk is full|SQLITE_FULL|SQLITE_IOERR/iu;
const SQLITE_BUSY_PATTERN = /database is locked|SQLITE_BUSY/iu;

function collectMessages(error: unknown, depth = 0): string[] {
  if (depth > 5 || error === undefined || error === null) {
    return [];
  }

  if (error instanceof AggregateError) {
    return [
      error.message,
      ...error.errors.flatMap((item: unknown) => collectMessages(item, depth + 1)),
    ];
  }

  if (error instanceof Error) {
    return [error.message, ...collectMessages(error.cause, depth + 1)];
  }

  return [String(error)];
}

/**
 * Convertit une erreur SQLite en erreur de domaine typée, sans exposer
 * de contenu sensible dans le message.
 */
export function toDomainError(error: unknown, fallbackMessage: string): DomainError {
  if (error instanceof DomainError) {
    return error;
  }

  const message = collectMessages(error).join(' | ');

  if (SQLITE_BUSY_PATTERN.test(message)) {
    return new DomainError('LOCKED', 'Base de données occupée.', { cause: error });
  }

  if (SQLITE_IO_PATTERN.test(message)) {
    return new DomainError('IO_ERROR', 'Erreur d’écriture sur le disque.', { cause: error });
  }

  return new DomainError('INVALID', fallbackMessage, { cause: error });
}
