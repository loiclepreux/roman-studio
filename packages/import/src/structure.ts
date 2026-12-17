import { blockPlainText, type BlockNode } from '@roman-studio/shared';

import type { UpgradedBlock } from './upgrade.ts';

/**
 * Découpage en chapitres et scènes (L07.01, décision de l'auteur du
 * 2026-12-17) : un Titre 1 ouvre un chapitre, un Titre 2 une scène. Le
 * texte d'un titre devient le nom du chapitre ou de la scène. Sans Titre 2,
 * le chapitre a une seule scène ; le texte placé avant le premier Titre 1
 * va dans un chapitre « Début ».
 */

export const START_CHAPTER = 'Début';
const MAX_TITLE = 200;

export interface ImportedScene {
  readonly title: string;
  readonly blocks: UpgradedBlock[];
}

export interface ImportedChapter {
  readonly title: string;
  readonly scenes: ImportedScene[];
}

export interface ImportedManuscript {
  readonly chapters: ImportedChapter[];
  /** Vrai si aucun Titre 1 n'a été trouvé (tout le texte est dans « Début »). */
  readonly noChapter: boolean;
  /** Titres mis en forme (gras, italique…) : le nom garde le texte seul. */
  readonly formattedTitles: number;
}

function titleOf(node: BlockNode): string {
  return blockPlainText(node).replace(/\s+/gu, ' ').trim().slice(0, MAX_TITLE);
}

function levelOf(node: BlockNode): number | undefined {
  return node.type === 'heading' ? (node.attrs as { level: number }).level : undefined;
}

/** Bloc sans contenu (paragraphe vide) : ne justifie pas un chapitre « Début ». */
function isEmpty(block: UpgradedBlock): boolean {
  return (
    block.node.type === 'paragraph' &&
    blockPlainText(block.node).trim() === '' &&
    !(
      'content' in block.node && (block.node.content ?? []).some((inline) => inline.type === 'note')
    )
  );
}

export function splitManuscript(blocks: readonly UpgradedBlock[]): ImportedManuscript {
  const chapters: { title: string; scenes: { title: string; blocks: UpgradedBlock[] }[] }[] = [];
  let noChapter = true;
  let formattedTitles = 0;

  const currentScene = () => {
    let chapter = chapters.at(-1);

    if (chapter === undefined) {
      chapter = { title: START_CHAPTER, scenes: [] };
      chapters.push(chapter);
    }

    let scene = chapter.scenes.at(-1);

    if (scene === undefined) {
      scene = { title: '', blocks: [] };
      chapter.scenes.push(scene);
    }

    return scene;
  };

  for (const block of blocks) {
    const level = levelOf(block.node);

    if ((level === 1 || level === 2) && titleOf(block.node) !== '') {
      const formatted = JSON.stringify(block.node).includes('"marks"');
      formattedTitles += formatted ? 1 : 0;

      if (level === 1) {
        noChapter = false;
        chapters.push({ title: titleOf(block.node), scenes: [] });
      } else {
        if (chapters.length === 0) {
          chapters.push({ title: START_CHAPTER, scenes: [] });
        }

        chapters.at(-1)?.scenes.push({ title: titleOf(block.node), blocks: [] });
      }

      continue;
    }

    currentScene().blocks.push(block);
  }

  // Un chapitre « Début » vide (paragraphes vides seulement) est retiré.
  const first = chapters[0];

  if (
    first !== undefined &&
    first.title === START_CHAPTER &&
    chapters.length > 1 &&
    first.scenes.every((scene) => scene.title === '' && scene.blocks.every(isEmpty))
  ) {
    chapters.shift();
  }

  // Un chapitre sans scène (deux Titre 1 de suite) reçoit une scène vide ;
  // une scène vide implicite avant le premier Titre 2 est retirée.
  for (const chapter of chapters) {
    if (chapter.scenes.length > 1) {
      const [opening] = chapter.scenes;

      if (opening !== undefined && opening.title === '' && opening.blocks.every(isEmpty)) {
        chapter.scenes.shift();
      }
    }

    if (chapter.scenes.length === 0) {
      chapter.scenes.push({ title: '', blocks: [] });
    }
  }

  return { chapters, noChapter, formattedTitles };
}
