import type { BlockNode } from './rsBlock.ts';

/**
 * Recherche dans le texte (L07.04 ; REQ-FUN-033.01) : règles communes au
 * processus principal (résultats) et à l'éditeur (sélection du passage).
 *
 * - Mots entiers : une occurrence n'est ni précédée ni suivie d'une lettre
 *   ou d'un chiffre (« ile » trouve « Île », pas « bile »).
 * - Par défaut, sans tenir compte des majuscules ni des accents des
 *   lettres latines (comme l'index FTS5, `remove_diacritics 2`).
 * - Apostrophes droites et typographiques confondues ; une espace de la
 *   recherche accepte toute suite d'espaces (insécables comprises).
 */

export interface FindOptions {
  /** Vrai : majuscules et accents respectés. */
  readonly matchCase?: boolean;
}

export interface TextMatch {
  /** Début et fin dans le texte d'origine (unités UTF-16). */
  readonly start: number;
  readonly end: number;
}

const APOSTROPHES = /[\u2019\u2018\u02bc]/u;
const LATIN = /\p{Script=Latin}/u;
const MARK = /\p{M}/u;
const WORD = /[\p{L}\p{N}]/u;

interface Folded {
  readonly text: string;
  /** Pour chaque caractère replié : début et fin du caractère d'origine. */
  readonly starts: readonly number[];
  readonly ends: readonly number[];
}

/** Replie un texte pour la comparaison, en gardant la correspondance des positions. */
function fold(text: string, matchCase: boolean): Folded {
  let folded = '';
  const starts: number[] = [];
  const ends: number[] = [];
  let offset = 0;
  let latinBase = false;

  for (const character of text) {
    const start = offset;
    offset += character.length;
    let output: string;

    if (APOSTROPHES.test(character)) {
      output = "'";
      latinBase = false;
    } else if (matchCase) {
      output = character;
    } else if (MARK.test(character)) {
      // Accent écrit à part (texte décomposé) : retiré après une lettre latine.
      output = latinBase ? '' : character;
    } else {
      const lower = character.toLowerCase();
      latinBase = LATIN.test(character);
      output = latinBase ? lower.normalize('NFD').replace(/\p{M}/gu, '') : lower;
    }

    for (const unit of output) {
      folded += unit;

      for (let index = 0; index < unit.length; index += 1) {
        starts.push(start);
        ends.push(offset);
      }
    }
  }

  return { text: folded, starts, ends };
}

function escape(text: string): string {
  // Caractères de syntaxe seulement : en mode Unicode, « \- » serait refusé.
  return text.replace(/[.*+?^${}()|[\]\\/]/gu, '\\$&');
}

/** Expression de recherche ; undefined si la recherche est vide. */
function pattern(query: string, matchCase: boolean): RegExp | undefined {
  const folded = fold(query.trim(), matchCase).text;

  if (folded === '') {
    return undefined;
  }

  const body = folded.split(/\s+/u).map(escape).join('[\\s\\u00a0\\u202f]+');
  const before = WORD.test(folded.at(0) ?? '') ? '(?<![\\p{L}\\p{N}])' : '';
  const after = WORD.test(folded.at(-1) ?? '') ? '(?![\\p{L}\\p{N}])' : '';
  return new RegExp(`${before}${body}${after}`, 'gu');
}

/** Occurrences de la recherche dans un texte, dans l'ordre. */
export function findMatches(text: string, query: string, options: FindOptions = {}): TextMatch[] {
  const matchCase = options.matchCase === true;
  const expression = pattern(query, matchCase);

  if (expression === undefined || text === '') {
    return [];
  }

  const folded = fold(text, matchCase);
  const matches: TextMatch[] = [];

  for (const match of folded.text.matchAll(expression)) {
    const first = match.index;
    const last = first + match[0].length - 1;
    const start = folded.starts[first];
    const end = folded.ends[last];

    if (start !== undefined && end !== undefined && end > start) {
      matches.push({ start, end });
    }
  }

  return matches;
}

/**
 * Mots de la recherche, repliés comme dans l'index FTS5 : ils servent à
 * présélectionner les blocs (toute occurrence contient ces mots, dans
 * l'ordre). Vide : rien à chercher.
 */
export function queryWords(query: string): string[] {
  return fold(query, false)
    .text.split(/[^\p{L}\p{N}]+/u)
    .filter((word) => word !== '');
}

export type SegmentKind = 'text' | 'note' | 'caption';

export interface TextSegment {
  /** « text » : texte visible dans l'éditeur, où le passage peut être sélectionné. */
  readonly kind: SegmentKind;
  readonly text: string;
}

type Inline =
  | { readonly type: 'text'; readonly text: string }
  | { readonly type: 'hardBreak' }
  | {
      readonly type: 'note';
      readonly content: readonly { readonly content?: readonly Inline[] }[];
    };

/** Texte courant d'un paragraphe : le texte des notes n'y figure pas. */
function flow(content: readonly Inline[] | undefined): string {
  return (content ?? [])
    .map((inline) => (inline.type === 'text' ? inline.text : inline.type === 'note' ? '' : '\n'))
    .join('');
}

function paragraphSegments(content: readonly Inline[] | undefined): TextSegment[] {
  const notes = (content ?? []).flatMap((inline) =>
    inline.type === 'note'
      ? inline.content.map((paragraph) => ({
          kind: 'note' as const,
          text: flow(paragraph.content),
        }))
      : [],
  );
  return [{ kind: 'text', text: flow(content) }, ...notes];
}

/**
 * Morceaux de texte d'un bloc, dans l'ordre des paragraphes de l'éditeur :
 * paragraphe, citation, liste, cellule de tableau ; puis notes et légende.
 */
export function blockSegments(node: BlockNode): TextSegment[] {
  switch (node.type) {
    case 'paragraph':
    case 'heading':
      return paragraphSegments(node.content as readonly Inline[] | undefined);
    case 'blockquote':
      return node.content.flatMap((paragraph) =>
        paragraphSegments(paragraph.content as readonly Inline[] | undefined),
      );
    case 'bulletList':
    case 'orderedList':
      return node.content.flatMap((item) =>
        item.content.flatMap((paragraph) =>
          paragraphSegments(paragraph.content as readonly Inline[] | undefined),
        ),
      );
    case 'table':
      return node.content.flatMap((row) =>
        row.content.flatMap((cell) =>
          cell.content.flatMap((paragraph) =>
            paragraphSegments(paragraph.content as readonly Inline[] | undefined),
          ),
        ),
      );
    case 'image':
      return node.attrs.caption === undefined || node.attrs.caption === ''
        ? []
        : [{ kind: 'caption', text: node.attrs.caption }];
    case 'sceneBreak':
    case 'pageBreak':
      return [];
  }
}
