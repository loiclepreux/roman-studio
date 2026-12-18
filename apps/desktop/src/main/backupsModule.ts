import { join } from 'node:path';

import { z } from 'zod';

import {
  inventory,
  NodeFileSystem,
  toBackupError,
  type BackupErrorCode,
  type BackupService,
} from '@roman-studio/backup';
import { AppError, defineCommand, type ModuleDefinition } from '@roman-studio/core';

/**
 * Module « backups » (L08.03 ; REQ-FUN-073.01).
 *
 * - backups:run : sauvegarde immédiate (après celle en cours, s'il y en a
 *   une) ; l'écran « Sauvegardes » viendra avec L08.04.
 * - backups:list : sauvegardes complètes du dossier, la plus récente en
 *   premier (nom de fichier, date, taille ; jamais de chemin).
 * - backups:status : dernière sauvegarde, sauvegarde en cours, et échec
 *   d'une sauvegarde automatique à signaler à l'auteur.
 * - backups:dismiss : l'auteur a pris connaissance de l'échec signalé.
 */

export interface BackupsModuleDependencies {
  readonly service: BackupService;
  /** Dossier des sauvegardes (jamais transmis à la fenêtre). */
  readonly destination: string;
  /** Reprise du démarrage terminée. */
  readonly ready: Promise<void>;
}

const MESSAGES: Partial<Record<BackupErrorCode, string>> = {
  NO_SPACE: 'Espace insuffisant pour la sauvegarde. Vos sauvegardes précédentes sont intactes.',
  PERMISSION:
    'Le dossier des sauvegardes est en lecture seule. Vos sauvegardes précédentes sont intactes.',
  DESTINATION_UNAVAILABLE: 'Le dossier des sauvegardes est introuvable.',
};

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
  const fs = new NodeFileSystem();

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

          if (!(await fs.exists(destination))) {
            return { backups: [] };
          }

          const items = await inventory(fs, destination, { verify: false });
          const backups = [];

          for (const item of items) {
            if (item.status === 'valid' && item.date !== null) {
              const stats = await fs.stat(join(destination, item.name)).catch(() => undefined);
              backups.push({
                name: item.name,
                createdAt: item.date.toISOString(),
                bytes: stats?.size ?? 0,
                kept: item.protected,
              });
            }
          }

          return { backups };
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
          return {
            lastAt: last?.toISOString() ?? null,
            running: service.running,
            failure:
              failure === undefined
                ? null
                : { at: failure.at, trigger: failure.trigger, reason: failure.reason },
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
    ],
  };
}
