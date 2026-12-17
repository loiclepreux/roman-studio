import { z } from 'zod';

import { AppError } from '@roman-studio/core';
import { anyBlockNodeSchema, createRsBlock, type RsBlock } from '@roman-studio/shared';

import {
  assertValidTree,
  SCENE_STATUSES,
  titleSchema,
  uuidSchema,
  type ChapterState,
  type ManuscriptState,
  type SceneState,
} from './tree.ts';

/**
 * Modifications applicables à une révision pour obtenir la suivante.
 * L'application est pure : elle ne touche à aucun stockage et produit un
 * nouvel arbre, validé (REQ-FUN-011.01).
 */

const index = z.number().int().min(0);

export const changeSchema = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('setBlock'), blockId: uuidSchema, node: anyBlockNodeSchema }),
  z.strictObject({
    op: z.literal('insertBlock'),
    sceneId: uuidSchema,
    blockId: uuidSchema.optional(),
    index: index.optional(),
    node: anyBlockNodeSchema,
  }),
  z.strictObject({ op: z.literal('removeBlock'), blockId: uuidSchema }),
  z.strictObject({ op: z.literal('moveBlock'), blockId: uuidSchema, sceneId: uuidSchema, index }),
  z.strictObject({
    op: z.literal('addChapter'),
    chapterId: uuidSchema.optional(),
    title: titleSchema,
    index: index.optional(),
  }),
  z.strictObject({ op: z.literal('renameChapter'), chapterId: uuidSchema, title: titleSchema }),
  z.strictObject({ op: z.literal('moveChapter'), chapterId: uuidSchema, index }),
  z.strictObject({ op: z.literal('removeChapter'), chapterId: uuidSchema }),
  z.strictObject({ op: z.literal('setChapterLock'), chapterId: uuidSchema, locked: z.boolean() }),
  z.strictObject({
    op: z.literal('addScene'),
    chapterId: uuidSchema,
    sceneId: uuidSchema.optional(),
    title: titleSchema,
    status: z.enum(SCENE_STATUSES).optional(),
    index: index.optional(),
  }),
  z.strictObject({ op: z.literal('renameScene'), sceneId: uuidSchema, title: titleSchema }),
  z.strictObject({
    op: z.literal('setSceneStatus'),
    sceneId: uuidSchema,
    status: z.enum(SCENE_STATUSES),
  }),
  z.strictObject({
    op: z.literal('moveScene'),
    sceneId: uuidSchema,
    chapterId: uuidSchema,
    index,
  }),
  z.strictObject({ op: z.literal('removeScene'), sceneId: uuidSchema }),
]);

export type Change = z.infer<typeof changeSchema>;

export const MAX_CHANGES = 1000;

export const changesSchema = z.array(changeSchema).min(1).max(MAX_CHANGES);

function notFound(what: string): AppError {
  return new AppError('NOT_FOUND', `${what} introuvable dans la révision.`);
}

function insertAt<T>(items: readonly T[], item: T, position: number | undefined): T[] {
  const copy = [...items];
  copy.splice(position === undefined ? copy.length : Math.min(position, copy.length), 0, item);
  return copy;
}

/** Arbre modifiable le temps d'appliquer une série de modifications. */
interface Draft {
  chapters: DraftChapter[];
}

interface DraftChapter {
  id: string;
  title: string;
  locked: boolean;
  scenes: DraftScene[];
}

interface DraftScene {
  id: string;
  title: string;
  status: SceneState['status'];
  blocks: RsBlock[];
}

function toDraft(state: ManuscriptState): Draft {
  return {
    chapters: state.chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      locked: chapter.locked === true,
      scenes: chapter.scenes.map((scene) => ({ ...scene, blocks: [...scene.blocks] })),
    })),
  };
}

function findChapter(draft: Draft, chapterId: string) {
  const position = draft.chapters.findIndex((chapter) => chapter.id === chapterId);
  const chapter = draft.chapters[position];

  if (chapter === undefined) {
    throw notFound('Chapitre');
  }

  return { chapter, position };
}

function findScene(draft: Draft, sceneId: string) {
  for (const chapter of draft.chapters) {
    const position = chapter.scenes.findIndex((scene) => scene.id === sceneId);
    const scene = chapter.scenes[position];

    if (scene !== undefined) {
      return { chapter, scene, position };
    }
  }

  throw notFound('Scène');
}

function findBlock(draft: Draft, blockId: string) {
  for (const chapter of draft.chapters) {
    for (const scene of chapter.scenes) {
      const position = scene.blocks.findIndex((block) => block.id === blockId);

      if (position >= 0) {
        return { chapter, scene, position };
      }
    }
  }

  throw notFound('Bloc');
}

/**
 * Chapitres que la modification touche (L06.04 ; CA-028.02) : un chapitre
 * verrouillé refuse toute modification de son contenu, de ses scènes et de
 * son titre. Restent permis : le déplacer dans le plan, le déverrouiller,
 * ajouter un autre chapitre.
 */
