/**
 * Modifications de structure (L06.04 ; REQ-FUN-028.01) : scinder,
 * fusionner, déplacer des scènes. Fonctions pures qui produisent la liste
 * des modifications envoyées au domaine ; les blocs gardent toujours leur
 * identifiant (ils sont déplacés, jamais recréés).
 */

export interface StructureScene {
  readonly id: string;
  readonly title: string;
  readonly status: string;
  readonly blocks: readonly { readonly id: string }[];
}

export interface StructureChapter {
  readonly id: string;
  readonly title: string;
  readonly locked?: boolean | undefined;
  readonly scenes: readonly StructureScene[];
}

export type SceneStatus = 'draft' | 'revision' | 'final';

export const STATUS_LABELS: Readonly<Record<SceneStatus, string>> = {
  draft: 'Brouillon',
  revision: 'Révision',
  final: 'Final',
};

export type StructureChange =
  | {
      readonly op: 'addScene';
      readonly chapterId: string;
      readonly sceneId: string;
      readonly title: string;
      readonly status: SceneStatus;
      readonly index: number;
    }
  | {
      readonly op: 'moveBlock';
      readonly blockId: string;
      readonly sceneId: string;
      readonly index: number;
    }
  | { readonly op: 'removeScene'; readonly sceneId: string }
  | {
      readonly op: 'moveScene';
      readonly sceneId: string;
      readonly chapterId: string;
      readonly index: number;
    };

/** Titre de la seconde partie d'une scène scindée (200 caractères au plus). */
export function continuationTitle(title: string): string {
  const base = title.trim() === '' ? 'Sans titre' : title;
  return `${base.slice(0, 190).trimEnd()} (suite)`;
}

function locate(chapters: readonly StructureChapter[], sceneId: string) {
  for (const chapter of chapters) {
    const position = chapter.scenes.findIndex((scene) => scene.id === sceneId);
    const scene = chapter.scenes[position];

    if (scene !== undefined) {
      return { chapter, scene, position };
    }
  }

  return undefined;
}

/**
 * Scinder : le bloc `fromBlockId` et ceux qui le suivent partent dans une
 * nouvelle scène, juste après. Refusé (undefined) au premier bloc : la
 * première partie ne serait pas une scène.
 */
export function splitScene(
  chapters: readonly StructureChapter[],
  sceneId: string,
  fromBlockId: string,
  newSceneId: string,
): StructureChange[] | undefined {
  const found = locate(chapters, sceneId);
  const from = found?.scene.blocks.findIndex((block) => block.id === fromBlockId) ?? -1;

  if (found === undefined || from <= 0) {
    return undefined;
  }

  return [
    {
      op: 'addScene',
      chapterId: found.chapter.id,
      sceneId: newSceneId,
      title: continuationTitle(found.scene.title),
      status: found.scene.status as SceneStatus,
      index: found.position + 1,
    },
    ...found.scene.blocks.slice(from).map((block, index) => ({
      op: 'moveBlock' as const,
      blockId: block.id,
      sceneId: newSceneId,
      index,
    })),
  ];
}

/** Scène qui suit dans le même chapitre, s'il y en a une. */
export function nextScene(
  chapters: readonly StructureChapter[],
  sceneId: string,
): StructureScene | undefined {
  const found = locate(chapters, sceneId);
  return found?.chapter.scenes[found.position + 1];
}

/**
 * Fusionner avec la scène suivante du même chapitre : ses blocs sont
 * ajoutés à la fin, puis la scène vidée est retirée.
 */
export function mergeWithNext(
  chapters: readonly StructureChapter[],
  sceneId: string,
): StructureChange[] | undefined {
  const found = locate(chapters, sceneId);
  const next = nextScene(chapters, sceneId);

  if (found === undefined || next === undefined) {
    return undefined;
  }

  return [
    ...next.blocks.map((block, index) => ({
      op: 'moveBlock' as const,
      blockId: block.id,
      sceneId,
      index: found.scene.blocks.length + index,
    })),
    { op: 'removeScene', sceneId: next.id },
  ];
}

/** Monter ou descendre une scène dans son chapitre. */
export function shiftScene(
  chapters: readonly StructureChapter[],
  sceneId: string,
  direction: -1 | 1,
): StructureChange[] | undefined {
  const found = locate(chapters, sceneId);
  const target = (found?.position ?? 0) + direction;

  if (found === undefined || target < 0 || target >= found.chapter.scenes.length) {
    return undefined;
  }

  return [{ op: 'moveScene', sceneId, chapterId: found.chapter.id, index: target }];
}

/** Déplacer une scène à la fin d'un autre chapitre. */
export function moveSceneTo(
  chapters: readonly StructureChapter[],
  sceneId: string,
  chapterId: string,
): StructureChange[] | undefined {
  const found = locate(chapters, sceneId);
  const target = chapters.find((chapter) => chapter.id === chapterId);

  if (found === undefined || target === undefined || target.id === found.chapter.id) {
    return undefined;
  }

  return [{ op: 'moveScene', sceneId, chapterId, index: target.scenes.length }];
}
