import { describe, expect, it } from 'vitest';

import {
  countLabel,
  filterByKind,
  filterNovels,
  formatDate,
  normalizeTitle,
} from '../src/renderer/library.ts';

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

describe('Type d’ouvrage (L06.01 ; CA-004.01)', () => {
  const works = [
    { title: 'Le Phare fictif', kind: 'roman' as const },
    { title: 'Neige d’essai', kind: 'nouvelle' as const },
    { title: 'L’Éclat des marées', kind: 'roman' as const },
  ];

  it('filtre : tous, romans seuls ou nouvelles seules', () => {
    expect(filterByKind(works, 'tous')).toHaveLength(3);
    expect(filterByKind(works, 'roman').map((work) => work.title)).toEqual([
      'Le Phare fictif',
      'L’Éclat des marées',
    ]);
    expect(filterByKind(works, 'nouvelle').map((work) => work.title)).toEqual(['Neige d’essai']);
  });

  it('compteur accordé au type et au nombre', () => {
    expect(countLabel(0, 'tous')).toBe('0 ouvrage');
    expect(countLabel(1, 'tous')).toBe('1 ouvrage');
    expect(countLabel(2, 'tous')).toBe('2 ouvrages');
    expect(countLabel(1, 'roman')).toBe('1 roman');
    expect(countLabel(3, 'roman')).toBe('3 romans');
    expect(countLabel(2, 'nouvelle')).toBe('2 nouvelles');
  });
});
