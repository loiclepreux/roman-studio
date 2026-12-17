import { blockSegments, findMatches, type FindOptions } from '@roman-studio/shared';

import type { ManuscriptState } from './tree.ts';

/**
 * Rechercher dans tout le roman (L07.04 ; REQ-FUN-033.01) : occurrences
 * exactes, dans l'ordre du roman, titres de chapitres et de scènes
 * compris. Les blocs à lire peuvent être présélectionnés par l'index FTS5.
 */

export const FIND_LIMIT = 1000;
const CONTEXT = 40;

export type OccurrenceKind = 'text' | 'note' | 'caption' | 'chapterTitle' | 'sceneTitle';

export interface Occurrence {
  /** Identifiant de l'occurrence dans cette révision (remplacement, L07.05). */
  readonly id: string;
  readonly chapterId: string;
  /** Absent pour un titre de chapitre. */
  readonly sceneId?: string;
  /** Absent pour un titre. */
  readonly blockId?: string;
  readonly kind: OccurrenceKind;
  /** Rang de l'occurrence dans le texte visible du bloc (kind « text »), à partir de 0. */
  readonly nth: number;
  /** Chapitre verrouillé : l'occurrence se lit mais ne se remplace pas. */
  readonly locked: boolean;
  /** Faux si un appel de note est au milieu du passage (le remplacer l'effacerait). */
  readonly replaceable: boolean;
  readonly before: string;
  readonly match: string;
  readonly after: string;
}

export interface FindResult {
  /** Toutes les occurrences, même au-delà de la limite d'affichage. */
  readonly total: number;
  /** Scènes contenant au moins une occurrence. */
  readonly scenes: number;
  readonly truncated: boolean;
  readonly occurrences: readonly Occurrence[];
}

const flat = (text: string) => text.replace(/\s+/gu, ' ');

/** Extrait autour d'une occurrence, coupé entre deux mots. */
function excerpt(text: string, start: number, end: number) {
  let from = Math.max(0, start - CONTEXT);
  let to = Math.min(text.length, end + CONTEXT);

  if (from > 0) {
    const space = text.indexOf(' ', from);
    from = space !== -1 && space < start ? space + 1 : from;
  }

  if (to < text.length) {
    const space = text.lastIndexOf(' ', to);
    to = space > end ? space : to;
  }

  return {
    before: `${from > 0 ? '…' : ''}${flat(text.slice(from, start))}`,
    match: flat(text.slice(start, end)),
    after: `${flat(text.slice(end, to))}${to < text.length ? '…' : ''}`,
  };
}

export function findInManuscript(
  state: ManuscriptState,
  query: string,
  options: FindOptions & {
    /** Blocs pouvant contenir la recherche (index FTS5) ; absent : tous. */
    readonly candidates?: ReadonlySet<string>;
    readonly limit?: number;
  } = {},
): FindResult {
  const limit = options.limit ?? FIND_LIMIT;
  const occurrences: Occurrence[] = [];
  const scenes = new Set<string>();
  let total = 0;

  const add = (
    occurrence: Omit<Occurrence, 'id' | 'replaceable' | 'before' | 'match' | 'after'>,
    place: string,
    text: string,
    anchors: readonly number[] = [],
  ) => {
    for (const [index, match] of findMatches(text, query, options).entries()) {
      total += 1;

      if (occurrence.sceneId !== undefined) {
        scenes.add(occurrence.sceneId);
      }

      if (occurrences.length < limit) {
        occurrences.push({
          ...occurrence,
          id: `${place}/${String(match.start)}`,
          nth: occurrence.kind === 'text' ? occurrence.nth + index : 0,
          replaceable: !anchors.some((anchor) => anchor > match.start && anchor < match.end),
          ...excerpt(text, match.start, match.end),
        });
      }
    }
  };

  for (const chapter of state.chapters) {
    const locked = chapter.locked === true;
    add(
      { chapterId: chapter.id, kind: 'chapterTitle', nth: 0, locked },
      `chapitre/${chapter.id}`,
      chapter.title,
    );

    for (const scene of chapter.scenes) {
      add(
        { chapterId: chapter.id, sceneId: scene.id, kind: 'sceneTitle', nth: 0, locked },
        `scene/${scene.id}`,
        scene.title,
      );

      for (const block of scene.blocks) {
        if (options.candidates !== undefined && !options.candidates.has(block.id)) {
          continue;
        }

        let visible = 0;

        for (const [position, segment] of blockSegments(block.node).entries()) {
          const before = total;
          add(
            {
              chapterId: chapter.id,
              sceneId: scene.id,
              blockId: block.id,
              kind: segment.kind,
              nth: visible,
              locked,
            },
            `bloc/${block.id}/${String(position)}`,
            segment.text,
            segment.anchors,
          );

          if (segment.kind === 'text') {
            visible += total - before;
          }
        }
      }
    }
  }

  return { total, scenes: scenes.size, truncated: total > occurrences.length, occurrences };
}
