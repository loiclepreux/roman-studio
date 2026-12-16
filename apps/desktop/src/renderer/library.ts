/**
 * Recherche de la bibliothèque (L05.03 ; REQ-FUN-001.01) : par titre, sans
 * tenir compte des majuscules, des accents ni de la forme des apostrophes.
 */

export interface Novel {
  readonly projectId: string;
  readonly manuscriptId: string;
  readonly title: string;
  readonly updatedAt: string;
}

/** Types d'ouvrage (L06.01 ; REQ-FUN-004.01). */
export type NovelKind = 'roman' | 'nouvelle';

export const KIND_LABELS: Readonly<Record<NovelKind, string>> = {
  roman: 'Roman',
  nouvelle: 'Nouvelle',
};

/** Fiche complète de la bibliothèque (L06.01). */
export interface NovelEntry extends Novel {
  readonly kind: NovelKind;
  readonly synopsis: string;
  readonly archived: boolean;
  readonly trashed: boolean;
}

/** Filtre par type : tous, romans ou nouvelles. */
export function filterByKind<T extends { readonly kind: NovelKind }>(
  novels: readonly T[],
  kind: NovelKind | 'tous',
): readonly T[] {
  return kind === 'tous' ? novels : novels.filter((novel) => novel.kind === kind);
}

/** « 1 roman », « 3 nouvelles », « 2 ouvrages ». */
export function countLabel(count: number, kind: NovelKind | 'tous'): string {
  const noun = kind === 'nouvelle' ? 'nouvelle' : kind === 'roman' ? 'roman' : 'ouvrage';
  return `${String(count)} ${noun}${count > 1 ? 's' : ''}`;
}

export function normalizeTitle(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[’‘ʼ`]/gu, "'")
    .toLocaleLowerCase('fr')
    .replace(/\s+/gu, ' ')
    .trim();
}

export function filterNovels<T extends Novel>(novels: readonly T[], query: string): readonly T[] {
  const wanted = normalizeTitle(query);
  return wanted === ''
    ? novels
    : novels.filter((novel) => normalizeTitle(novel.title).includes(wanted));
}

/** Date lisible, en français, sans heure : « 16 décembre 2026 ». */
export function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? ''
    : date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}
