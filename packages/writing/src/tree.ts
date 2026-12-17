import { z } from 'zod';

import { AppError } from '@roman-studio/core';
import { rsBlockSchema, type RsBlock } from '@roman-studio/shared';

/**
 * Arbre d'un manuscrit à une révision donnée : chapitres ordonnés, scènes
 * ordonnées, blocs RS-DOC ordonnés (modèle D07). Les identifiants sont
 * stables d'une révision à l'autre.
 */

export const SCENE_STATUSES = ['draft', 'revision', 'final'] as const;

export type SceneStatus = (typeof SCENE_STATUSES)[number];

export const uuidSchema = z
  .string()
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u);

/** Titre de chapitre ou de scène : peut être vide (« Sans titre »). */
export const titleSchema = z.string().max(200);

/** Titre de projet ou de manuscrit : jamais vide. */
export const nameSchema = z
  .string()
  .max(200)
  .refine((value) => value.trim() !== '', { message: 'Le titre ne peut pas être vide.' });

export const MAX_CHAPTERS = 1000;
export const MAX_SCENES_PER_CHAPTER = 1000;
export const MAX_BLOCKS_PER_SCENE = 20_000;

export interface SceneState {
  readonly id: string;
  readonly title: string;
  readonly status: SceneStatus;
  readonly blocks: readonly RsBlock[];
}

export interface ChapterState {
  readonly id: string;
  readonly title: string;
  /** Chapitre verrouillé (L06.04 ; REQ-FUN-028.02) ; absent = modifiable. */
  readonly locked?: true;
  readonly scenes: readonly SceneState[];
}

export interface ManuscriptState {
  readonly chapters: readonly ChapterState[];
}

export const sceneStateSchema = z.strictObject({
  id: uuidSchema,
  title: titleSchema,
  status: z.enum(SCENE_STATUSES),
  blocks: z.array(rsBlockSchema).max(MAX_BLOCKS_PER_SCENE),
});

export const chapterStateSchema = z.strictObject({
  id: uuidSchema,
  title: titleSchema,
  locked: z.literal(true).optional(),
  scenes: z.array(sceneStateSchema).max(MAX_SCENES_PER_CHAPTER),
});

export const manuscriptStateSchema = z.strictObject({
  chapters: z.array(chapterStateSchema).max(MAX_CHAPTERS),
});

export const EMPTY_MANUSCRIPT: ManuscriptState = { chapters: [] };

/**
 * Contrôles qu'aucun schéma ne peut exprimer seul : chaque identifiant
 * n'apparaît qu'une fois dans tout l'arbre (un bloc ne peut pas être dans
 * deux scènes, ni une scène dans deux chapitres).
 */
export function assertValidTree(state: ManuscriptState): void {
  const parsed = manuscriptStateSchema.safeParse(state);

  if (!parsed.success) {
    throw new AppError('INVALID', 'Arbre du manuscrit invalide.', { cause: parsed.error });
  }

  const seen = new Set<string>();
  const claim = (id: string) => {
    if (seen.has(id)) {
      throw new AppError('INVALID', 'Identifiant en double dans le manuscrit.');
    }

    seen.add(id);
  };

  for (const chapter of state.chapters) {
    claim(chapter.id);

    for (const scene of chapter.scenes) {
      claim(scene.id);

      for (const block of scene.blocks) {
        claim(block.id);
      }
    }
  }
}
