import { randomUUID } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { createRsBlock, type BlockNode } from '@roman-studio/shared';
import type { ManuscriptState } from '@roman-studio/writing';

import { paragraph, threeChapters, withNovel } from './fixtures/findNovel.ts';

/**
 * Remplacement prévisualisé, cas par cas, sur la vraie base (L07.05 ;
 * REQ-FUN-033.04, CA-033.04, CA-033). Romans fictifs.
 */

interface Replaced {
  ok: boolean;
  data?: { revision: { sequence: number }; replaced: number; previousSequence: number };
  error?: { code: string; message: string };
}

const CHAPTER = randomUUID();
const SCENE = randomUUID();
const BLOCK = randomUUID();
const OTHER = randomUUID();

/** Un paragraphe aux trois « phare », un autre bloc qui ne doit jamais bouger. */
function threePhares(
  first: BlockNode = paragraph('Le phare, le phare et encore le phare.'),
  neighbour: BlockNode = paragraph('Un bloc voisin, sans rapport.'),
) {
  return {
    chapters: [
      {
        id: CHAPTER,
        title: 'Chapitre fictif',
        scenes: [
          {
            id: SCENE,
            title: 'Scène fictive',
            status: 'draft' as const,
            blocks: [createRsBlock(BLOCK, first), createRsBlock(OTHER, neighbour)],
          },
        ],
      },
    ],
  } satisfies ManuscriptState;
}

