/**
 * Oracle attendu du validateur (ORA-001 à 005, 010, 011) : calculé à
 * partir de la source RS-DOC, de l'annexe et du profil, SANS aucun code
 * du moteur (modèle, HTML, rendu). Les règles du profil sont
 * réimplémentées ici à partir de leur spécification (§ 14.3, rapport).
 *
 * Représentation : une suite de jetons.
 * - caractère (avec marques attendues) ;
 * - BOUND : frontière de bloc (paragraphe, titre, cellule, élément de liste) ;
 * - BREAK : retour explicite ;
 * - TAB : tabulation ou séparation marqueur / texte d'un élément de liste ;
 * - PAGE : le bloc suivant commence une nouvelle page.
 *
 * Marqueurs générés (distincts du texte source, § 19.4) : paragraphe
 * vide rendu par une espace insécable, marqueurs de liste.
 */
import { blockPlainText, type BlockNode } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import type { ValidatedSource } from '../../poc-01b-docx-export/src/source.ts';
import { compatibleTextColor, type ExportProfile } from './config.ts';

export interface ExpectedChar {
  type: 'char';
  c: string;
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  highlight: string | null;
  generated: boolean;
  block: number;
  /** Niveau bidirectionnel résolu : vrai si le caractère s'affiche de droite à gauche. */
  rtl: boolean;
}

export type ExpectedToken =
  | ExpectedChar
  | { type: 'bound'; block: number }
  | { type: 'break' }
  | { type: 'tab' }
  | { type: 'page'; reason: 'chapter' | 'break' };

export interface Expected {
  tokens: ExpectedToken[];
  /** Nombre de pages blanches voulues (sauts de page consécutifs). */
  blankPages: number;
  textColor: string;
  images: number;
}

type RsInline =
  | { type: 'text'; text: string; marks?: { type: string; attrs?: { color?: string | null } }[] }
  | { type: 'hardBreak' };

/** Formes de présentation des ligatures : décomposées (Chromium ne les conserve pas). */
const LIGATURES: Record<string, string> = {
  '\uFB00': 'ff',
  '\uFB01': 'fi',
  '\uFB02': 'fl',
  '\uFB03': 'ffi',
  '\uFB04': 'ffl',
  '\uFB05': 'st',
  '\uFB06': 'st',
};

export function normalizeExpected(text: string): string {
  return text
    .replace(/[\uFB00-\uFB06]/gu, (character) => LIGATURES[character] ?? character)
    .normalize('NFC');
}

/** Puces du profil : U+2022, U+2013, U+00B7 (spécification § 14.3, complétée). */
const BULLETS = ['\u2022', '\u2013', '\u00B7'];

const STRONG_RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u;
const STRONG_LTR = /[\p{L}\p{N}]/u;

/**
 * Algorithme bidirectionnel simplifié (UAX #9, paragraphe de base
 * gauche-à-droite, sans incorporation explicite) : un caractère RTL fort
 * est de niveau 1 ; une suite de neutres prend la direction de ses deux
 * voisins forts s'ils sont RTL (N1), sinon celle du paragraphe (N2).
 * Résolu par bloc, avant toute coupure de ligne.
 */
function resolveBidi(tokens: ExpectedToken[]): void {
  let start = 0;
  while (start < tokens.length) {
    let end = start;
    while (end < tokens.length && tokens[end]?.type !== 'bound') end += 1;
    const chars = tokens
      .slice(start, end)
      .filter((token): token is ExpectedChar => token.type === 'char');
    const kinds = chars.map((token) =>
      STRONG_RTL.test(token.c) ? 'R' : STRONG_LTR.test(token.c) ? 'L' : 'N',
    );
    chars.forEach((token, index) => {
      if (kinds[index] === 'R') token.rtl = true;
      else if (kinds[index] === 'N') {
        let before = index - 1;
        while (before >= 0 && kinds[before] === 'N') before -= 1;
        let after = index + 1;
        while (after < chars.length && kinds[after] === 'N') after += 1;
        token.rtl = kinds[before] === 'R' && kinds[after] === 'R';
      }
    });
    start = end + 1;
  }
}

