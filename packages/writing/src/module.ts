import { randomUUID } from 'node:crypto';

import { z } from 'zod';

import {
  AppError,
  defineCommand,
  type CommandContext,
  type ModuleDefinition,
} from '@roman-studio/core';

import { createRsBlock, queryWords } from '@roman-studio/shared';

import {
  ANCHOR_STATES,
  reconcileAnchors,
  type AnnotationStore,
  type EditorAnchorReport,
} from './annotations.ts';
import { applyChanges, changesSchema } from './changes.ts';
import { FIND_LIMIT, findInManuscript } from './find.ts';
import { planReplacement, STALE_PREVIEW } from './replace.ts';
import { LIBRARY_VIEWS, NOVEL_KINDS, type ManuscriptStore } from './store.ts';
import { nameSchema, uuidSchema, type ManuscriptState } from './tree.ts';

export interface ManuscriptsModuleOptions {
  readonly now?: () => string;
  readonly newId?: () => string;
  /**
   * Annotations (L12.04) : ancres mises à jour dans la transaction qui
   * publie chaque révision ; copiées avec l'ouvrage dupliqué.
   */
  readonly annotations?: AnnotationStore;
}

/** Ancres publiées par l'éditeur avec le texte (L12.03, L12.04 ; § 7.2). */
const anchorReportsSchema = z
  .array(
    z.strictObject({
      id: uuidSchema,
      blockId: uuidSchema,
      from: z.number().int().min(0).max(10_000_000),
      to: z.number().int().min(0).max(10_000_000),
      quote: z.string().min(1).max(100_000),
      state: z.enum(ANCHOR_STATES),
    }),
  )
  .max(10_000)
  .optional();

const messageSchema = z.string().max(500).optional();

/** Nom d'instantané (L08.01) : 1 à 200 caractères visibles, sans retour à la ligne. */
const snapshotNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(200)
  .refine(
    (value) =>
      ![...value].some((character) => {
        const code = character.charCodeAt(0);
        return code < 0x20 || code === 0x7f;
      }),
  );

/** Nom d'un instantané automatique, raccourci si besoin. */
const autoName = (name: string) => (name.length > 200 ? `${name.slice(0, 199)}…` : name);
const kindSchema = z.enum(NOVEL_KINDS);
const synopsisSchema = z.string().max(5000);

/**
 * Copie d'un état avec de nouveaux identifiants partout (REQ-FUN-025.01) ;
 * `renamed` reçoit l'ancien identifiant de chaque scène et bloc, et le
 * nouveau (copie des annotations, L12.04).
 */
function withNewIds(
  state: ManuscriptState,
  newId: () => string,
  renamed: Map<string, string> = new Map(),
): ManuscriptState {
  const rename = (id: string) => {
    const next = newId();
    renamed.set(id, next);
    return next;
  };

  return {
    chapters: state.chapters.map((chapter) => ({
      ...chapter,
      id: newId(),
      scenes: chapter.scenes.map((scene) => ({
        ...scene,
        id: rename(scene.id),
        blocks: scene.blocks.map((block) => createRsBlock(rename(block.id), block.node)),
      })),
    })),
  };
}

