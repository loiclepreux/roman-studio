import { basename } from 'node:path';

import type { StartupFailureReason } from '@roman-studio/database';

/**
 * Messages affichés quand la base de l'auteur ne peut pas être ouverte
 * (L04.02b). L'application s'arrête alors sans rien écrire dans la base ;
 * elle ne restaure jamais une copie d'elle-même.
 */

export interface StartupMessage {
  readonly title: string;
  readonly message: string;
}

const REASONS: Record<StartupFailureReason, string> = {
  CORRUPTED:
    "La base de vos romans semble endommagée. Roman Studio ne l'a pas modifiée et s'arrête pour la protéger.",
  BACKUP_FAILED:
    "La copie de sécurité préalable à la mise à jour de la base n'a pas pu être faite. La mise à jour n'a pas eu lieu ; vos romans sont intacts.",
  DISK_FULL:
    "Espace disque insuffisant pour ouvrir ou mettre à jour la base. Rien n'a été modifié. Libérez de la place puis relancez Roman Studio.",
  TOO_RECENT:
    'Cette base a été créée par une version plus récente de Roman Studio. Elle n’a pas été modifiée ; installez la dernière version.',
  MIGRATION_FAILED:
    'La mise à jour de la base a échoué. Elle a été annulée : la base est restée dans son état précédent.',
  OPEN_FAILED:
    "La base de vos romans n'a pas pu être ouverte (fichier utilisé par un autre programme ou accès refusé). Rien n'a été modifié.",
};

export function startupFailureMessage(
  reason: StartupFailureReason,
  latestBackup: string | undefined,
  backupDirectory: string,
): StartupMessage {
  const backup =
    latestBackup === undefined
      ? 'Aucune copie avant mise à jour n’est disponible.'
      : `Dernière copie disponible : ${basename(latestBackup)}\nDans le dossier : ${backupDirectory}`;

  return {
    title: 'Roman Studio ne peut pas ouvrir vos romans',
    message: `${REASONS[reason]}\n\n${backup}`,
  };
}