export function buildExpected(
  source: ValidatedSource,
  profile: ExportProfile,
  exportedImages: number,
): Expected {
  const tokens: ExpectedToken[] = [];
  const annex = source.annex;
  const provenance = new Map(
    (annex?.blocks ?? []).map((block) => [
      block.id,
      block.provenance as {
        source: string;
        kind?: string;
        sectionType?: string;
        sourceText?: string;
        table?: number;
      },
    ]),
  );
  let block = 0;
  let blankPages = 0;

  const bound = (): void => {
    block += 1;
    tokens.push({ type: 'bound', block });
  };
  const chars = (
    text: string,
    props: Partial<Omit<ExpectedChar, 'type' | 'c' | 'block'>> = {},
  ): void => {
    for (const c of normalizeExpected(text)) {
      if (c === '\t') {
        tokens.push({ type: 'tab' });
        continue;
      }
      tokens.push({
        type: 'char',
        c,
        rtl: false,
        bold: props.bold ?? false,
        italic: props.italic ?? false,
        underline: props.underline ?? false,
        strike: props.strike ?? false,
        highlight: props.highlight ?? null,
        generated: props.generated ?? false,
        block,
      });
    }
  };
  const inlineContent = (content: readonly RsInline[] | undefined, forceBold = false): void => {
    if (!content || content.length === 0) {
      chars('\u00A0', { generated: true });
      return;
    }
    for (const inline of content) {
      if (inline.type === 'hardBreak') {
        tokens.push({ type: 'break' });
        continue;
      }
      const types = new Set((inline.marks ?? []).map((mark) => mark.type));
      const highlight = (inline.marks ?? []).find((mark) => mark.type === 'highlight');
      const color = highlight ? (highlight.attrs?.color ?? '#FFFF00') : null;
      chars(inline.text, {
        bold: forceBold || types.has('bold'),
        italic: types.has('italic'),
        underline: types.has('underline'),
        strike: types.has('strike'),
        highlight: color && /^#[0-9a-fA-F]{6}$/u.test(color) ? color.toLowerCase() : null,
      });
    }
  };
  const page = (reason: 'chapter' | 'break'): void => {
    const last = tokens.at(-1);
    if (last?.type === 'page' && reason === 'break') blankPages += 1;
    if (last?.type !== 'page') tokens.push({ type: 'page', reason });
  };

  const blockTokens = (id: string, node: BlockNode): void => {
    switch (node.type) {
      case 'paragraph':
        bound();
        inlineContent(node.content as RsInline[] | undefined);
        return;
      case 'heading':
        bound();
        inlineContent(node.content as RsInline[] | undefined, true);
        return;
      case 'blockquote':
        for (const paragraph of node.content) {
          bound();
          inlineContent(paragraph.content as RsInline[] | undefined);
        }
        return;
      case 'bulletList':
      case 'orderedList': {
        const ordered = node.type === 'orderedList';
        const counters: number[] = [];
        for (const item of node.content) {
          const paragraph = item.content[0];
          const level = Math.min(8, paragraph?.attrs?.indent ?? 0);
          counters.length = level + 1;
          const start = level === 0 && ordered ? (node.attrs?.start ?? 1) : 1;
          counters[level] = counters[level] === undefined ? start : counters[level] + 1;
          bound();
          chars(ordered ? `${String(counters[level])}.` : (BULLETS[Math.min(level, 2)] ?? '•'), {
            generated: true,
          });
          tokens.push({ type: 'tab' });
          inlineContent(paragraph?.content as RsInline[] | undefined);
        }
        return;
      }
      case 'sceneBreak':
        bound();
        chars(provenance.get(id)?.sourceText ?? profile.sceneSeparator ?? '* * *');
        return;
      case 'pageBreak':
        if (provenance.get(id)?.sectionType !== 'continuous') page('break');
        return;
    }
  };

  const consumed = new Set<string>();
  const done = new Set<number>();
  const cellBlocks = (ids: readonly string[], nested: readonly number[]): void => {
    let any = false;
    for (const id of ids) {
      consumed.add(id);
      const node = source.nodes.get(id);
      if (node) {
        blockTokens(id, node);
        any = true;
      }
    }
    for (const index of nested) {
      done.add(index);
      for (const row of annex?.tables[index]?.rows ?? [])
        for (const cell of row.cells) cellBlocks(cell.blockIds, cell.tables);
      any = true;
    }
    if (!any) {
      bound();
      chars('\u00A0', { generated: true });
    }
  };
  const table = (index: number): void => {
    done.add(index);
    for (const row of annex?.tables[index]?.rows ?? []) {
      for (const cell of row.cells) {
        if (cell.vMerge === 'continue') {
          for (const id of cell.blockIds) consumed.add(id);
          continue;
        }
        cellBlocks(cell.blockIds, cell.tables);
      }
    }
  };
  const root = (index: number): number => {
    let current = index;
    const seen = new Set<number>();
    while (annex?.tables[current]?.parent && !seen.has(current)) {
      seen.add(current);
      current = annex.tables[current]?.parent?.table ?? current;
    }
    return current;
  };

  source.document.chapters.forEach((chapter, chapterIndex) => {
    if (chapterIndex > 0 && profile.chapterNewPage) page('chapter');
    const firstId = chapter.scenes[0]?.blockIds[0];
    const first = firstId ? source.nodes.get(firstId) : undefined;
    const titled =
      first?.type === 'heading' &&
      first.attrs.level === 1 &&
      blockPlainText(first).replace(/\s+/gu, ' ').trim() === chapter.title.trim();
    if (profile.chapterHeadings && chapter.title.trim() !== '' && !titled) {
      bound();
      chars(chapter.title, { bold: true });
    }
    chapter.scenes.forEach((scene, sceneIndex) => {
      const sceneFirst = scene.blockIds[0] ? source.nodes.get(scene.blockIds[0]) : undefined;
      if (sceneIndex > 0 && profile.sceneSeparator !== null && sceneFirst?.type !== 'sceneBreak') {
        bound();
        chars(profile.sceneSeparator);
      }
      if (
        scene.title.trim() !== '' &&
        !(
          sceneFirst?.type === 'heading' && blockPlainText(sceneFirst).trim() === scene.title.trim()
        )
      ) {
        bound();
        chars(scene.title, { bold: true });
      }
      for (const id of scene.blockIds) {
        if (consumed.has(id)) continue;
        const node = source.nodes.get(id);
        if (!node) continue;
        const origin = provenance.get(id);
        if (origin?.source === 'cell' && origin.table !== undefined) {
          const top = root(origin.table);
          if (!done.has(top)) table(top);
          consumed.add(id);
          continue;
        }
        blockTokens(id, node);
      }
    });
  });
  resolveBidi(tokens);
  // Saut de page final sans contenu après lui : sans effet.
  while (tokens.at(-1)?.type === 'page') tokens.pop();
  return {
    tokens,
    blankPages,
    textColor: compatibleTextColor(profile.textColor) ? profile.textColor.toLowerCase() : '#000000',
    images: exportedImages,
  };
}