function touchedChapters(draft: Draft, change: Change): DraftChapter[] {
  switch (change.op) {
    case 'setBlock':
    case 'removeBlock':
      return [findBlock(draft, change.blockId).chapter];
    case 'insertBlock':
    case 'renameScene':
    case 'setSceneStatus':
    case 'removeScene':
      return [findScene(draft, change.sceneId).chapter];
    case 'moveBlock':
      return [findBlock(draft, change.blockId).chapter, findScene(draft, change.sceneId).chapter];
    case 'moveScene':
      return [
        findScene(draft, change.sceneId).chapter,
        findChapter(draft, change.chapterId).chapter,
      ];
    case 'addScene':
    case 'renameChapter':
    case 'removeChapter':
      return [findChapter(draft, change.chapterId).chapter];
    case 'addChapter':
    case 'moveChapter':
    case 'setChapterLock':
      return [];
  }
}

function assertUnlocked(draft: Draft, change: Change): void {
  const locked = touchedChapters(draft, change).find((chapter) => chapter.locked);

  if (locked !== undefined) {
    const name = locked.title.trim() === '' ? 'sans titre' : `« ${locked.title} »`;
    throw new AppError(
      'CONFLICT',
      `Le chapitre ${name} est verrouillé : déverrouillez-le pour le modifier.`,
    );
  }
}

function apply(draft: Draft, change: Change, newId: () => string): void {
  assertUnlocked(draft, change);

  switch (change.op) {
    case 'setBlock': {
      const { scene, position } = findBlock(draft, change.blockId);
      scene.blocks[position] = createRsBlock(change.blockId, change.node);
      return;
    }
    case 'insertBlock': {
      const { scene } = findScene(draft, change.sceneId);
      const block = createRsBlock(change.blockId ?? newId(), change.node);
      scene.blocks = insertAt(scene.blocks, block, change.index);
      return;
    }
    case 'removeBlock': {
      const { scene, position } = findBlock(draft, change.blockId);
      scene.blocks.splice(position, 1);
      return;
    }
    case 'moveBlock': {
      const source = findBlock(draft, change.blockId);
      const { scene: target } = findScene(draft, change.sceneId);
      const [block] = source.scene.blocks.splice(source.position, 1);

      if (block !== undefined) {
        target.blocks = insertAt(target.blocks, block, change.index);
      }

      return;
    }
    case 'addChapter':
      draft.chapters = insertAt(
        draft.chapters,
        { id: change.chapterId ?? newId(), title: change.title, locked: false, scenes: [] },
        change.index,
      );
      return;
    case 'renameChapter':
      findChapter(draft, change.chapterId).chapter.title = change.title;
      return;
    case 'moveChapter': {
      const { chapter, position } = findChapter(draft, change.chapterId);
      draft.chapters.splice(position, 1);
      draft.chapters = insertAt(draft.chapters, chapter, change.index);
      return;
    }
    case 'removeChapter':
      draft.chapters.splice(findChapter(draft, change.chapterId).position, 1);
      return;
    case 'setChapterLock':
      findChapter(draft, change.chapterId).chapter.locked = change.locked;
      return;
    case 'addScene': {
      const { chapter } = findChapter(draft, change.chapterId);
      chapter.scenes = insertAt(
        chapter.scenes,
        {
          id: change.sceneId ?? newId(),
          title: change.title,
          status: change.status ?? 'draft',
          blocks: [],
        },
        change.index,
      );
      return;
    }
    case 'renameScene':
      findScene(draft, change.sceneId).scene.title = change.title;
      return;
    case 'setSceneStatus':
      findScene(draft, change.sceneId).scene.status = change.status;
      return;
    case 'moveScene': {
      const source = findScene(draft, change.sceneId);
      const { chapter: target } = findChapter(draft, change.chapterId);
      source.chapter.scenes.splice(source.position, 1);
      target.scenes = insertAt(target.scenes, source.scene, change.index);
      return;
    }
    case 'removeScene': {
      const { chapter, position } = findScene(draft, change.sceneId);
      chapter.scenes.splice(position, 1);
      return;
    }
  }
}

/** Applique les modifications dans l'ordre et renvoie le nouvel arbre validé. */
export function applyChanges(
  state: ManuscriptState,
  changes: readonly Change[],
  newId: () => string,
): ManuscriptState {
  const draft = toDraft(state);

  for (const change of changes) {
    apply(draft, change, newId);
  }

  const result: ManuscriptState = {
    chapters: draft.chapters.map((chapter): ChapterState => ({
      id: chapter.id,
      title: chapter.title,
      ...(chapter.locked ? { locked: true as const } : {}),
      scenes: chapter.scenes,
    })),
  };
  assertValidTree(result);
  return result;
}
