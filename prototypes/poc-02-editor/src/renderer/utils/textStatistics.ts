import type { TextStatistics } from '../models/manuscript';

/**
 * Un mot contient au moins une lettre ou un chiffre : la ponctuation isolée
 * de la typographie française (« ! », « ? », « ; », « : », « — », « » »)
 * n'est pas comptée.
 */
const WORD_PATTERN = /[\p{L}\p{N}]/u;

/**
 * Statistiques du texte brut produit par l'éditeur.
 *
 * Le texte est obtenu avec `editor.getText({ blockSeparator: '\n' })` :
 * chaque bloc (paragraphe, titre…) occupe une ligne. Un paragraphe est donc
 * une ligne non vide.
 */
export function getTextStatistics(content: string): TextStatistics {
  return {
    words: content.split(/\s+/u).filter((token) => WORD_PATTERN.test(token)).length,

    characters: Array.from(content.replace(/\r?\n/gu, '')).length,

    charactersWithoutSpaces: Array.from(content.replace(/\s/gu, '')).length,

    paragraphs: content.split(/\r?\n/u).filter((line) => line.trim().length > 0).length,
  };
}
