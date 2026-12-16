import { describe, expect, it } from 'vitest';

import { filterNovels, formatDate, normalizeTitle } from '../src/renderer/library.ts';

const novel = (title: string) => ({
  projectId: 'p',
  manuscriptId: title,
  title,
  updatedAt: '2026-12-16T09:00:00.000Z',
});

const NOVELS = [novel('L’Éclat des marées'), novel('Le Phare fictif'), novel('Neige d’essai')];

describe('Recherche par titre (L05.03 ; CA-001.01)', () => {
  it('sans tenir compte des majuscules, des accents ni des apostrophes', () => {
    expect(normalizeTitle('  L’ÉCLAT   des Marées ')).toBe("l'eclat des marees");
    expect(filterNovels(NOVELS, 'eclat').map((entry) => entry.title)).toEqual([
      'L’Éclat des marées',
    ]);
    expect(filterNovels(NOVELS, "neige d'essai")).toHaveLength(1);
    expect(filterNovels(NOVELS, 'PHARE')).toHaveLength(1);
  });

  it('recherche vide : tous les romans ; sans résultat : aucun', () => {
    expect(filterNovels(NOVELS, '   ')).toHaveLength(3);
    expect(filterNovels(NOVELS, 'introuvable')).toEqual([]);
  });

  it('date lisible en français ; date invalide : vide', () => {
    expect(formatDate('2026-12-16T09:00:00.000Z')).toBe('16 décembre 2026');
    expect(formatDate('pas une date')).toBe('');
  });
});
