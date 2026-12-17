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
  /** Positions des appels de note dans le texte (aucun caractère : une note ne s'y lit pas). */
  readonly anchors: readonly number[];
}

/** Élément en ligne RS-DOC, vu de façon générique (texte, saut de ligne, note). */
export type InlineItem = Readonly<Record<string, unknown>> & { readonly type: string };

const textOf = (inline: InlineItem) => (typeof inline['text'] === 'string' ? inline['text'] : '');

/** Texte courant d'un paragraphe : le texte des notes n'y figure pas. */
function flow(content: readonly InlineItem[] | undefined): { text: string; anchors: number[] } {
  let text = '';
  const anchors: number[] = [];

  for (const inline of content ?? []) {
    if (inline.type === 'text') {
      text += textOf(inline);
    } else if (inline.type === 'note') {
      anchors.push(text.length);
    } else {
      text += '\n';
    }
  }

  return { text, anchors };
}

/**
 * Modification d'un morceau de texte : reçoit le contenu en ligne du
 * paragraphe (ou de la légende) et renvoie le nouveau contenu, ou
 * undefined pour ne rien changer.
 */
export type SegmentEdit = (
  kind: SegmentKind,
  content: readonly InlineItem[],
) => readonly InlineItem[] | undefined;

type ParagraphLike = Readonly<Record<string, unknown>> & {
  readonly content?: readonly InlineItem[] | undefined;
};

function editParagraph<P extends ParagraphLike>(
  paragraph: P,
  edit: SegmentEdit,
  kind: SegmentKind,
): P {
  let content = edit(kind, paragraph.content ?? []) ?? paragraph.content;
  let changed = content !== paragraph.content;

  // Puis le texte des notes, dans l'ordre des appels (texte courant d'abord).
  if (content?.some((inline) => inline.type === 'note') === true) {
    content = content.map((inline) => {
      if (inline.type !== 'note' || !Array.isArray(inline['content'])) {
        return inline;
      }

      const paragraphs = inline['content'] as readonly ParagraphLike[];
      const edited = paragraphs.map((note) => editParagraph(note, edit, 'note'));

      if (edited.some((note, index) => note !== paragraphs[index])) {
        changed = true;
        return { ...inline, content: edited };
      }

      return inline;
    });
  }

  if (!changed) {
    return paragraph;
  }

  const { content: _old, ...rest } = paragraph;
  return (content === undefined || content.length === 0 ? rest : { ...rest, content }) as P;
}

/**
 * Parcourt les morceaux de texte d'un bloc, dans l'ordre des paragraphes
 * de l'éditeur (paragraphe, citation, liste, cellule de tableau, puis le
 * texte de leurs notes ; légende d'image), et renvoie le bloc modifié.
 */
export function editBlockText(node: BlockNode, edit: SegmentEdit): BlockNode {
  const paragraphs = <P extends ParagraphLike>(list: readonly P[]) => {
    const edited = list.map((paragraph) => editParagraph(paragraph, edit, 'text'));
    return edited.some((paragraph, index) => paragraph !== list[index]) ? edited : list;
  };

  switch (node.type) {
    case 'paragraph':
    case 'heading':
      return editParagraph(node as unknown as ParagraphLike, edit, 'text') as unknown as BlockNode;
    case 'blockquote': {
      const content = paragraphs(node.content);
      return content === node.content ? node : ({ ...node, content } as BlockNode);
    }
    case 'bulletList':
    case 'orderedList': {
      const items = node.content.map((item) => {
        const content = paragraphs(item.content);
        return content === item.content ? item : { ...item, content };
      });
      return items.some((item, index) => item !== node.content[index])
        ? ({ ...node, content: items } as BlockNode)
        : node;
    }
    case 'table': {
      const rows = node.content.map((row) => {
        const cells = row.content.map((cell) => {
          const content = paragraphs(cell.content as readonly ParagraphLike[]);
          return content === cell.content ? cell : { ...cell, content };
        });
        return cells.some((cell, index) => cell !== row.content[index])
          ? { ...row, content: cells }
          : row;
      });
      return rows.some((row, index) => row !== node.content[index])
        ? ({ ...node, content: rows } as BlockNode)
        : node;
    }
    case 'image': {
      const caption = node.attrs.caption;

      if (caption === undefined || caption === '') {
        return node;
      }

      const edited = edit('caption', [{ type: 'text', text: caption }]);

      if (edited === undefined) {
        return node;
      }

      const text = edited.map(textOf).join('');
      const { caption: _old, ...attrs } = node.attrs;
      return { ...node, attrs: text === '' ? attrs : { ...attrs, caption: text } } as BlockNode;
    }
    case 'sceneBreak':
    case 'pageBreak':
      return node;
  }
}

