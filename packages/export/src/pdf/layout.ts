/**
 * Conventions de mise en page du PDF partagées par la génération et le
 * texte attendu du validateur (L09.02).
 */

/** Titre des notes de bas de page, à la fin de chaque chapitre. */
export const NOTES_TITLE = 'Notes';

/** Titre des notes de fin, à la fin du document. */
export const ENDNOTES_TITLE = 'Notes de fin';

/** Numéro d'une note : chiffres pour le bas de page, lettres romaines pour la fin. */
export function noteNumber(kind: 'footnote' | 'endnote', number: number): string {
  if (kind === 'footnote') return String(number);

  const numerals: [number, string][] = [
    [1000, 'm'],
    [900, 'cm'],
    [500, 'd'],
    [400, 'cd'],
    [100, 'c'],
    [90, 'xc'],
    [50, 'l'],
    [40, 'xl'],
    [10, 'x'],
    [9, 'ix'],
    [5, 'v'],
    [4, 'iv'],
    [1, 'i'],
  ];
  let rest = number;
  let roman = '';

  for (const [value, symbol] of numerals) {
    while (rest >= value) {
      roman += symbol;
      rest -= value;
    }
  }

  return roman;
}

/** Repère d'un élément de liste. */
export function listMarker(type: 'bulletList' | 'orderedList', number: number): string {
  return type === 'bulletList' ? '•' : `${String(number)}.`;
}
