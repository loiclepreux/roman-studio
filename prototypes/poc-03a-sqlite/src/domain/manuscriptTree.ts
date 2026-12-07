import { z } from 'zod';

import { blockNodeSchema, type BlockNode } from './rsBlock.ts';
import { DomainError } from './errors.ts';

/**
 * Arbre éditorial canonique d'une révision :
 * manuscrit → chapitres → scènes → blocs.
 */

export const SCENE_STATUSES = ['draft', 'revision', 'final'] as const;

export type SceneStatus = (typeof SCENE_STATUSES)[number];

const id = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u);

const title = z.string().max(200);

export const blockInputSchema = z.strictObject({
  id: id.optional(),
  node: blockNodeSchema,
});

export const sceneInputSchema = z.strictObject({
  id: id.optional(),
  title,
  status: z.enum(SCENE_STATUSES).default('draft'),
  blocks: z.array(blockInputSchema).max(100000),
});

export const chapterInputSchema = z.strictObject({
  id: id.optional(),
  title,
  scenes: z.array(sceneInputSchema).max(10000),
});

export const manuscriptInputSchema = z.strictObject({
  chapters: z.array(chapterInputSchema).max(10000),
});

export type BlockInput = z.input<typeof blockInputSchema>;
export type SceneInput = z.input<typeof sceneInputSchema>;
export type ChapterInput = z.input<typeof chapterInputSchema>;
export type ManuscriptInput = z.input<typeof manuscriptInputSchema>;

export type ParsedManuscriptInput = z.output<typeof manuscriptInputSchema>;

/**
 * Structure de travail interne : un bloc porte soit un nouveau contenu
 * (`node`), soit la version existante à réutiliser (`versionId`).
 */
export interface DraftBlock {
  id?: string | undefined;
  node?: BlockNode | undefined;
  versionId?: string | undefined;
}

export interface DraftScene {
  id?: string | undefined;
  title: string;
  status?: SceneStatus | undefined;
  blocks: DraftBlock[];
}

export interface DraftChapter {
  id?: string | undefined;
  title: string;
  scenes: DraftScene[];
}

export interface DraftManuscript {
  chapters: DraftChapter[];
}

/** Contrôles structurels d'un brouillon (identifiants uniques, titres, contenu). */
export function checkDraft(draft: DraftManuscript): void {
  const seen = new Set<string>();

  const register = (value: string | undefined): void => {
    if (value === undefined) {
      return;
    }

    if (seen.has(value)) {
      throw new DomainError('INVALID', 'Identifiant présent plusieurs fois dans la structure.');
    }

    seen.add(value);
  };

  const checkTitle = (title: string): void => {
    if (title.length > 200) {
      throw new DomainError('INVALID', 'Titre trop long.');
    }
  };

  for (const chapter of draft.chapters) {
    register(chapter.id);
    checkTitle(chapter.title);

    for (const scene of chapter.scenes) {
      register(scene.id);
      checkTitle(scene.title);

      for (const block of scene.blocks) {
        register(block.id);

        if (block.node === undefined && block.versionId === undefined) {
          throw new DomainError('INVALID', 'Bloc sans contenu.');
        }
      }
    }
  }
}

export interface BlockSnapshot {
  id: string;
  versionId: string;
  hash: string;
  text: string;
  node: BlockNode;
}

export interface SceneSnapshot {
  id: string;
  title: string;
  status: SceneStatus;
  blocks: BlockSnapshot[];
}

export interface ChapterSnapshot {
  id: string;
  title: string;
  scenes: SceneSnapshot[];
}

export interface RevisionSnapshot {
  revisionId: string;
  manuscriptId: string;
  projectId: string;
  sequence: number;
  chapters: ChapterSnapshot[];
}

export function parseManuscriptInput(value: unknown): ParsedManuscriptInput {
  const result = manuscriptInputSchema.safeParse(value);

  if (!result.success) {
    const issue = result.error.issues[0];

    throw new DomainError(
      'INVALID',
      `Structure de manuscrit invalide — ${issue ? `${issue.path.join('.')} : ${issue.message}` : ''}`,
      { cause: result.error },
    );
  }

  checkDraft(result.data);

  return result.data;
}

/** Convertit une révision lue en structure réutilisable pour une nouvelle révision. */
export function snapshotToInput(snapshot: RevisionSnapshot): ManuscriptInput {
  return {
    chapters: snapshot.chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      scenes: chapter.scenes.map((scene) => ({
        id: scene.id,
        title: scene.title,
        status: scene.status,
        blocks: scene.blocks.map((block) => ({ id: block.id, node: block.node })),
      })),
    })),
  };
}

export function countWords(text: string): number {
  return text.split(/\s+/u).filter((token) => /[\p{L}\p{N}]/u.test(token)).length;
}
