import { describe, expect, it } from 'vitest';

import {
  continuationTitle,
  mergeWithNext,
  moveSceneTo,
  nextScene,
  shiftScene,
  splitScene,
  type StructureChapter,
} from '../src/renderer/structure.ts';

/** Modifications de structure (L06.04 ; CA-028.01). Données fictives. */

const chapters: StructureChapter[] = [
  {
    id: 'c1',
    title: 'Chapitre 1',
    scenes: [
      {
        id: 's1',
        title: 'Arrivée',
        status: 'revision',
        blocks: [{ id: 'b1' }, { id: 'b2' }, { id: 'b3' }],
      },
      { id: 's2', title: 'Départ', status: 'draft', blocks: [{ id: 'b4' }] },
    ],
  },
  { id: 'c2', title: 'Chapitre 2', scenes: [{ id: 's3', title: '', status: 'final', blocks: [] }] },
];

describe('Scinder', () => {
  it('le paragraphe du curseur et la suite partent dans une scène « (suite) », juste après', () => {
    expect(splitScene(chapters, 's1', 'b2', 'n1')).toEqual([
      {
        op: 'addScene',
        chapterId: 'c1',
        sceneId: 'n1',
        title: 'Arrivée (suite)',
        status: 'revision',
        index: 1,
      },
      { op: 'moveBlock', blockId: 'b2', sceneId: 'n1', index: 0 },
      { op: 'moveBlock', blockId: 'b3', sceneId: 'n1', index: 1 },
    ]);
  });

  it('au premier paragraphe, ou bloc inconnu : refusé', () => {
    expect(splitScene(chapters, 's1', 'b1', 'n1')).toBeUndefined();
    expect(splitScene(chapters, 's1', 'b4', 'n1')).toBeUndefined();
    expect(splitScene(chapters, 'inconnue', 'b2', 'n1')).toBeUndefined();
  });

  it('titre de la suite : « Sans titre (suite) », jamais plus de 200 caractères', () => {
    expect(continuationTitle('  ')).toBe('Sans titre (suite)');
    expect(continuationTitle('x'.repeat(200))).toHaveLength(198);
  });
});

describe('Fusionner', () => {
  it('les blocs de la suivante sont ajoutés à la fin, puis elle est retirée', () => {
    expect(nextScene(chapters, 's1')?.id).toBe('s2');
    expect(mergeWithNext(chapters, 's1')).toEqual([
      { op: 'moveBlock', blockId: 'b4', sceneId: 's1', index: 3 },
      { op: 'removeScene', sceneId: 's2' },
    ]);
  });

  it('dernière scène du chapitre : rien à fusionner (jamais d’un chapitre à l’autre)', () => {
    expect(nextScene(chapters, 's2')).toBeUndefined();
    expect(mergeWithNext(chapters, 's2')).toBeUndefined();
  });
});

describe('Déplacer', () => {
  it('monter, descendre, sans sortir du chapitre', () => {
    expect(shiftScene(chapters, 's2', -1)).toEqual([
      { op: 'moveScene', sceneId: 's2', chapterId: 'c1', index: 0 },
    ]);
    expect(shiftScene(chapters, 's1', 1)).toEqual([
      { op: 'moveScene', sceneId: 's1', chapterId: 'c1', index: 1 },
    ]);
    expect(shiftScene(chapters, 's1', -1)).toBeUndefined();
    expect(shiftScene(chapters, 's2', 1)).toBeUndefined();
  });

  it('vers un autre chapitre : à la fin ; vers le même : refusé', () => {
    expect(moveSceneTo(chapters, 's2', 'c2')).toEqual([
      { op: 'moveScene', sceneId: 's2', chapterId: 'c2', index: 1 },
    ]);
    expect(moveSceneTo(chapters, 's2', 'c1')).toBeUndefined();
  });
});
