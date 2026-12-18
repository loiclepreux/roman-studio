import { z } from 'zod';

import { toBackupError, type BackupErrorCode, type BackupService } from '@roman-studio/backup';
import { AppError, defineCommand, type ModuleDefinition } from '@roman-studio/core';

/**
 * Module « backups » (L08.03 ; REQ-FUN-073.01).
 *
 * - backups:run : sauvegarde immédiate (après celle en cours, s'il y en a
 *   une) ; l'écran « Sauvegardes » viendra avec L08.04.
 * - backups:list : sauvegardes complètes des deux dossiers, la plus
 *   récente en premier (nom de fichier, date, taille, emplacements).
 * - backups:status : dernière sauvegarde, sauvegarde en cours, et échec
 *   d'une sauvegarde automatique à signaler à l'auteur.
 * - backups:dismiss : l'auteur a pris connaissance de l'échec signalé.
 *
 * Écran « Sauvegardes » (L08.04 ; REQ-FUN-073.03) :
 * - backups:folders : dossier local et second dossier. Seule exception à
 *   la règle « jamais de chemin transmis à la fenêtre » (choix de l'auteur
 *   du 2026-12-18) : l'auteur voit où sont ses sauvegardes, dans
 *   Réglages. Ces chemins ne vont jamais au journal.
 * - backups:chooseSecondary : choix du second dossier dans la fenêtre du
 *   système, contrôlé avant d'être retenu ; backups:removeSecondary arrête
 *   les copies sans rien effacer.
 * - backups:open : ouvre un des deux dossiers dans l'explorateur.
 *
 * Restauration (L08.05 ; REQ-FUN-073.04) :
 * - backups:restore : relit et extrait la sauvegarde dans la zone isolée,
 *   sauvegarde l'état actuel, inscrit la bascule, puis redémarre
 *   l'application ; la bascule a lieu au démarrage, base fermée.
 * - backups:dismissRestore : l'auteur a lu le message de restauration.
 */

export interface BackupsModuleDependencies {
  readonly service: BackupService;
  /** Dossier local des sauvegardes. */
  readonly destination: string;
  /** Fenêtre de choix de dossier du système ; undefined si l'auteur annule. */
  readonly chooseFolder: () => Promise<string | undefined>;
  /** Ouvre un dossier dans l'explorateur ; renvoie un message d'erreur, vide si tout va bien. */
  readonly openFolder: (folder: string) => Promise<string>;
  /** Redémarre l'application, une fois la réponse envoyée à la fenêtre. */
  readonly restart: () => void;
  /** Reprise du démarrage terminée. */
  readonly ready: Promise<void>;
}

const MESSAGES: Partial<Record<BackupErrorCode, string>> = {
  NO_SPACE: 'Espace insuffisant pour la sauvegarde. Vos sauvegardes précédentes sont intactes.',
  PERMISSION:
    'Le dossier des sauvegardes est en lecture seule. Vos sauvegardes précédentes sont intactes.',
  DESTINATION_UNAVAILABLE: 'Le dossier des sauvegardes est introuvable.',
};

const RESTORE_MESSAGES: Partial<Record<BackupErrorCode, string>> = {
  INVALID_ARCHIVE:
    'Cette sauvegarde est abîmée : restauration refusée. Votre espace actuel est intact.',
  INTEGRITY: 'Cette sauvegarde est abîmée : restauration refusée. Votre espace actuel est intact.',
  INVALID_MANIFEST:
    'Cette sauvegarde est abîmée : restauration refusée. Votre espace actuel est intact.',
  UNSAFE_ARCHIVE:
    'Cette sauvegarde est abîmée : restauration refusée. Votre espace actuel est intact.',
  INCOMPATIBLE:
    'Cette sauvegarde vient d’une version plus récente de Roman Studio : restauration refusée.',
  NO_SPACE: 'Espace insuffisant pour préparer la restauration. Votre espace actuel est intact.',
  LOCKED: 'Une restauration attend déjà le redémarrage.',
  DESTINATION_UNAVAILABLE: 'Cette sauvegarde est introuvable : actualisez la liste.',
};

/** Restauration refusée, en clair ; l'espace actuel n'a pas été touché. */
function restoreError(error: unknown): AppError {
  const failure = toBackupError(error, 'IO_ERROR', 'Restauration impossible.');
  return new AppError(
    failure.code === 'LOCKED' ? 'LOCKED' : 'IO_ERROR',
    RESTORE_MESSAGES[failure.code] ??
      'La restauration n’a pas pu être préparée. Votre espace actuel est intact.',
  );
}

