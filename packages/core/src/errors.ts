import {
  ERROR_MESSAGE_MAX_LENGTH,
  RETRYABLE_CODES,
  RsDocError,
  type ErrorCode,
  type ErrorPayload,
} from '@roman-studio/shared';

/**
 * Erreur applicative typée (codes communs de l'annexe A13).
 *
 * Le message est destiné à l'utilisateur : il ne doit contenir ni chemin,
 * ni secret, ni contenu du manuscrit. Il est en outre nettoyé avant
 * d'être renvoyé à la fenêtre (REQ-FUN-010.04).
 */
export class AppError extends Error {
  override readonly name = 'AppError';

  readonly code: ErrorCode;

  readonly retryable: boolean;

  constructor(code: ErrorCode, message: string, options: { cause?: unknown } = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });

    this.code = code;
    this.retryable = RETRYABLE_CODES.has(code);
  }
}

export function isAppError(error: unknown, code?: ErrorCode): error is AppError {
  return error instanceof AppError && (code === undefined || error.code === code);
}

const WINDOWS_PATH = /[A-Za-z]:\\[^\s'"«»]*/gu;
const UNC_PATH = /\\\\[^\s'"«»]+/gu;
const POSIX_PATH = /(?<![\w.])\/(?:[^\s/'"«»]+\/)+[^\s'"«»]*/gu;

/** Retire les chemins et borne la longueur d'un message destiné à la fenêtre. */
export function sanitizeMessage(message: string): string {
  const cleaned = message
    .replace(UNC_PATH, '[chemin]')
    .replace(WINDOWS_PATH, '[chemin]')
    .replace(POSIX_PATH, '[chemin]')
    .replace(/\s+/gu, ' ')
    .trim();

  return cleaned.length > ERROR_MESSAGE_MAX_LENGTH
    ? `${cleaned.slice(0, ERROR_MESSAGE_MAX_LENGTH - 1)}…`
    : cleaned;
}

/**
 * Convertit n'importe quelle erreur en erreur A13 sûre.
 *
 * Les erreurs non prévues ne laissent passer ni leur message ni leur
 * trace : elles deviennent un IO_ERROR générique.
 */
export function toErrorPayload(error: unknown, requestId: string): ErrorPayload {
  if (error instanceof AppError) {
    return {
      code: error.code,
      message: sanitizeMessage(error.message),
      requestId,
      retryable: error.retryable,
    };
  }

  if (error instanceof RsDocError) {
    return {
      code: 'INVALID',
      message: sanitizeMessage(error.message),
      requestId,
      retryable: false,
    };
  }

  return {
    code: 'IO_ERROR',
    message: "L'opération n'a pas pu aboutir.",
    requestId,
    retryable: true,
  };
}
