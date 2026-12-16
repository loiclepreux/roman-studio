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

export function normalizeTitle(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[’‘ʼ`]/gu, "'")
    .toLocaleLowerCase('fr')
    .replace(/\s+/gu, ' ')
    .trim();
}

export function filterNovels(novels: readonly Novel[], query: string): readonly Novel[] {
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