/** Refus du second dossier, en clair. */
function secondaryError(error: unknown): AppError {
  const failure = toBackupError(error, 'IO_ERROR', 'Dossier refusé.');

  if (failure.code === 'DESTINATION_FORBIDDEN') {
    return new AppError('INVALID', failure.message);
  }

  if (failure.code === 'PERMISSION') {
    return new AppError('INVALID', 'Ce dossier est en lecture seule : choisissez-en un autre.');
  }

  if (failure.code === 'DESTINATION_UNAVAILABLE') {
    return new AppError('INVALID', 'Ce dossier est introuvable : choisissez-en un autre.');
  }

  return new AppError('IO_ERROR', 'Ce dossier ne peut pas être utilisé.');
}

/** Erreur de sauvegarde traduite pour la fenêtre, sans chemin ni détail technique. */
function toAppError(error: unknown): AppError {
  const failure = toBackupError(error, 'IO_ERROR', 'Échec de la sauvegarde.');

  if (failure.code === 'CANCELLED') {
    return new AppError('CANCELLED', 'Sauvegarde annulée.');
  }

  if (failure.code === 'LOCKED') {
    return new AppError('LOCKED', 'Base occupée : réessayez dans un instant.');
  }

  return new AppError(
    'IO_ERROR',
    MESSAGES[failure.code] ?? 'La sauvegarde a échoué. Vos sauvegardes précédentes sont intactes.',
  );
}

export function backupsModule(dependencies: BackupsModuleDependencies): ModuleDefinition {
  const { service, destination, ready } = dependencies;

  const folders = () => ({
    local: destination,
    secondary: service.secondary ?? null,
    lastCopy:
      service.lastCopy === undefined ? null : { at: service.lastCopy.at, ok: service.lastCopy.ok },
  });

  return {
    id: 'backups',
    commands: [
      defineCommand({
        name: 'backups:run',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          await ready;

          try {
            const result = await service.run('manual');
            return {
              name: result.name,
              createdAt: result.manifest.createdAt,
              files: result.files,
              bytes: result.archiveBytes,
              deleted: result.deleted.length,
            };
          } catch (error) {
            throw toAppError(error);
          }
        },
      }),
      defineCommand({
        name: 'backups:list',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          await ready;
          return {
            backups: (await service.list()).map((item) => ({
              name: item.name,
              createdAt: item.createdAt.toISOString(),
              bytes: item.bytes,
              local: item.local,
              secondary: item.secondary,
              kept: item.kept,
            })),
          };
        },
      }),
      defineCommand({
        name: 'backups:status',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          await ready;
          const last = await service.lastBackupAt();
          const failure = service.failure;
          const restore = service.restoreNotice;
          return {
            lastAt: last?.toISOString() ?? null,
            running: service.running,
            failure:
              failure === undefined
                ? null
                : { at: failure.at, trigger: failure.trigger, reason: failure.reason },
            restore:
              restore === undefined
                ? null
                : {
                    outcome: restore.outcome,
                    restoredAt: restore.restoredAt,
                    safetyAt: restore.safetyAt ?? null,
                  },
          };
        },
      }),
      defineCommand({
        name: 'backups:dismiss',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          await ready;
          await service.dismissFailure();
          return { dismissed: true };
        },
      }),
      defineCommand({
        name: 'backups:dismissRestore',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          await ready;
          await service.dismissRestore();
          return { dismissed: true };
        },
      }),
      defineCommand({
        name: 'backups:restore',
        mutates: false,
        payload: z.strictObject({
          name: z.string().regex(/^roman-studio-\d{8}-\d{6}-[0-9a-f]{8}\.rsbackup$/u),
          from: z.enum(['local', 'secondary']),
        }),
        async handle({ name, from }) {
          await ready;
          let result;

          try {
            result = await service.restore(name, from);
          } catch (error) {
            throw restoreError(error);
          }

          dependencies.restart();
          return { restoredAt: result.restoredAt };
        },
      }),
      defineCommand({
        name: 'backups:folders',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          await ready;
          return folders();
        },
      }),
      defineCommand({
        name: 'backups:chooseSecondary',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          await ready;
          const folder = await dependencies.chooseFolder();

          if (folder === undefined) {
            throw new AppError('CANCELLED', 'Choix du dossier annulé.');
          }

          try {
            await service.setSecondary(folder);
          } catch (error) {
            throw secondaryError(error);
          }

          return folders();
        },
      }),
      defineCommand({
        name: 'backups:removeSecondary',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          await ready;
          await service.removeSecondary();
          return folders();
        },
      }),
      defineCommand({
        name: 'backups:open',
        mutates: false,
        payload: z.strictObject({ folder: z.enum(['local', 'secondary']) }),
        async handle({ folder }) {
          await ready;
          const target = folder === 'local' ? destination : service.secondary;

          if (target === undefined || (await dependencies.openFolder(target)) !== '') {
            throw new AppError('NOT_FOUND', 'Dossier introuvable.');
          }

          return { opened: true };
        },
      }),
    ],
  };
}
