import { randomUUID } from 'node:crypto';

import { z } from 'zod';

import {
  AppError,
  defineCommand,
  type CommandContext,
  type ModuleDefinition,
} from '@roman-studio/core';

import { applyChanges, changesSchema } from './changes.ts';
import type { ManuscriptStore } from './store.ts';
import { nameSchema, uuidSchema } from './tree.ts';

export interface ManuscriptsModuleOptions {
  readonly now?: () => string;
  readonly newId?: () => string;
}

const messageSchema = z.string().max(500).optional();

/** Révision attendue obligatoire pour toute modification (REQ-FUN-014.04). */
function expectedRevision(context: CommandContext): number {
  if (context.expectedRevision === undefined) {
    throw new AppError('INVALID', 'Révision attendue obligatoire pour modifier un manuscrit.');
  }

  return context.expectedRevision;
}

/**
 * Module « manuscripts » (L04.01b) : projets, manuscrits, modifications
 * par révisions immuables, conflit sur révision périmée, annulation par
 * restauration (REQ-FUN-006.04) et recherche.
 */
export function manuscriptsModule(
  store: ManuscriptStore,
  options: ManuscriptsModuleOptions = {},
): ModuleDefinition {
  const now = options.now ?? (() => new Date().toISOString());
  const newId = options.newId ?? (() => randomUUID());

  return {
    id: 'manuscripts',
    commands: [
      defineCommand({
        name: 'manuscripts:createProject',
        mutates: true,
        payload: z.strictObject({ title: nameSchema }),
        async handle({ title }) {
          const projectId = newId();
          await store.createProject({ id: projectId, title: title.trim(), now: now() });
          return { projectId };
        },
      }),
      defineCommand({
        // Nouveau roman (L05.03 ; REQ-FUN-001.02) : projet et manuscrit créés
        // ensemble, dans la même transaction ; sans compte ni réseau.
        name: 'manuscripts:createNovel',
        mutates: true,
        payload: z.strictObject({ title: nameSchema }),
        async handle({ title }) {
          const projectId = newId();
          const manuscriptId = newId();
          const at = now();
          await store.createProject({ id: projectId, title: title.trim(), now: at });
          await store.createManuscript({
            id: manuscriptId,
            projectId,
            title: title.trim(),
            now: at,
          });
          return { projectId, manuscriptId };
        },
      }),
      defineCommand({
        name: 'manuscripts:library',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          return { novels: await store.library() };
        },
      }),
      defineCommand({
        name: 'manuscripts:createManuscript',
        mutates: true,
        payload: z.strictObject({ projectId: uuidSchema, title: nameSchema }),
        async handle({ projectId, title }) {
          const manuscriptId = newId();
          const revision = await store.createManuscript({
            id: manuscriptId,
            projectId,
            title: title.trim(),
            now: now(),
          });
          return { manuscriptId, revision };
        },
      }),
      defineCommand({
        name: 'manuscripts:read',
        mutates: false,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          sequence: z.number().int().min(1).optional(),
        }),
        async handle({ manuscriptId, sequence }) {
          return sequence === undefined
            ? store.head(manuscriptId)
            : store.revision(manuscriptId, sequence);
        },
      }),
      defineCommand({
        name: 'manuscripts:change',
        mutates: true,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          changes: changesSchema,
          message: messageSchema,
        }),
        async handle({ manuscriptId, changes, message }, context) {
          const expectedSequence = expectedRevision(context);
          const head = await store.head(manuscriptId);

          if (head.revision.sequence !== expectedSequence) {
            throw new AppError('CONFLICT', 'Le manuscrit a été modifié entre-temps.');
          }

          return store.commit({
            manuscriptId,
            expectedSequence,
            kind: 'edit',
            commandId: context.commandId,
            message: message ?? '',
            state: applyChanges(head.state, changes, newId),
            now: now(),
          });
        },
      }),
      defineCommand({
        name: 'manuscripts:restore',
        mutates: true,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          sequence: z.number().int().min(1),
          message: messageSchema,
        }),
        async handle({ manuscriptId, sequence, message }, context) {
          const expectedSequence = expectedRevision(context);
          const target = await store.revision(manuscriptId, sequence);

          return store.commit({
            manuscriptId,
            expectedSequence,
            kind: 'restore',
            commandId: context.commandId,
            message: message ?? `Retour à la révision ${String(sequence)}`,
            state: target.state,
            now: now(),
          });
        },
      }),
      defineCommand({
        name: 'manuscripts:history',
        mutates: false,
        payload: z.strictObject({ manuscriptId: uuidSchema }),
        async handle({ manuscriptId }) {
          return { revisions: await store.history(manuscriptId) };
        },
      }),
      defineCommand({
        name: 'manuscripts:search',
        mutates: false,
        payload: z.strictObject({
          projectId: uuidSchema,
          query: z
            .string()
            .max(200)
            .refine((value) => value.trim() !== ''),
          limit: z.number().int().min(1).max(200).optional(),
        }),
        async handle({ projectId, query, limit }) {
          return { hits: await store.search(projectId, query, limit ?? 50) };
        },
      }),
    ],
  };
}
