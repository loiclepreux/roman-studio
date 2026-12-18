/**
 * Erreurs typées de l'exportation (L09). Les messages ne contiennent
 * jamais de texte de l'auteur ni de chemin.
 */

export const EXPORT_ERROR_CODES = [
  'INVALID',
  'BLOCKED',
  'SOURCE_CHANGED',
  'DESTINATION_EXISTS',
  'DESTINATION_CHANGED',
  'DESTINATION_UNAVAILABLE',
  'PERMISSION',
  'NO_SPACE',
  'LOCKED',
  'VALIDATION_FAILED',
  'CANCELLED',
  'IO_ERROR',
] as const;

export type ExportErrorCode = (typeof EXPORT_ERROR_CODES)[number];

export class ExportError extends Error {
  override readonly name = 'ExportError';

  readonly code: ExportErrorCode;

  constructor(code: ExportErrorCode, message: string, options: { cause?: unknown } = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
    this.code = code;
  }
}

const SYSTEM_CODES: Record<string, ExportErrorCode> = {
  ENOSPC: 'NO_SPACE',
  EDQUOT: 'NO_SPACE',
  EACCES: 'PERMISSION',
  EPERM: 'PERMISSION',
  EROFS: 'PERMISSION',
  EBUSY: 'LOCKED',
  ENOENT: 'DESTINATION_UNAVAILABLE',
  ENOTDIR: 'DESTINATION_UNAVAILABLE',
  EEXIST: 'DESTINATION_EXISTS',
};

const MESSAGES: Record<ExportErrorCode, string> = {
  INVALID: 'Demande d’exportation invalide.',
  BLOCKED: 'Le roman contient un élément qui empêche l’exportation.',
  SOURCE_CHANGED: 'Le roman ou une de ses images a changé : relancez l’exportation.',
  DESTINATION_EXISTS: 'Un fichier porte déjà ce nom.',
  DESTINATION_CHANGED: 'Le fichier de destination a changé depuis votre choix.',
  DESTINATION_UNAVAILABLE: 'Dossier de destination introuvable.',
  PERMISSION: 'Écriture refusée dans ce dossier.',
  NO_SPACE: 'Espace insuffisant pour l’exportation.',
  LOCKED: 'Le fichier de destination est ouvert dans un autre programme.',
  VALIDATION_FAILED: 'Le document produit n’a pas passé la vérification : rien n’a été publié.',
  CANCELLED: 'Exportation annulée.',
  IO_ERROR: 'Échec de l’exportation.',
};

/** Toute erreur devient une erreur d'exportation, sans détail système. */
export function toExportError(error: unknown, fallback: ExportErrorCode = 'IO_ERROR'): ExportError {
  if (error instanceof ExportError) {
    return error;
  }

  const system = (error as NodeJS.ErrnoException | undefined)?.code;
  const code = (system === undefined ? undefined : SYSTEM_CODES[system]) ?? fallback;
  return new ExportError(code, MESSAGES[code], { cause: error });
}

export function exportMessage(code: ExportErrorCode): string {
  return MESSAGES[code];
}
