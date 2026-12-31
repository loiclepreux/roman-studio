import { createHash } from 'node:crypto';

import { z } from 'zod';

import { AppError, defineCommand, type ModuleDefinition } from '@roman-studio/core';
import { anchorText } from '@roman-studio/shared';

import {
  ANCHOR_CONTEXT,
  ANNOTATION_AUTHOR,
  ANNOTATION_BODY_MAX,
  blocksById,
  sceneIds,
  type AnnotationStore,
  type StoredAnchor,
} from './annotations.ts';
import type { ManuscriptStore } from './store.ts';
import { uuidSchema } from './tree.ts';

/**
 * Module « annotations » (L12.04 ; REQ-FUN-032.01 à 032.04 ; description
 * docs/project/l12-spec.md, § 6.3) : notes privées et commentaires.
 * Une annotation ne modifie jamais le texte : elle reste possible dans un
 * chapitre verrouillé (point E), mais pas pour un ouvrage à la corbeille.
 */

export interface AnnotationsModuleOptions {
  readonly now?: () => string;
  readonly author?: string;
}

const bodySchema = z.string().max(ANNOTATION_BODY_MAX);
const offsetSchema = z.number().int().min(0).max(10_000_000);
const passageSchema = {
  blockId: uuidSchema,
  from: offsetSchema,
  to: offsetSchema,
  quote: z.string().min(1).max(100_000),
};

const sha256 = (value: string) => createHash('sha256').update(value, 'utf8').digest('hex');

