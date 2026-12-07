import { z } from 'zod';

import { DomainError } from './errors.ts';
import { newId } from './ids.ts';
import { blockNodeSchema } from './rsBlock.ts';
import {
  SCENE_STATUSES,
  type DraftBlock,
  type DraftChapter,
  type DraftManuscript,
  type DraftScene,
} from './manuscriptTree.ts';

/**
 * Opérations de modification appliquées à une révision pour produire
 * la suivante (charge utile `blockChanges` du canal `manuscript:save`, A13).
 */

const id = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u);
const index = z.number().int().min(0);
const title = z.string().max(200);

export const changeOperationSchema = z.discriminatedUnion('op', [
  z.strictObject({ op: z.literal('setBlock'), blockId: id, node: blockNodeSchema }),
  z.strictObject({
    op: z.literal('insertBlock'),
    sceneId: id,
    blockId: id.optional(),
    index: index.optional(),
    node: blockNodeSchema,
  }),
  z.strictObject({ op: z.literal('removeBlock'), blockId: id }),
  z.strictObject({ op: z.literal('moveBlock'), blockId: id, sceneId: id, index }),
  z.strictObject({
    op: z.literal('addChapter'),
    chapterId: id.optional(),
    title,
    index: index.optional(),
  }),
  z.strictObject({ op: z.literal('renameChapter'), chapterId: id, title }),
  z.strictObject({ op: z.literal('moveChapter'), chapterId: id, index }),
  z.strictObject({ op: z.literal('removeChapter'), chapterId: id }),
  z.strictObject({
    op: z.literal('addScene'),
    chapterId: id,
    sceneId: id.optional(),
    title,
    status: z.enum(SCENE_STATUSES).optional(),
    index: index.optional(),
  }),
  z.strictObject({ op: z.literal('renameScene'), sceneId: id, title }),
  z.strictObject({
    op: z.literal('setSceneStatus'),
    sceneId: id,
    status: z.enum(SCENE_STATUSES),
  }),
  z.strictObject({ op: z.literal('moveScene'), sceneId: id, chapterId: id, index }),
  z.strictObject({ op: z.literal('removeScene'), sceneId: id }),
  z.strictObject({
    op: z.literal('splitScene'),
    sceneId: id,
    atBlockIndex: index,
    newSceneId: id.optional(),
    title,
  }),
  z.strictObject({ op: z.literal('mergeScenes'), sceneId: id, intoSceneId: id }),
]);

export type ChangeOperation = z.input<typeof changeOperationSchema>;

type Chapter = DraftChapter;
type Scene = DraftScene;
type Block = DraftBlock;

function notFound(what: string): DomainError {
  return new DomainError('NOT_FOUND', `${what} introuvable dans la révision.`);
}

function clampIndex(value: number | undefined, length: number): number {
  return value === undefined ? length : Math.min(value, length);
}

class Tree {
  readonly chapters: Chapter[];

  constructor(input: DraftManuscript) {
    this.chapters = structuredClone(input.chapters);
  }

  chapter(chapterId: string): Chapter {
    const chapter = this.chapters.find((item) => item.id === chapterId);

    if (!chapter) {
      throw notFound('Chapitre');
    }

    return chapter;
  }

  scene(sceneId: string): { chapter: Chapter; scene: Scene; index: number } {
    for (const chapter of this.chapters) {
      const index = chapter.scenes.findIndex((scene) => scene.id === sceneId);
      const scene = chapter.scenes[index];

      if (scene) {
        return { chapter, scene, index };
      }
    }

    throw notFound('Scène');
  }

  block(blockId: string): { scene: Scene; block: Block; index: number } {
    for (const chapter of this.chapters) {
      for (const scene of chapter.scenes) {
        const index = scene.blocks.findIndex((block) => block.id === blockId);
        const block = scene.blocks[index];

        if (block) {
          return { scene, block, index };
        }
      }
    }

    throw notFound('Bloc');
  }