describe('Remplacement prévisualisé (CA-033.04)', () => {
  it('trois occurrences prévisualisées, une seule acceptée : une seule change', async () => {
    await withNovel(async ({ publish, find, invoke, store, manuscriptId }) => {
      await publish(threePhares());
      const before = await store.head(manuscriptId);
      const preview = await find('phare');
      expect(preview.occurrences).toHaveLength(3);

      const response = (await invoke(
        'manuscripts:replace',
        {
          manuscriptId,
          query: 'phare',
          replacement: 'fanal',
          occurrenceIds: [preview.occurrences[1]?.id],
        },
        preview.sequence,
      )) as Replaced;
      expect(response).toMatchObject({
        ok: true,
        data: { replaced: 1, previousSequence: 2, revision: { sequence: 3 } },
      });

      const after = await store.head(manuscriptId);
      const blocks = after.state.chapters[0]?.scenes[0]?.blocks ?? [];
      expect(blocks[0]?.node).toEqual(paragraph('Le phare, le fanal et encore le phare.'));
      // Le bloc voisin est strictement identique.
      expect(blocks[1]).toEqual(before.state.chapters[0]?.scenes[0]?.blocks[1]);
      expect((await find('phare')).total).toBe(2);
      expect((await find('fanal')).total).toBe(1);
    });
  });

  it('remplacement refusé (rien coché, ou fenêtre fermée) : texte et historique intacts (CA-033)', async () => {
    await withNovel(async ({ publish, find, invoke, store, manuscriptId }) => {
      await publish(threePhares());
      const before = await store.head(manuscriptId);
      const preview = await find('phare');

      expect(
        await invoke(
          'manuscripts:replace',
          { manuscriptId, query: 'phare', replacement: 'fanal', occurrenceIds: [] },
          preview.sequence,
        ),
      ).toMatchObject({ ok: false, error: { code: 'INVALID' } });

      const after = await store.head(manuscriptId);
      expect(after.revision.sequence).toBe(before.revision.sequence);
      expect(after.state).toEqual(before.state);
    });
  });

  it('prévisualisation périmée : refusée, rien ne change', async () => {
    await withNovel(async ({ publish, find, invoke, store, manuscriptId }) => {
      await publish(threePhares());
      const preview = await find('phare');
      await publish(threePhares(paragraph('Le phare veille, seul.')));
      const before = await store.head(manuscriptId);
      const ids = preview.occurrences.map((occurrence) => occurrence.id);

      // Révision attendue dépassée.
      expect(
        await invoke(
          'manuscripts:replace',
          { manuscriptId, query: 'phare', replacement: 'fanal', occurrenceIds: ids },
          preview.sequence,
        ),
      ).toMatchObject({
        ok: false,
        error: { code: 'CONFLICT', message: 'Le texte a changé : relancez la prévisualisation.' },
      });
      // Bonne révision, mais occurrences qui n'existent plus à cet endroit.
      expect(
        await invoke(
          'manuscripts:replace',
          { manuscriptId, query: 'phare', replacement: 'fanal', occurrenceIds: ids.slice(1) },
          before.revision.sequence,
        ),
      ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
      expect((await store.head(manuscriptId)).state).toEqual(before.state);
    });
  });

  it('texte modifié ailleurs après l’aperçu : refusé aussi, avec le même message', async () => {
    await withNovel(async ({ publish, find, invoke, store, manuscriptId }) => {
      await publish(threePhares());
      const preview = await find('phare');
      // Seul le bloc voisin change : les occurrences prévisualisées existent toujours.
      await publish(threePhares(undefined, paragraph('Voisin modifié.')));
      const before = await store.head(manuscriptId);

      expect(
        await invoke(
          'manuscripts:replace',
          {
            manuscriptId,
            query: 'phare',
            replacement: 'fanal',
            occurrenceIds: preview.occurrences.map((occurrence) => occurrence.id),
          },
          preview.sequence,
        ),
      ).toMatchObject({
        ok: false,
        error: { code: 'CONFLICT', message: 'Le texte a changé : relancez la prévisualisation.' },
      });
      expect((await store.head(manuscriptId)).state).toEqual(before.state);
    });
  });

  it('chapitre verrouillé : occurrences signalées, remplacement refusé par le domaine', async () => {
    await withNovel(async ({ publish, find, invoke, store, manuscriptId }) => {
      const { state, ids } = threeChapters();
      await publish(state);
      const before = await store.head(manuscriptId);
      const preview = await find('phare');
      const locked = preview.occurrences.filter((occurrence) => occurrence.locked);
      expect(locked.map((occurrence) => occurrence.chapterId)).toEqual([ids.c2, ids.c2, ids.c2]);

      const response = (await invoke(
        'manuscripts:replace',
        {
          manuscriptId,
          query: 'phare',
          replacement: 'fanal',
          occurrenceIds: preview.occurrences.map((occurrence) => occurrence.id),
        },
        preview.sequence,
      )) as Replaced;
      expect(response.ok).toBe(false);
      expect(response.error?.message).toContain('verrouillé');
      expect((await store.head(manuscriptId)).state).toEqual(before.state);
    });
  });

  it('titres, note, tableau, légende : chacun remplacé à sa place', async () => {
    await withNovel(async ({ publish, find, invoke, store, manuscriptId }) => {
      const { state, ids } = threeChapters();
      // Chapitre 2 déverrouillé pour cet essai.
      const open: ManuscriptState = {
        chapters: state.chapters.map((chapter) => ({
          id: chapter.id,
          title: chapter.title,
          scenes: chapter.scenes,
        })),
      };
      await publish(open);
      const preview = await find('phare');
      const pick = (kind: string) =>
        preview.occurrences.filter((occurrence) => occurrence.kind === kind).map((o) => o.id);

      const response = (await invoke(
        'manuscripts:replace',
        {
          manuscriptId,
          query: 'phare',
          replacement: 'Fanal',
          occurrenceIds: [
            ...pick('chapterTitle'),
            ...pick('sceneTitle'),
            ...pick('note'),
            ...pick('caption'),
            preview.occurrences.find((occurrence) => occurrence.blockId === ids.b4)?.id,
          ],
        },
        preview.sequence,
      )) as Replaced;
      expect(response).toMatchObject({ ok: true, data: { replaced: 5 } });

      const after = (await store.head(manuscriptId)).state;
      const [c1, c2, c3] = after.chapters;
      expect(c1?.title).toBe('Le Fanal');
      expect(c2?.scenes[0]?.title).toBe('Nuit au Fanal');
      expect(JSON.stringify(c2?.scenes[0]?.blocks[0]?.node)).toContain('Le Fanal est éteint.');
      expect(JSON.stringify(c2?.scenes[0]?.blocks[1]?.node)).toContain('"text":"Fanal"');
      expect(c3?.scenes[0]?.blocks[0]?.node).toMatchObject({
        attrs: { caption: 'Le Fanal au matin' },
      });
      // Non cochées : inchangées.
      expect(JSON.stringify(c1?.scenes[0]?.blocks)).toContain('Le phare veille');
    });
  });

  it('mise en forme gardée : le nouveau texte prend celle du premier caractère remplacé', async () => {
    await withNovel(async ({ publish, find, invoke, store, manuscriptId }) => {
      await publish(
        threePhares({
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Le ' },
            { type: 'text', text: 'ph', marks: [{ type: 'bold' }] },
            { type: 'text', text: 'are brille ' },
            { type: 'text', text: 'phare', marks: [{ type: 'italic' }] },
            { type: 'text', text: '.' },
          ],
        }),
      );
      const preview = await find('phare');
      await invoke(
        'manuscripts:replace',
        {
          manuscriptId,
          query: 'phare',
          replacement: 'fanal',
          occurrenceIds: preview.occurrences.map((occurrence) => occurrence.id),
        },
        preview.sequence,
      );

      expect(
        (await store.head(manuscriptId)).state.chapters[0]?.scenes[0]?.blocks[0]?.node,
      ).toEqual({
        type: 'paragraph',
        content: [
          { type: 'text', text: 'Le ' },
          { type: 'text', text: 'fanal', marks: [{ type: 'bold' }] },
          { type: 'text', text: ' brille ' },
          { type: 'text', text: 'fanal', marks: [{ type: 'italic' }] },
          { type: 'text', text: '.' },
        ],
      });
    });
  });

  it('appel de note au milieu du passage : non remplaçable, la note est gardée', async () => {
    await withNovel(async ({ publish, find, invoke, store, manuscriptId }) => {
      await publish(
        threePhares({
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Le phare' },
            {
              type: 'note',
              attrs: { kind: 'footnote' },
              content: [paragraph('Note fictive.') as never],
            },
            { type: 'text', text: ' veille. Un phare' },
            {
              type: 'note',
              attrs: { kind: 'footnote' },
              content: [paragraph('Autre note.') as never],
            },
          ],
        } as BlockNode),
      );
      const before = await store.head(manuscriptId);
      const preview = await find('phare veille');
      expect(preview.occurrences.map((occurrence) => occurrence.replaceable)).toEqual([false]);

      expect(
        await invoke(
          'manuscripts:replace',
          {
            manuscriptId,
            query: 'phare veille',
            replacement: 'fanal',
            occurrenceIds: [preview.occurrences[0]?.id],
          },
          preview.sequence,
        ),
      ).toMatchObject({ ok: false, error: { code: 'INVALID' } });
      expect((await store.head(manuscriptId)).state).toEqual(before.state);

      // Note juste après le passage : gardée à sa place.
      const second = await find('phare');
      await invoke(
        'manuscripts:replace',
        {
          manuscriptId,
          query: 'phare',
          replacement: 'fanal',
          occurrenceIds: second.occurrences.map((occurrence) => occurrence.id),
        },
        second.sequence,
      );
      const node = (await store.head(manuscriptId)).state.chapters[0]?.scenes[0]?.blocks[0]?.node;
      expect(
        (node as { content: { type: string; text?: string }[] }).content.map((inline) =>
          inline.type === 'text' ? inline.text : inline.type,
        ),
      ).toEqual(['Le fanal', 'note', ' veille. Un fanal', 'note']);
    });
  });

  it('« Remplacer par » vide : l’occurrence est supprimée ; un titre ne peut pas être vidé', async () => {
    await withNovel(async ({ publish, find, invoke, store, manuscriptId }) => {
      await publish(threePhares());
      const preview = await find('phare,');
      await invoke(
        'manuscripts:replace',
        {
          manuscriptId,
          query: 'phare,',
          replacement: '',
          occurrenceIds: preview.occurrences.map((occurrence) => occurrence.id),
        },
        preview.sequence,
      );
      expect(
        (await store.head(manuscriptId)).state.chapters[0]?.scenes[0]?.blocks[0]?.node,
      ).toEqual(paragraph('Le  le phare et encore le phare.'));

      await publish(
        threePhares({
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Phare' }],
        }),
      );
      const before = await store.head(manuscriptId);
      const heading = await find('phare');
      const response = (await invoke(
        'manuscripts:replace',
        {
          manuscriptId,
          query: 'phare',
          replacement: '',
          occurrenceIds: heading.occurrences.map((occurrence) => occurrence.id),
        },
        heading.sequence,
      )) as Replaced;
      expect(response.ok).toBe(false);
      expect((await store.head(manuscriptId)).state).toEqual(before.state);
    });
  });

  it('« Annuler ce remplacement » : le texte d’avant revient, dans une nouvelle version', async () => {
    await withNovel(async ({ publish, find, invoke, store, manuscriptId }) => {
      await publish(threePhares());
      const before = await store.head(manuscriptId);
      const preview = await find('phare');
      const replaced = (await invoke(
        'manuscripts:replace',
        {
          manuscriptId,
          query: 'phare',
          replacement: 'fanal',
          occurrenceIds: preview.occurrences.map((occurrence) => occurrence.id),
        },
        preview.sequence,
      )) as Replaced;
      const after = replaced.data?.revision.sequence ?? 0;

      expect(
        await invoke(
          'manuscripts:restore',
          { manuscriptId, sequence: replaced.data?.previousSequence },
          after,
        ),
      ).toMatchObject({ ok: true, data: { revision: { sequence: after + 1 } } });
      expect((await store.head(manuscriptId)).state).toEqual(before.state);
      expect((await find('phare')).total).toBe(3);
    });
  });

  it('texte de remplacement avec retour à la ligne refusé', async () => {
    await withNovel(async ({ publish, find, invoke, manuscriptId }) => {
      await publish(threePhares());
      const preview = await find('phare');
      expect(
        await invoke(
          'manuscripts:replace',
          {
            manuscriptId,
            query: 'phare',
            replacement: 'fa\nnal',
            occurrenceIds: [preview.occurrences[0]?.id],
          },
          preview.sequence,
        ),
      ).toMatchObject({ ok: false, error: { code: 'INVALID' } });
    });
  });
});
