import { AppError } from '@roman-studio/core';
import {
  editBlockText,
  findMatches,
  replaceInContent,
  replaceInText,
  type FindOptions,
  type TextMatch,
} from '@roman-studio/shared';

import type { Change } from './changes.ts';
import { findInManuscript } from './find.ts';
import type { ManuscriptState } from './tree.ts';

/**
 * Remplacement prévisualisé (L07.05 ; REQ-FUN-033.04) : seules les
 * occurrences choisies par l'auteur sont remplacées. Le résultat est une
 * liste de modifications ordinaires (setBlock, renameChapter,
 * renameScene) : le domaine refuse donc tout chapitre verrouillé.
 */

export const STALE_PREVIEW = 'Le texte a changé : relancez la prévisualisation.';

export interface ReplacementPlan {
  readonly changes: readonly Change[];
  readonly replaced: number;
}

export function planReplacement(
  state: ManuscriptState,
  query: string,
  replacement: string,
  ids: readonly string[],
  options: FindOptions = {},
): ReplacementPlan {
  const chosen = new Set(ids);
  const all = findInManuscript(state, query, { ...options, limit: Number.POSITIVE_INFINITY });
  const known = new Map(all.occurrences.map((occurrence) => [occurrence.id, occurrence]));

  for (const id of chosen) {
    const occurrence = known.get(id);

    if (occurrence === undefined) {
      // Occurrence disparue ou déplacée depuis la prévisualisation.
      throw new AppError('CONFLICT', STALE_PREVIEW);
    }

    if (!occurrence.replaceable) {
      throw new AppError(
        'INVALID',
        'Une occurrence choisie contient un appel de note : remplacez-la à la main.',
      );
    }
  }

  /** Passages choisis d'un texte, pour un lieu donné (« bloc/…/2 », « scene/… »). */
  const rangesOf = (place: string, text: string): TextMatch[] =>
    findMatches(text, query, options).filter((match) =>
      chosen.has(`${place}/${String(match.start)}`),
    );

  const changes: Change[] = [];
  let replaced = 0;

  for (const chapter of state.chapters) {
    const chapterRanges = rangesOf(`chapitre/${chapter.id}`, chapter.title);

    if (chapterRanges.length > 0) {
      replaced += chapterRanges.length;
      changes.push({
        op: 'renameChapter',
        chapterId: chapter.id,
        title: replaceInText(chapter.title, chapterRanges, replacement),
      });
    }

    for (const scene of chapter.scenes) {
      const sceneRanges = rangesOf(`scene/${scene.id}`, scene.title);

      if (sceneRanges.length > 0) {
        replaced += sceneRanges.length;
        changes.push({
          op: 'renameScene',
          sceneId: scene.id,
          title: replaceInText(scene.title, sceneRanges, replacement),
        });
      }

      for (const block of scene.blocks) {
        let position = -1;
        const node = editBlockText(block.node, (_kind, content) => {
          position += 1;
          const text = content
            .map((inline) =>
              inline.type === 'text'
                ? String(inline['text'] ?? '')
                : inline.type === 'note'
                  ? ''
                  : '\n',
            )
            .join('');
          const ranges = rangesOf(`bloc/${block.id}/${String(position)}`, text);

          if (ranges.length === 0) {
            return undefined;
          }

          replaced += ranges.length;
          return replaceInContent(content, ranges, replacement);
        });

        if (node !== block.node) {
          changes.push({ op: 'setBlock', blockId: block.id, node });
        }
      }
    }
  }

  return { changes, replaced };
}
