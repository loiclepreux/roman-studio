import { describe, expect, it } from 'vitest';

import { createRsBlock } from '@roman-studio/shared';
import type { SnapshotInfo } from '@roman-studio/writing';

import { paragraph, withNovel } from './fixtures/findNovel.ts';

/**
 * Historique et instantanés sur la vraie base (L08.01 ; REQ-FUN-069.01,
 * 069.02, CA-069). Romans fictifs.
 */

const CHAPTER = '44444444-4444-4444-8444-444444444444';
const SCENE = '55555555-5555-4555-8555-555555555555';
const BLOCK = '66666666-6666-4666-8666-666666666666';

/** Un roman d'un seul paragraphe, au texte donné. */
const novel = (text: string) => ({
  chapters: [
    {
      id: CHAPTER,
      title: 'Chapitre fictif',
      scenes: [
        {
          id: SCENE,
          title: 'Scène fictive',
          status: 'draft' as const,
          blocks: [createRsBlock(BLOCK, paragraph(text))],
        },
      ],
    },
  ],
});

interface Versions {
  revisions: { sequence: number; kind: string; message: string; createdAt: string }[];
  more: boolean;
  snapshots: SnapshotInfo[];
}

type Invoke = (command: string, payload: unknown, expectedRevision?: number) => Promise<unknown>;

async function data<T>(invoke: Invoke, command: string, payload: unknown, revision?: number) {
  const response = (await invoke(command, payload, revision)) as {
    ok: boolean;
    data: T;
    error?: unknown;
  };

  if (!response.ok) {
    throw new Error(`${command} : ${JSON.stringify(response.error)}`);
  }

  return response.data;
}

const textAt = async (invoke: Invoke, manuscriptId: string, sequence?: number) =>
  JSON.stringify(
    (
      await data<{ state: unknown }>(invoke, 'manuscripts:read', {
        manuscriptId,
        ...(sequence === undefined ? {} : { sequence }),
      })
    ).state,
  );

describe('Instantanés (CA-069.01)', () => {
  it('créer un instantané puis modifier : l’instantané rend l’ancien texte', async () => {
    await withNovel(async ({ publish, invoke, manuscriptId }) => {
      await publish(novel('Le phare veille, version d’origine.'));
      const created = await data<SnapshotInfo>(invoke, 'manuscripts:createSnapshot', {
        manuscriptId,
        sequence: 2,
        name: '  Avant relecture  ',
      });
      expect(created).toMatchObject({ sequence: 2, name: 'Avant relecture', origin: 'manual' });

      await publish(novel('Le phare veille, version relue.'));
      const { snapshots } = await data<Versions>(invoke, 'manuscripts:versions', { manuscriptId });
      expect(snapshots.map((snapshot) => [snapshot.name, snapshot.sequence])).toEqual([
        ['Avant relecture', 2],
      ]);
      expect(await textAt(invoke, manuscriptId, snapshots[0]?.sequence)).toContain(
        'version d’origine',
      );
      expect(await textAt(invoke, manuscriptId)).toContain('version relue');
    });
  });

  it('renommer : seul le nom change ; nom vide, révision ou instantané inconnus refusés', async () => {
    await withNovel(async ({ publish, invoke, manuscriptId, database }) => {
      await publish(novel('Texte fictif.'));
      const created = await data<SnapshotInfo>(invoke, 'manuscripts:createSnapshot', {
        manuscriptId,
        sequence: 2,
        name: 'Premier jet',
      });

      const renamed = await data<SnapshotInfo>(invoke, 'manuscripts:renameSnapshot', {
        manuscriptId,
        snapshotId: created.snapshotId,
        name: 'Premier jet relu',
      });
      expect(renamed).toMatchObject({
        snapshotId: created.snapshotId,
        sequence: 2,
        name: 'Premier jet relu',
        origin: 'manual',
        createdAt: created.createdAt,
      });
      expect(renamed.renamedAt).toBeDefined();

      for (const name of ['', '   ', 'a\nb', 'x'.repeat(201)]) {
        expect(
          await invoke('manuscripts:renameSnapshot', {
            manuscriptId,
            snapshotId: created.snapshotId,
            name,
          }),
        ).toMatchObject({ ok: false, error: { code: 'INVALID' } });
      }

      expect(
        await invoke('manuscripts:createSnapshot', { manuscriptId, sequence: 99, name: 'Futur' }),
      ).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
      expect(
        await invoke('manuscripts:renameSnapshot', {
          manuscriptId,
          snapshotId: '77777777-7777-4777-8777-777777777777',
          name: 'Inconnu',
        }),
      ).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });

      // Instantané d'un autre roman : introuvable depuis celui-ci.
      const other = await data<{ manuscriptId: string }>(invoke, 'manuscripts:createNovel', {
        title: 'Autre roman fictif',
      });
      const foreign = await data<SnapshotInfo>(invoke, 'manuscripts:createSnapshot', {
        manuscriptId: other.manuscriptId,
        sequence: 1,
        name: 'Ailleurs',
      });
      expect(
        await invoke('manuscripts:renameSnapshot', {
          manuscriptId,
          snapshotId: foreign.snapshotId,
          name: 'Détourné',
        }),
      ).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });

      // Directement dans la base : la révision visée ne change pas, rien ne s'efface.
      expect(() => database.prepare("UPDATE snapshots SET origin = 'auto'").run()).toThrow(
        /RS_IMMUTABLE/u,
      );
      expect(() => database.prepare('DELETE FROM snapshots').run()).toThrow(/RS_IMMUTABLE/u);
    });
  });

  it('suppression définitive du roman : ses instantanés partent avec lui ; roman à la corbeille refusé', async () => {
    await withNovel(async ({ publish, invoke, manuscriptId, database }) => {
      await publish(novel('Texte fictif.'));
      await data(invoke, 'manuscripts:createSnapshot', {
        manuscriptId,
        sequence: 2,
        name: 'Gardé',
      });
      await data(invoke, 'manuscripts:trashNovel', { manuscriptId, trashed: true });

      expect(
        await invoke('manuscripts:createSnapshot', { manuscriptId, sequence: 2, name: 'Non' }),
      ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });

      await data(invoke, 'manuscripts:purgeNovel', { manuscriptId, confirmTitle: 'Roman fictif' });
      expect(database.prepare('SELECT COUNT(*) AS n FROM snapshots').get()?.['n']).toBe(0);
    });
  });
});

