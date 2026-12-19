import { z } from 'zod';

import { AppError, defineCommand, type ModuleDefinition } from '@roman-studio/core';

import {
  checkLocation,
  folderName,
  locationMessage,
  type LocationContext,
} from './workspaceLocation.ts';

/**
 * Module « location » (L09.04 ; REQ-FUN-076.03) : où ranger les romans,
 * au premier lancement.
 *
 * - location:get : nom du dossier actuel (jamais le chemin, D46), s'il
 *   s'agit du dossier par défaut, si le choix est encore possible (aucun
 *   roman, corbeille comprise) et si l'on vient d'en changer.
 * - location:choose : fenêtre de Windows, puis contrôle du dossier ; le
 *   chemin reste dans le processus principal.
 * - location:apply : le dossier retenu est inscrit, puis l'application
 *   redémarre dessus. Rien n'est déplacé.
 */

export interface LocationModuleDependencies {
  readonly current: string;
  readonly isDefault: boolean;
  /** Premier démarrage après un changement de dossier. */
  readonly moved: boolean;
  readonly context: () => LocationContext;
  /** Aucun roman dans l'espace actuel, corbeille comprise. */
  readonly isEmpty: () => Promise<boolean>;
  readonly chooseFolder: () => Promise<string | undefined>;
  /** Inscrit le dossier retenu (réglages de l'application). */
  readonly save: (folder: string) => Promise<void>;
  /** Redémarre l'application, après la réponse à la fenêtre. */
  readonly restart: () => void;
}

export function locationModule(dependencies: LocationModuleDependencies): ModuleDefinition {
  let chosen: string | undefined;

  const ensureEmpty = async () => {
    if (!(await dependencies.isEmpty())) {
      throw new AppError(
        'FORBIDDEN',
        'Vos romans sont déjà rangés dans ce dossier : il ne peut plus changer ici.',
      );
    }
  };

  return {
    id: 'location',
    commands: [
      defineCommand({
        name: 'location:get',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          return {
            name: folderName(dependencies.current),
            isDefault: dependencies.isDefault,
            changeable: await dependencies.isEmpty(),
            moved: dependencies.moved,
          };
        },
      }),
      defineCommand({
        name: 'location:choose',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          await ensureEmpty();
          const folder = await dependencies.chooseFolder();

          if (folder === undefined) {
            throw new AppError('CANCELLED', 'Choix du dossier annulé.');
          }

          const problem = await checkLocation(folder, dependencies.context());

          if (problem !== undefined) {
            chosen = undefined;
            throw new AppError('INVALID', locationMessage(problem));
          }

          chosen = folder;
          return { name: folderName(folder), same: folder === dependencies.current };
        },
      }),
      defineCommand({
        name: 'location:apply',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          const folder = chosen;

          if (folder === undefined) {
            throw new AppError('INVALID', 'Choisissez d’abord un dossier.');
          }

          await ensureEmpty();
          const problem = await checkLocation(folder, dependencies.context());

          if (problem !== undefined) {
            chosen = undefined;
            throw new AppError('INVALID', locationMessage(problem));
          }

          try {
            await dependencies.save(folder);
          } catch {
            throw new AppError('IO_ERROR', 'Le choix du dossier n’a pas pu être enregistré.');
          }

          chosen = undefined;
          dependencies.restart();
          return { restarting: true, name: folderName(folder) };
        },
      }),
    ],
  };
}
