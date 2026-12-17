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

describe('Verrou de chapitre (L06.04 ; CA-028.02)', () => {
  const CHAPTER_2 = '55555555-5555-4555-8555-000000000009';
  const locked = () =>
    applyChanges(
      base(),
      [
        { op: 'addChapter', chapterId: CHAPTER_2, title: 'Chapitre 2' },
        { op: 'setChapterLock', chapterId: CHAPTER, locked: true },
      ],
      newId,
    );

  const refusal = (state: ManuscriptState, change: Change) => {
    try {
      applyChanges(state, [change], newId);
    } catch (error) {
      return isAppError(error) ? `${error.code} : ${error.message}` : String(error);
    }

    return 'accepté';
  };

  it('le verrou est enregistré dans l’arbre, absent tant que le chapitre est libre', () => {
    expect(base().chapters[0]).not.toHaveProperty('locked');
    expect(locked().chapters[0]?.locked).toBe(true);
    expect(locked().chapters[1]).not.toHaveProperty('locked');
  });

  it('toute modification du chapitre verrouillé est refusée, par le domaine', () => {
    const state = locked();
    const message =
      'CONFLICT : Le chapitre « Chapitre 1 » est verrouillé : déverrouillez-le pour le modifier.';
    const refused: Change[] = [
      { op: 'setBlock', blockId: BLOCK, node: paragraph('modifié') },
      { op: 'insertBlock', sceneId: SCENE, node: paragraph('ajouté') },
      { op: 'removeBlock', blockId: BLOCK },
      { op: 'moveBlock', blockId: BLOCK, sceneId: OTHER_SCENE, index: 0 },
      { op: 'addScene', chapterId: CHAPTER, title: 'Nouvelle' },
      { op: 'renameScene', sceneId: SCENE, title: 'Renommée' },
      { op: 'setSceneStatus', sceneId: SCENE, status: 'final' },
      { op: 'removeScene', sceneId: SCENE },
      { op: 'moveScene', sceneId: SCENE, chapterId: CHAPTER_2, index: 0 },
      { op: 'renameChapter', chapterId: CHAPTER, title: 'Autre' },
      { op: 'removeChapter', chapterId: CHAPTER },
    ];

    for (const change of refused) {
      expect([change.op, refusal(state, change)]).toEqual([change.op, message]);
    }
  });

  it('une scène d’un chapitre libre ne peut pas entrer dans un chapitre verrouillé', () => {
    const state = applyChanges(
      locked(),
      [{ op: 'addScene', chapterId: CHAPTER_2, sceneId: newId(), title: 'Ailleurs' }],
      newId,
    );
    const outside = state.chapters[1]?.scenes[0]?.id ?? '';

    expect(
      refusal(state, { op: 'moveScene', sceneId: outside, chapterId: CHAPTER, index: 0 }),
    ).toMatch(/^CONFLICT/u);
  });

  it('restent permis : déplacer le chapitre, en ajouter un autre, déverrouiller', () => {
    const moved = applyChanges(
      locked(),
      [{ op: 'moveChapter', chapterId: CHAPTER, index: 1 }],
      newId,
    );
    expect(moved.chapters.map((chapter) => chapter.title)).toEqual(['Chapitre 2', 'Chapitre 1']);
    expect(refusal(locked(), { op: 'addChapter', title: 'Chapitre 3' })).toBe('accepté');

    const reopened = applyChanges(
      locked(),
      [
        { op: 'setChapterLock', chapterId: CHAPTER, locked: false },
        { op: 'setBlock', blockId: BLOCK, node: paragraph('Modifié après réouverture.') },
      ],
      newId,
    );
    expect(reopened.chapters[0]).not.toHaveProperty('locked');
    expect(texts(reopened)[0]).toEqual([['Modifié après réouverture.'], []]);
  });

  it('verrouiller puis modifier dans la même écriture : refusé, rien n’est appliqué', () => {
    expect(
      (() => {
        try {
          applyChanges(
            base(),
            [
              { op: 'setChapterLock', chapterId: CHAPTER, locked: true },
              { op: 'setBlock', blockId: BLOCK, node: paragraph('trop tard') },
            ],
            newId,
          );
          return 'accepté';
        } catch {
          return 'refusé';
        }
      })(),
    ).toBe('refusé');
  });
});

describe('Scinder, fusionner, déplacer (L06.04 ; CA-028.01)', () => {
  const NEW_SCENE = '55555555-5555-4555-8555-00000000000a';
  const blocks = ['a', 'b', 'c', 'd'].map((letter, position) => ({
    id: `66666666-6666-4666-8666-00000000000${String(position + 1)}`,
    text: `Paragraphe ${letter}.`,
  }));
  const start = () =>
    applyChanges(
      base(),
      blocks.map((block, position) => ({
        op: 'insertBlock' as const,
        sceneId: OTHER_SCENE,
        blockId: block.id,
        index: position,
        node: paragraph(block.text),
      })),
      newId,
    );
  const sceneOf = (state: ManuscriptState, sceneId: string) =>
    state.chapters.flatMap((chapter) => chapter.scenes).find((scene) => scene.id === sceneId);

  it('scinder puis fusionner : texte, ordre et identifiants identiques', () => {
    const before = start();
    const split = applyChanges(
      before,
      [
        {
          op: 'addScene',
          chapterId: CHAPTER,
          sceneId: NEW_SCENE,
          title: 'Départ (suite)',
          index: 2,
        },
        ...blocks.slice(2).map((block, position) => ({
          op: 'moveBlock' as const,
          blockId: block.id,
          sceneId: NEW_SCENE,
          index: position,
        })),
      ],
      newId,
    );
    expect(split.chapters[0]?.scenes.map((scene) => scene.title)).toEqual([
      'Arrivée',
      'Départ',
      'Départ (suite)',
    ]);
    expect(sceneOf(split, OTHER_SCENE)?.blocks.map((block) => block.id)).toEqual(
      blocks.slice(0, 2).map((block) => block.id),
    );
    expect(sceneOf(split, NEW_SCENE)?.blocks.map((block) => block.id)).toEqual(
      blocks.slice(2).map((block) => block.id),
    );

    const merged = applyChanges(
      split,
      [
        ...blocks.slice(2).map((block, position) => ({
          op: 'moveBlock' as const,
          blockId: block.id,
          sceneId: OTHER_SCENE,
          index: 2 + position,
        })),
        { op: 'removeScene' as const, sceneId: NEW_SCENE },
      ],
      newId,
    );
    expect(merged).toEqual(before);
  });
});