/** Morceaux de texte d'un bloc, dans l'ordre de editBlockText. */
export function blockSegments(node: BlockNode): TextSegment[] {
  const segments: TextSegment[] = [];
  editBlockText(node, (kind, content) => {
    segments.push({ kind, ...flow(content) });
    return undefined;
  });
  return segments;
}

/**
 * Remplace des passages du texte courant d'un paragraphe (positions de
 * findMatches, triées, disjointes). Le nouveau texte prend la mise en forme
 * du premier caractère remplacé ; les appels de note hors des passages
 * sont gardés ; les morceaux voisins de même mise en forme sont réunis.
 */
export function replaceInContent(
  content: readonly InlineItem[],
  ranges: readonly TextMatch[],
  replacement: string,
): InlineItem[] {
  type Unit = { readonly char: string; readonly marks: unknown; readonly item?: InlineItem };
  const units: Unit[] = [];
  const notes = new Map<number, InlineItem[]>();

  for (const inline of content) {
    if (inline.type === 'text') {
      for (const char of textOf(inline)) {
        for (let index = 0; index < char.length; index += 1) {
          // Une unité par position UTF-16 : seule la première porte le caractère.
          units.push({ char: index === 0 ? char : '', marks: inline['marks'] });
        }
      }
    } else if (inline.type === 'note') {
      notes.set(units.length, [...(notes.get(units.length) ?? []), inline]);
    } else {
      units.push({ char: '\n', marks: undefined, item: inline });
    }
  }

  const out: InlineItem[] = [];
  const pushText = (text: string, marks: unknown) => {
    if (text === '') {
      return;
    }

    const last = out.at(-1);

    if (last?.type === 'text' && JSON.stringify(last['marks']) === JSON.stringify(marks)) {
      out[out.length - 1] = { ...last, text: textOf(last) + text };
    } else {
      out.push(marks === undefined ? { type: 'text', text } : { type: 'text', text, marks });
    }
  };
  let next = 0;

  for (let position = 0; position <= units.length; position += 1) {
    const range = ranges[next];

    for (const note of notes.get(position) ?? []) {
      if (range === undefined || position <= range.start || position >= range.end) {
        out.push(note);
      }
    }

    if (position === units.length) {
      break;
    }

    if (range !== undefined && position >= range.start && position < range.end) {
      if (position === range.start) {
        const first = units.slice(range.start, range.end).find((unit) => unit.item === undefined);
        pushText(replacement, first?.marks);
      }

      if (position === range.end - 1) {
        next += 1;
      }

      continue;
    }

    const unit = units[position];

    if (unit?.item !== undefined) {
      out.push(unit.item);
    } else if (unit !== undefined) {
      pushText(unit.char, unit.marks);
    }
  }

  return out;
}

/** Remplace des passages d'un texte simple (titre, légende). */
export function replaceInText(
  text: string,
  ranges: readonly TextMatch[],
  replacement: string,
): string {
  let result = '';
  let from = 0;

  for (const range of ranges) {
    result += text.slice(from, range.start) + replacement;
    from = range.end;
  }

  return result + text.slice(from);
}