const copyTitle = (title: string) => `${title.slice(0, 190).trim()} (copie)`;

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
  const { annotations } = options;

  /** Ancres après une révision publiée, dans la même transaction (§§ 7.2, 7.3). */
  const reconcile = (
    manuscriptId: string,
    state: ManuscriptState,
    revisionId: string,
    reports: readonly EditorAnchorReport[] = [],
  ) => {
    if (annotations !== undefined) {
      reconcileAnchors(annotations, manuscriptId, state, revisionId, reports, now());
    }
  };

  /** Ouvrage hors corbeille ; sinon CONFLICT (il faut d'abord le restaurer). */
  const activeEntry = async (manuscriptId: string) => {
    const entry = await store.entry(manuscriptId);

    if (entry.trashed) {
      throw new AppError('CONFLICT', 'Cet ouvrage est dans la corbeille : restaurez-le d’abord.');
    }

    return entry;
  };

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
        payload: z.strictObject({
          title: nameSchema,
          kind: kindSchema.default('roman'),
          synopsis: synopsisSchema.default(''),
        }),
        async handle({ title, kind, synopsis }) {
          const projectId = newId();
          const manuscriptId = newId();
          const at = now();
          await store.createProject({ id: projectId, title: title.trim(), now: at });
          await store.createManuscript({
            id: manuscriptId,
            projectId,
            title: title.trim(),
            now: at,
            kind,
            synopsis,
          });
          return { projectId, manuscriptId };
        },
      }),
      defineCommand({
        name: 'manuscripts:library',
        mutates: false,
        payload: z.strictObject({ view: z.enum(LIBRARY_VIEWS).default('active') }),
        async handle({ view }) {
          return { novels: await store.library(view) };
        },
      }),
      defineCommand({
        // Titre, type et synopsis (L06.01 ; REQ-FUN-025.02).
        name: 'manuscripts:updateNovel',
        mutates: true,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          title: nameSchema,
          kind: kindSchema,
          synopsis: synopsisSchema,
        }),
        async handle({ manuscriptId, title, kind, synopsis }) {
          await activeEntry(manuscriptId);
          await store.updateNovel({
            manuscriptId,
            title: title.trim(),
            kind,
            synopsis,
            now: now(),
          });
          return { updated: true };
        },
      }),
      defineCommand({
        // Copie : nouveaux identifiants, texte actuel, sans l'historique (REQ-FUN-025.01).
        name: 'manuscripts:duplicateNovel',
        mutates: true,
        payload: z.strictObject({ manuscriptId: uuidSchema }),
        async handle({ manuscriptId }, context) {
          const source = await activeEntry(manuscriptId);
          const head = await store.head(manuscriptId);
          const projectId = newId();
          const copyId = newId();
          const at = now();
          const title = copyTitle(source.title);

          await store.createProject({ id: projectId, title, now: at });
          await store.createManuscript({
            id: copyId,
            projectId,
            title,
            now: at,
            kind: source.kind,
            synopsis: source.synopsis,
          });

          if (head.state.chapters.length > 0) {
            const renamed = new Map<string, string>();
            const copied = await store.commit({
              manuscriptId: copyId,
              expectedSequence: 1,
              kind: 'edit',
              commandId: context.commandId,
              message: `Copie de « ${source.title} »`,
              state: withNewIds(head.state, newId, renamed),
              now: at,
            });

            if (annotations !== undefined) {
              copyAnnotations(
                annotations,
                manuscriptId,
                copyId,
                renamed,
                copied.revision.revisionId,
                at,
              );
            }
          }

          return { projectId, manuscriptId: copyId };
        },
      }),
      defineCommand({
        name: 'manuscripts:archiveNovel',
        mutates: true,
        payload: z.strictObject({ manuscriptId: uuidSchema, archived: z.boolean() }),
        async handle({ manuscriptId, archived }) {
          await activeEntry(manuscriptId);
          await store.setArchived(manuscriptId, archived, now());
          return { archived };
        },
      }),
      defineCommand({
        // Corbeille et restauration, sans rien effacer (REQ-FUN-025.03).
        name: 'manuscripts:trashNovel',
        mutates: true,
        payload: z.strictObject({ manuscriptId: uuidSchema, trashed: z.boolean() }),
        async handle({ manuscriptId, trashed }) {
          await store.entry(manuscriptId);
          await store.setTrashed(manuscriptId, trashed, now());
          return { trashed };
        },
      }),
      defineCommand({
        // Suppression définitive : depuis la corbeille, titre retapé (REQ-FUN-025.04).
        name: 'manuscripts:purgeNovel',
        mutates: true,
        payload: z.strictObject({ manuscriptId: uuidSchema, confirmTitle: z.string().max(200) }),
        async handle({ manuscriptId, confirmTitle }) {
          const entry = await store.entry(manuscriptId);

          if (!entry.trashed) {
            throw new AppError(
              'CONFLICT',
              'Seul un ouvrage placé dans la corbeille peut être supprimé définitivement.',
            );
          }

          if (confirmTitle.trim() !== entry.title) {
            throw new AppError(
              'INVALID',
              'Le titre retapé ne correspond pas : rien n’a été supprimé.',
            );
          }

          await store.purge(manuscriptId, now());
          return { purged: true };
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
          anchors: anchorReportsSchema,
        }),
        async handle({ manuscriptId, changes, message, anchors }, context) {
          const expectedSequence = expectedRevision(context);
          await activeEntry(manuscriptId);
          const head = await store.head(manuscriptId);

          if (head.revision.sequence !== expectedSequence) {
            throw new AppError('CONFLICT', 'Le manuscrit a été modifié entre-temps.');
          }

          const state = applyChanges(head.state, changes, newId);
          const result = await store.commit({
            manuscriptId,
            expectedSequence,
            kind: 'edit',
            commandId: context.commandId,
            message: message ?? '',
            state,
            now: now(),
          });
          reconcile(manuscriptId, state, result.revision.revisionId, anchors);
          return result;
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
          // Instantané automatique de la version remplacée (RM-069 : avant opération massive).
          await store.createSnapshot({
            snapshotId: newId(),
            manuscriptId,
            sequence: expectedSequence,
            name: `Avant la restauration de la version ${String(sequence)}`,
            origin: 'auto',
            now: now(),
          });

          const result = await store.commit({
            manuscriptId,
            expectedSequence,
            kind: 'restore',
            commandId: context.commandId,
            message: message ?? `Retour à la révision ${String(sequence)}`,
            state: target.state,
            now: now(),
          });
          reconcile(manuscriptId, target.state, result.revision.revisionId);
          return result;
        },
      }),
      defineCommand({
        // Historique paginé et instantanés (L08.01 ; REQ-FUN-069.01, 069.02).
        name: 'manuscripts:versions',
        mutates: false,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          before: z.number().int().min(1).optional(),
          limit: z.number().int().min(1).max(100).optional(),
        }),
        async handle({ manuscriptId, before, limit }) {
          const page = await store.historyPage(manuscriptId, before, limit ?? 50);
          return { ...page, snapshots: await store.snapshots(manuscriptId) };
        },
      }),
      defineCommand({
        name: 'manuscripts:createSnapshot',
        mutates: true,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          sequence: z.number().int().min(1),
          name: snapshotNameSchema,
        }),
        async handle({ manuscriptId, sequence, name }) {
          await activeEntry(manuscriptId);
          return store.createSnapshot({
            snapshotId: newId(),
            manuscriptId,
            sequence,
            name,
            origin: 'manual',
            now: now(),
          });
        },
      }),
      defineCommand({
        name: 'manuscripts:renameSnapshot',
        mutates: true,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          snapshotId: uuidSchema,
          name: snapshotNameSchema,
        }),
        async handle({ manuscriptId, snapshotId, name }) {
          await activeEntry(manuscriptId);
          return store.renameSnapshot(manuscriptId, snapshotId, name, now());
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
        // Rechercher dans tout le roman (L07.04 ; REQ-FUN-033.01).
        name: 'manuscripts:find',
        mutates: false,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          query: z
            .string()
            .max(200)
            .refine((value) => value.trim() !== ''),
          matchCase: z.boolean().optional(),
        }),
        async handle({ manuscriptId, query, matchCase }) {
          const words = queryWords(query);

          if (words.length === 0) {
            throw new AppError('INVALID', 'Tapez au moins une lettre ou un chiffre.');
          }

          await activeEntry(manuscriptId);
          const head = await store.head(manuscriptId);
          const candidates = await store.findBlocks(manuscriptId, words);
          return {
            sequence: head.revision.sequence,
            ...findInManuscript(head.state, query, {
              candidates,
              ...(matchCase === undefined ? {} : { matchCase }),
            }),
          };
        },
      }),
      defineCommand({
        // Remplacement prévisualisé, cas par cas (L07.05 ; REQ-FUN-033.04).
        name: 'manuscripts:replace',
        mutates: true,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          query: z
            .string()
            .max(200)
            .refine((value) => value.trim() !== ''),
          matchCase: z.boolean().optional(),
          replacement: z.string().max(1000),
          occurrenceIds: z.array(z.string().max(200)).min(1).max(FIND_LIMIT),
        }),
        async handle({ manuscriptId, query, matchCase, replacement, occurrenceIds }, context) {
          const expectedSequence = expectedRevision(context);

          const control = [...replacement].some((character) => {
            const code = character.charCodeAt(0);
            return code < 0x20 || code === 0x7f;
          });

          if (control) {
            throw new AppError(
              'INVALID',
              'Le texte de remplacement ne peut contenir ni retour à la ligne ni tabulation.',
            );
          }

          if (queryWords(query).length === 0) {
            throw new AppError('INVALID', 'Tapez au moins une lettre ou un chiffre.');
          }

          await activeEntry(manuscriptId);
          const head = await store.head(manuscriptId);

          if (head.revision.sequence !== expectedSequence) {
            throw new AppError('CONFLICT', STALE_PREVIEW);
          }

          const plan = planReplacement(
            head.state,
            query,
            replacement,
            occurrenceIds,
            matchCase === undefined ? {} : { matchCase },
          );
          await store.createSnapshot({
            snapshotId: newId(),
            manuscriptId,
            sequence: expectedSequence,
            name: autoName(`Avant le remplacement de « ${query.trim()} » par « ${replacement} »`),
            origin: 'auto',
            now: now(),
          });
          const replaced = applyChanges(head.state, plan.changes, newId);
          const result = await store.commit({
            manuscriptId,
            expectedSequence,
            kind: 'edit',
            commandId: context.commandId,
            message:
              `Remplacement de « ${query.trim()} » par « ${replacement} » (${String(plan.replaced)})`.slice(
                0,
                500,
              ),
            state: replaced,
            now: now(),
          });
          reconcile(manuscriptId, replaced, result.revision.revisionId);
          return { ...result, replaced: plan.replaced, previousSequence: expectedSequence };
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

/**
 * Copie des annotations avec l'ouvrage dupliqué (description L12, § 7.4) :
 * mêmes textes et statuts, sur les scènes et blocs copiés. Une note dont
 * la scène n'existe plus, ou un commentaire dont le bloc a disparu, ne
 * peut pas être recopié : il reste dans l'original.
 */
function copyAnnotations(
  annotations: AnnotationStore,
  sourceId: string,
  copyId: string,
  renamed: ReadonlyMap<string, string>,
  revisionId: string,
  now: string,
): void {
  for (const record of annotations.list(sourceId)) {
    if (record.kind === 'note') {
      const sceneId = renamed.get(record.sceneId);

      if (sceneId !== undefined) {
        annotations.createNote({
          manuscriptId: copyId,
          sceneId,
          body: record.body,
          author: record.author,
          now,
        });
      }

      continue;
    }

    const blockId = renamed.get(record.anchor.blockId);

    if (blockId === undefined) {
      continue;
    }

    const copy = annotations.createComment({
      manuscriptId: copyId,
      anchor: { ...record.anchor, blockId, revisionId },
      body: record.body,
      author: record.author,
      now,
    });

    if (record.status === 'resolved') {
      annotations.setStatus(copy.id, 'resolved', record.author, now);
    }
  }
}