export function annotationsModule(
  annotations: AnnotationStore,
  manuscripts: ManuscriptStore,
  options: AnnotationsModuleOptions = {},
): ModuleDefinition {
  const now = options.now ?? (() => new Date().toISOString());
  const author = options.author ?? ANNOTATION_AUTHOR;

  /** Ouvrage hors corbeille et sa révision publiée. */
  const activeHead = async (manuscriptId: string) => {
    const entry = await manuscripts.entry(manuscriptId);

    if (entry.trashed) {
      throw new AppError('CONFLICT', 'Cet ouvrage est dans la corbeille : restaurez-le d’abord.');
    }

    return manuscripts.head(manuscriptId);
  };

  /** Annotation d'un ouvrage hors corbeille. */
  const activeRecord = async (annotationId: string) => {
    const record = annotations.get(annotationId);
    await activeHead(record.manuscriptId);
    return record;
  };

  /**
   * Passage vérifié dans la révision publiée : le texte doit être
   * enregistré avant d'être commenté (l'écran enregistre d'abord).
   */
  const anchorIn = async (
    manuscriptId: string,
    passage: { blockId: string; from: number; to: number; quote: string },
  ): Promise<StoredAnchor> => {
    const head = await activeHead(manuscriptId);
    const node = blocksById(head.state).get(passage.blockId);
    const text = node === undefined ? undefined : anchorText(node);

    if (text === undefined || passage.to <= passage.from) {
      throw new AppError('CONFLICT', 'Passage introuvable : enregistrez puis réessayez.');
    }

    if (text.slice(passage.from, passage.to) !== passage.quote) {
      throw new AppError('CONFLICT', 'Le passage a changé : enregistrez puis réessayez.');
    }

    return {
      blockId: passage.blockId,
      revisionId: head.revision.revisionId,
      from: passage.from,
      to: passage.to,
      quote: passage.quote,
      prefix: text.slice(Math.max(0, passage.from - ANCHOR_CONTEXT), passage.from),
      suffix: text.slice(passage.to, passage.to + ANCHOR_CONTEXT),
      quoteHash: sha256(passage.quote),
      state: 'attached',
    };
  };

  const requireScene = async (manuscriptId: string, sceneId: string) => {
    const head = await activeHead(manuscriptId);

    if (!sceneIds(head.state).has(sceneId)) {
      throw new AppError('NOT_FOUND', 'Scène introuvable dans cet ouvrage.');
    }
  };

  return {
    id: 'annotations',
    commands: [
      defineCommand({
        name: 'annotations:list',
        mutates: false,
        payload: z.strictObject({ manuscriptId: uuidSchema }),
        async handle({ manuscriptId }) {
          await manuscripts.entry(manuscriptId);
          return { annotations: annotations.list(manuscriptId) };
        },
      }),
      defineCommand({
        name: 'annotations:events',
        mutates: false,
        payload: z.strictObject({ annotationId: uuidSchema }),
        handle({ annotationId }) {
          return Promise.resolve({ events: annotations.events(annotationId) });
        },
      }),
      defineCommand({
        // Note privée attachée à une scène (REQ-FUN-032.01 ; choix A).
        name: 'annotations:createNote',
        mutates: true,
        payload: z.strictObject({
          manuscriptId: uuidSchema,
          sceneId: uuidSchema,
          body: bodySchema,
        }),
        async handle({ manuscriptId, sceneId, body }) {
          await requireScene(manuscriptId, sceneId);
          return {
            annotation: annotations.createNote({ manuscriptId, sceneId, body, author, now: now() }),
          };
        },
      }),
      defineCommand({
        // Commentaire sur un passage d'un paragraphe (REQ-FUN-032.02 ; point D).
        name: 'annotations:createComment',
        mutates: true,
        payload: z.strictObject({ manuscriptId: uuidSchema, ...passageSchema, body: bodySchema }),
        async handle({ manuscriptId, body, ...passage }) {
          const anchor = await anchorIn(manuscriptId, passage);
          return {
            annotation: annotations.createComment({
              manuscriptId,
              anchor,
              body,
              author,
              now: now(),
            }),
          };
        },
      }),
      defineCommand({
        name: 'annotations:edit',
        mutates: true,
        payload: z.strictObject({ annotationId: uuidSchema, body: bodySchema }),
        async handle({ annotationId, body }) {
          await activeRecord(annotationId);
          return { annotation: annotations.editBody(annotationId, body, author, now()) };
        },
      }),
      defineCommand({
        // Résoudre ou rouvrir (REQ-FUN-032.03 ; choix B).
        name: 'annotations:setStatus',
        mutates: true,
        payload: z.strictObject({
          annotationId: uuidSchema,
          status: z.enum(['open', 'resolved']),
        }),
        async handle({ annotationId, status }) {
          await activeRecord(annotationId);
          return { annotation: annotations.setStatus(annotationId, status, author, now()) };
        },
      }),
      defineCommand({
        // « Rattacher à la sélection » ou « Garder le nouveau texte » (REQ-FUN-032.04).
        name: 'annotations:reattach',
        mutates: true,
        payload: z.strictObject({
          annotationId: uuidSchema,
          ...passageSchema,
          reason: z.enum(['reattached', 'quote_accepted']),
        }),
        async handle({ annotationId, reason, ...passage }) {
          const record = await activeRecord(annotationId);
          const anchor = await anchorIn(record.manuscriptId, passage);
          return {
            annotation: annotations.reattach(annotationId, anchor, reason, author, now()),
          };
        },
      }),
      defineCommand({
        // Note d'une scène supprimée, rattachée à une autre (point F).
        name: 'annotations:moveNote',
        mutates: true,
        payload: z.strictObject({ annotationId: uuidSchema, sceneId: uuidSchema }),
        async handle({ annotationId, sceneId }) {
          const record = await activeRecord(annotationId);
          await requireScene(record.manuscriptId, sceneId);
          return { annotation: annotations.moveNote(annotationId, sceneId, author, now()) };
        },
      }),
      defineCommand({
        // Suppression définitive, confirmée à l'écran.
        name: 'annotations:delete',
        mutates: true,
        payload: z.strictObject({ annotationId: uuidSchema }),
        async handle({ annotationId }) {
          await activeRecord(annotationId);
          annotations.delete(annotationId);
          return { deleted: true };
        },
      }),
    ],
  };
}