describe('Historique (CA-069.02, CA-069)', () => {
  it('versions de la plus récente à la plus ancienne, par pages, avec nature et message', async () => {
    await withNovel(async ({ publish, invoke, manuscriptId }) => {
      for (const text of ['Un.', 'Deux.', 'Trois.', 'Quatre.']) {
        await publish(novel(text));
      }

      const first = await data<Versions>(invoke, 'manuscripts:versions', {
        manuscriptId,
        limit: 2,
      });
      expect(first.revisions.map((revision) => revision.sequence)).toEqual([5, 4]);
      expect(first.more).toBe(true);

      const second = await data<Versions>(invoke, 'manuscripts:versions', {
        manuscriptId,
        before: 4,
        limit: 2,
      });
      expect(second.revisions.map((revision) => revision.sequence)).toEqual([3, 2]);
      expect(second.more).toBe(true);

      const last = await data<Versions>(invoke, 'manuscripts:versions', {
        manuscriptId,
        before: 2,
        limit: 2,
      });
      expect(last.revisions.map((revision) => [revision.sequence, revision.kind])).toEqual([
        [1, 'initial'],
      ]);
      expect(last.more).toBe(false);
      expect(first.revisions[0]).toMatchObject({ kind: 'edit', message: 'Essai' });
    });
  });

  it('restaurer crée une nouvelle version sans rien effacer ; la version remplacée reçoit un instantané', async () => {
    await withNovel(async ({ publish, invoke, manuscriptId }) => {
      await publish(novel('Texte d’origine.'));
      await publish(novel('Texte modifié.'));

      const restored = await data<{ revision: { sequence: number; kind: string } }>(
        invoke,
        'manuscripts:restore',
        { manuscriptId, sequence: 2 },
        3,
      );
      expect(restored.revision).toMatchObject({ sequence: 4, kind: 'restore' });
      expect(await textAt(invoke, manuscriptId)).toContain('Texte d’origine.');
      expect(await textAt(invoke, manuscriptId, 3)).toContain('Texte modifié.');

      const versions = await data<Versions>(invoke, 'manuscripts:versions', { manuscriptId });
      expect(versions.revisions.map((revision) => revision.sequence)).toEqual([4, 3, 2, 1]);
      expect(
        versions.snapshots.map((snapshot) => [snapshot.name, snapshot.sequence, snapshot.origin]),
      ).toEqual([['Avant la restauration de la version 2', 3, 'auto']]);
    });
  });

  it('restauration refusée (texte changé entre-temps) : ni version ni instantané', async () => {
    await withNovel(async ({ publish, invoke, manuscriptId }) => {
      await publish(novel('Texte d’origine.'));
      await publish(novel('Texte modifié.'));

      expect(await invoke('manuscripts:restore', { manuscriptId, sequence: 2 }, 2)).toMatchObject({
        ok: false,
        error: { code: 'CONFLICT' },
      });
      const versions = await data<Versions>(invoke, 'manuscripts:versions', { manuscriptId });
      expect(versions.revisions).toHaveLength(3);
      expect(versions.snapshots).toEqual([]);
    });
  });

  it('remplacement : instantané automatique de la version d’avant', async () => {
    await withNovel(async ({ publish, find, invoke, manuscriptId }) => {
      await publish(novel('Le phare veille.'));
      const preview = await find('phare');
      await data(
        invoke,
        'manuscripts:replace',
        {
          manuscriptId,
          query: 'phare',
          replacement: 'fanal',
          occurrenceIds: preview.occurrences.map((occurrence) => occurrence.id),
        },
        preview.sequence,
      );

      const { snapshots } = await data<Versions>(invoke, 'manuscripts:versions', { manuscriptId });
      expect(
        snapshots.map((snapshot) => [snapshot.name, snapshot.sequence, snapshot.origin]),
      ).toEqual([['Avant le remplacement de « phare » par « fanal »', 2, 'auto']]);
      expect(await textAt(invoke, manuscriptId, 2)).toContain('Le phare veille.');
    });
  });
});