  apply(operation: z.output<typeof changeOperationSchema>): void {
    switch (operation.op) {
      case 'setBlock': {
        const { block } = this.block(operation.blockId);
        block.node = operation.node;
        block.versionId = undefined;
        return;
      }
      case 'insertBlock': {
        const { scene } = this.scene(operation.sceneId);
        scene.blocks.splice(clampIndex(operation.index, scene.blocks.length), 0, {
          id: operation.blockId ?? newId(),
          node: operation.node,
        });
        return;
      }
      case 'removeBlock': {
        const { scene, index } = this.block(operation.blockId);
        scene.blocks.splice(index, 1);
        return;
      }
      case 'moveBlock': {
        const source = this.block(operation.blockId);
        const target = this.scene(operation.sceneId).scene;
        source.scene.blocks.splice(source.index, 1);
        target.blocks.splice(clampIndex(operation.index, target.blocks.length), 0, source.block);
        return;
      }
      case 'addChapter': {
        this.chapters.splice(clampIndex(operation.index, this.chapters.length), 0, {
          id: operation.chapterId ?? newId(),
          title: operation.title,
          scenes: [],
        });
        return;
      }
      case 'renameChapter': {
        this.chapter(operation.chapterId).title = operation.title;
        return;
      }
      case 'moveChapter': {
        const chapter = this.chapter(operation.chapterId);
        this.chapters.splice(this.chapters.indexOf(chapter), 1);
        this.chapters.splice(clampIndex(operation.index, this.chapters.length), 0, chapter);
        return;
      }
      case 'removeChapter': {
        const chapter = this.chapter(operation.chapterId);
        this.chapters.splice(this.chapters.indexOf(chapter), 1);
        return;
      }
      case 'addScene': {
        const chapter = this.chapter(operation.chapterId);
        chapter.scenes.splice(clampIndex(operation.index, chapter.scenes.length), 0, {
          id: operation.sceneId ?? newId(),
          title: operation.title,
          status: operation.status ?? 'draft',
          blocks: [],
        });
        return;
      }
      case 'renameScene': {
        this.scene(operation.sceneId).scene.title = operation.title;
        return;
      }
      case 'setSceneStatus': {
        this.scene(operation.sceneId).scene.status = operation.status;
        return;
      }
      case 'moveScene': {
        const source = this.scene(operation.sceneId);
        const target = this.chapter(operation.chapterId);
        source.chapter.scenes.splice(source.index, 1);
        target.scenes.splice(clampIndex(operation.index, target.scenes.length), 0, source.scene);
        return;
      }
      case 'removeScene': {
        const { chapter, index } = this.scene(operation.sceneId);
        chapter.scenes.splice(index, 1);
        return;
      }
      case 'splitScene': {
        const { chapter, scene, index } = this.scene(operation.sceneId);

        if (operation.atBlockIndex > scene.blocks.length) {
          throw new DomainError('INVALID', 'Position de scission hors limites.');
        }

        const moved = scene.blocks.splice(operation.atBlockIndex);

        chapter.scenes.splice(index + 1, 0, {
          id: operation.newSceneId ?? newId(),
          title: operation.title,
          status: scene.status ?? 'draft',
          blocks: moved,
        });
        return;
      }
      case 'mergeScenes': {
        if (operation.sceneId === operation.intoSceneId) {
          throw new DomainError('INVALID', 'Une scène ne peut pas être fusionnée avec elle-même.');
        }

        const source = this.scene(operation.sceneId);
        const target = this.scene(operation.intoSceneId).scene;
        target.blocks.push(...source.scene.blocks);
        source.chapter.scenes.splice(source.chapter.scenes.indexOf(source.scene), 1);
        return;
      }
    }
  }
}

/** Applique une liste d'opérations, dans l'ordre, à une structure de manuscrit. */
export function applyChanges(
  input: DraftManuscript,
  operations: readonly ChangeOperation[],
): DraftManuscript {
  const parsed = z.array(changeOperationSchema).max(10000).safeParse(operations);

  if (!parsed.success) {
    throw new DomainError('INVALID', 'Opérations de modification invalides.', {
      cause: parsed.error,
    });
  }

  const tree = new Tree(input);

  for (const operation of parsed.data) {
    tree.apply(operation);
  }

  return { chapters: tree.chapters };
}
