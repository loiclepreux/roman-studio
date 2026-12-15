import { describe, expect, it } from 'vitest';

import { isAppError } from '@roman-studio/core';
import { blockPlainText } from '@roman-studio/shared';

import { applyChanges, changesSchema, type Change } from '../src/changes.ts';
import { assertValidTree, EMPTY_MANUSCRIPT, type ManuscriptState } from '../src/tree.ts';

let counter = 0;
const newId = () => {
  counter += 1;
  return `44444444-4444-4444-8444-${counter.toString(16).padStart(12, '0')}`;
};

const CHAPTER = '55555555-5555-4555-8555-000000000001';
const SCENE = '55555555-5555-4555-8555-000000000002';
const OTHER_SCENE = '55555555-5555-4555-8555-000000000003';
const BLOCK = '55555555-5555-4555-8555-000000000004';

const paragraph = (text: string) => ({
  type: 'paragraph' as const,
  content: [{ type: 'text' as const, text }],
});

function base(): ManuscriptState {
  return applyChanges(
    EMPTY_MANUSCRIPT,
    [
      { op: 'addChapter', chapterId: CHAPTER, title: 'Chapitre 1' },
      { op: 'addScene', chapterId: CHAPTER, sceneId: SCENE, title: 'Arrivée' },
      { op: 'addScene', chapterId: CHAPTER, sceneId: OTHER_SCENE, title: 'Départ' },
      { op: 'insertBlock', sceneId: SCENE, blockId: BLOCK, node: paragraph('Il était une fois.') },
    ],
    newId,
  );
}

const texts = (state: ManuscriptState) =>
  state.chapters.map((chapter) =>
    chapter.scenes.map((scene) => scene.blocks.map((block) => blockPlainText(block.node))),
  );

describe('Modifications d’un manuscrit (domaine pur, REQ-FUN-011.01)', () => {
  it('construit chapitres, scènes et blocs, sans toucher à l’arbre d’origine', () => {
    const state = base();

    expect(texts(state)).toEqual([[['Il était une fois.'], []]]);
    expect(EMPTY_MANUSCRIPT.chapters).toEqual([]);
  });

  it('modifie, déplace et supprime des blocs, scènes et chapitres', () => {
    const state = applyChanges(
      base(),
      [
        { op: 'setBlock', blockId: BLOCK, node: paragraph('Il était deux fois.') },
        { op: 'insertBlock', sceneId: SCENE, index: 0, node: paragraph('Prologue.') },
        { op: 'moveBlock', blockId: BLOCK, sceneId: OTHER_SCENE, index: 0 },
        { op: 'renameScene', sceneId: SCENE, title: 'Ouverture' },
        { op: 'setSceneStatus', sceneId: OTHER_SCENE, status: 'final' },
        { op: 'addChapter', title: 'Chapitre 2' },
        { op: 'moveScene', sceneId: SCENE, chapterId: CHAPTER, index: 1 },
      ],
      newId,
    );

    expect(texts(state)).toEqual([[['Il était deux fois.'], ['Prologue.']], []]);
    expect(state.chapters[0]?.scenes.map((scene) => [scene.title, scene.status])).toEqual([
      ['Départ', 'final'],
      ['Ouverture', 'draft'],
    ]);

    const removed = applyChanges(
      state,
      [
        { op: 'removeScene', sceneId: SCENE },
        { op: 'removeChapter', chapterId: CHAPTER },
      ],
      newId,
    );
    expect(texts(removed)).toEqual([[]]);
  });

  it('élément introuvable : NOT_FOUND, arbre d’origine intact', () => {
    const state = base();

    for (const change of [
      { op: 'removeBlock', blockId: OTHER_SCENE },
      { op: 'renameChapter', chapterId: SCENE, title: 'x' },
      { op: 'addScene', chapterId: SCENE, title: 'x' },
    ] satisfies Change[]) {
      let caught: unknown;
      try {
        applyChanges(state, [change], newId);
      } catch (error) {
        caught = error;
      }
      expect(isAppError(caught, 'NOT_FOUND')).toBe(true);
    }

    expect(texts(state)).toEqual([[['Il était une fois.'], []]]);
  });

  it('identifiant réutilisé (bloc dans deux scènes) : INVALID', () => {
    let caught: unknown;
    try {
      applyChanges(
        base(),
        [{ op: 'insertBlock', sceneId: OTHER_SCENE, blockId: BLOCK, node: paragraph('Doublon') }],
        newId,
      );
    } catch (error) {
      caught = error;
    }
    expect(isAppError(caught, 'INVALID')).toBe(true);
  });

  it('modifications invalides refusées par le schéma', () => {
    for (const changes of [
      [],
      [{ op: 'inconnue' }],
      [{ op: 'setBlock', blockId: 'pas-un-uuid', node: paragraph('x') }],
      [{ op: 'addChapter', title: 'x'.repeat(201) }],
      [{ op: 'setBlock', blockId: BLOCK, node: { type: 'script' } }],
    ]) {
      expect(changesSchema.safeParse(changes).success).toBe(false);
    }
  });

  it('arbre valide : identifiants uniques dans tout le manuscrit', () => {
    expect(() => {
      assertValidTree(base());
    }).not.toThrow();
  });
});
