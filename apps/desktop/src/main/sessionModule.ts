import { z } from 'zod';

import { defineCommand, type ModuleDefinition } from '@roman-studio/core';
import type { SqliteSettingsStore } from '@roman-studio/database';
import { uuidSchema } from '@roman-studio/writing';

/**
 * Module « session » (L05.04 ; REQ-FUN-019.04, 005.01).
 *
 * - La session ne retient que l'atelier ouvert et l'identifiant du roman
 *   ouvert, jamais de texte. Au démarrage, la bibliothèque propose de la
 *   reprendre ; rien ne s'ouvre sans l'auteur. Un roman disparu n'est pas
 *   proposé.
 * - L'assistant de premier lancement est marqué terminé une fois pour
 *   toutes ; il peut être revu depuis les Réglages.
 */

/** Pages que la session peut rouvrir. */
export const SESSION_PAGES = ['accueil', 'ecriture', 'reglages'] as const;

const SESSION_KEY = 'session';
const ONBOARDING_KEY = 'onboarding';

const storedSessionSchema = z.strictObject({
  page: z.enum(SESSION_PAGES),
  manuscriptId: uuidSchema.nullable(),
});

export interface SessionModuleDependencies {
  readonly settings: SqliteSettingsStore;
  /** Titre d'un roman de la bibliothèque, ou undefined s'il n'existe plus. */
  readonly novelTitle: (
    manuscriptId: string,
  ) => Promise<{ title: string; projectId: string } | undefined>;
}

export function sessionModule({
  settings,
  novelTitle,
}: SessionModuleDependencies): ModuleDefinition {
  return {
    id: 'session',
    commands: [
      defineCommand({
        name: 'session:get',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          const parsed = storedSessionSchema.safeParse(settings.get(SESSION_KEY));
          const onboardingDone = settings.get(ONBOARDING_KEY) === 'done';

          if (!parsed.success || parsed.data.manuscriptId === null) {
            return { resume: null, onboardingDone };
          }

          const novel = await novelTitle(parsed.data.manuscriptId);

          return {
            resume:
              novel === undefined
                ? null
                : {
                    page: parsed.data.page,
                    manuscriptId: parsed.data.manuscriptId,
                    projectId: novel.projectId,
                    title: novel.title,
                  },
            onboardingDone,
          };
        },
      }),
      defineCommand({
        name: 'session:save',
        mutates: true,
        payload: storedSessionSchema,
        handle(session) {
          settings.set(SESSION_KEY, session);
          return Promise.resolve({ saved: true });
        },
      }),
      defineCommand({
        name: 'session:completeOnboarding',
        mutates: true,
        payload: z.strictObject({}),
        handle() {
          settings.set(ONBOARDING_KEY, 'done');
          return Promise.resolve({ onboardingDone: true });
        },
      }),
      defineCommand({
        name: 'session:resetOnboarding',
        mutates: true,
        payload: z.strictObject({}),
        handle() {
          settings.delete(ONBOARDING_KEY);
          return Promise.resolve({ onboardingDone: false });
        },
      }),
    ],
  };
}
