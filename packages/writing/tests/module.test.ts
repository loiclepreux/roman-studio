import { describe, expect, it } from 'vitest';

import {
  CommandBus,
  MemoryIdempotencyStore,
  MemoryJournal,
  ModuleRegistry,
} from '@roman-studio/core';
import { blockPlainText } from '@roman-studio/shared';

import { manuscriptsModule } from '../src/module.ts';
import type { ManuscriptSnapshot } from '../src/store.ts';
import { MemoryManuscriptStore } from './fixtures/memoryStore.ts';

let sequence = 0;
const nextId = (prefix: string) => {
  sequence += 1;
  return `${prefix}-${sequence.toString(16).padStart(12, '0')}`;
};

function setup() {
  const store = new MemoryManuscriptStore();
  const registry = new ModuleRegistry();
  registry.register(manuscriptsModule(store, { newId: () => nextId('66666666-6666-4666-8666') }));
  const bus = new CommandBus(registry, {
    idempotency: new MemoryIdempotencyStore(),
    journal: new MemoryJournal(),
  });

  const invoke = async (
    command: string,
    payload: unknown,
    extra: { expectedRevision?: number; commandId?: string } = {},
  ) =>
    bus.dispatch(command, {
      requestId: nextId('11111111-1111-4111-8111'),
      commandId: extra.commandId ?? nextId('22222222-2222-4222-8222'),
      ...(extra.expectedRevision === undefined ? {} : { expectedRevision: extra.expectedRevision }),
      payload,
    });

  const data = async <T>(promise: Promise<unknown>): Promise<T> => {
    const response = (await promise) as { ok: boolean; data?: T; error?: unknown };

    if (!response.ok) {
      throw new Error(`échec inattendu : ${JSON.stringify(response.error)}`);
    }

    return response.data as T;
  };

  return { store, invoke, data };
}

const paragraph = (text: string) => ({
  type: 'paragraph' as const,
  content: [{ type: 'text' as const, text }],
});

const textOf = (snapshot: ManuscriptSnapshot) =>
  snapshot.state.chapters
    .flatMap((chapter) => chapter.scenes.flatMap((scene) => scene.blocks))
    .map((block) => blockPlainText(block.node))
    .join(' | ');

async function newManuscript(context: ReturnType<typeof setup>) {
  const { invoke, data } = context;
  const { projectId } = await data<{ projectId: string }>(
    invoke('manuscripts:createProject', { title: 'Projet fictif' }),
  );
  const { manuscriptId } = await data<{ manuscriptId: string }>(
    invoke('manuscripts:createManuscript', { projectId, title: 'Roman fictif' }),
  );
  const chapterId = '77777777-7777-4777-8777-000000000001';
  const sceneId = '77777777-7777-4777-8777-000000000002';
  const blockId = '77777777-7777-4777-8777-000000000003';

  await data(
    invoke(
      'manuscripts:change',
      {
        manuscriptId,
        changes: [
          { op: 'addChapter', chapterId, title: 'Chapitre 1' },
          { op: 'addScene', chapterId, sceneId, title: 'Scène 1' },
          { op: 'insertBlock', sceneId, blockId, node: paragraph('Texte initial.') },
        ],
      },
      { expectedRevision: 1 },
    ),
  );

  return { projectId, manuscriptId, blockId };
}

describe('Commandes du manuscrit (domaine avec stockage en mémoire)', () => {
  it('projet, manuscrit, première modification : révision 2', async () => {
    const context = setup();
    const { manuscriptId } = await newManuscript(context);
    const head = await context.data<ManuscriptSnapshot>(
      context.invoke('manuscripts:read', { manuscriptId }),
    );

    expect(head.revision.sequence).toBe(2);
    expect(textOf(head)).toBe('Texte initial.');
  });

  it('deux sauvegardes sur la même révision : la seconde est en CONFLICT, sans écraser (CA-014.04)', async () => {
    const context = setup();
    const { manuscriptId, blockId } = await newManuscript(context);
    const save = (text: string) =>
      context.invoke(
        'manuscripts:change',
        { manuscriptId, changes: [{ op: 'setBlock', blockId, node: paragraph(text) }] },
        { expectedRevision: 2 },
      );

    expect(await save('Première version.')).toMatchObject({ ok: true });
    expect(await save('Seconde version.')).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT', retryable: true },
    });

    const head = await context.data<ManuscriptSnapshot>(
      context.invoke('manuscripts:read', { manuscriptId }),
    );
    expect(head.revision.sequence).toBe(3);
    expect(textOf(head)).toBe('Première version.');
  });

  it('modification sans révision attendue : refusée', async () => {
    const context = setup();
    const { manuscriptId, blockId } = await newManuscript(context);

    expect(
      await context.invoke('manuscripts:change', {
        manuscriptId,
        changes: [{ op: 'setBlock', blockId, node: paragraph('x') }],
      }),
    ).toMatchObject({ ok: false, error: { code: 'INVALID' } });
  });

  it('accepter une correction puis l’annuler : texte initial restauré, historique conservé (CA-006.04)', async () => {
    const context = setup();
    const { manuscriptId, blockId } = await newManuscript(context);

    await context.data(
      context.invoke(
        'manuscripts:change',
        {
          manuscriptId,
          changes: [{ op: 'setBlock', blockId, node: paragraph('Texte corrigé.') }],
          message: 'Correction acceptée',
        },
        { expectedRevision: 2 },
      ),
    );
    await context.data(
      context.invoke('manuscripts:restore', { manuscriptId, sequence: 2 }, { expectedRevision: 3 }),
    );

    const head = await context.data<ManuscriptSnapshot>(
      context.invoke('manuscripts:read', { manuscriptId }),
    );
    expect(textOf(head)).toBe('Texte initial.');
    expect(head.revision).toMatchObject({ sequence: 4, kind: 'restore' });

    const { revisions } = await context.data<{ revisions: { kind: string }[] }>(
      context.invoke('manuscripts:history', { manuscriptId }),
    );
    expect(revisions.map((revision) => revision.kind)).toEqual([
      'initial',
      'edit',
      'edit',
      'restore',
    ]);

    // L'annulation s'annule à son tour.
    await context.data(
      context.invoke('manuscripts:restore', { manuscriptId, sequence: 3 }, { expectedRevision: 4 }),
    );
    expect(
      textOf(
        await context.data<ManuscriptSnapshot>(
          context.invoke('manuscripts:read', { manuscriptId }),
        ),
      ),
    ).toBe('Texte corrigé.');
  });

  it('même commandId rejoué : une seule révision', async () => {
    const context = setup();
    const { manuscriptId, blockId } = await newManuscript(context);
    const commandId = '88888888-8888-4888-8888-000000000001';
    const save = () =>
      context.invoke(
        'manuscripts:change',
        { manuscriptId, changes: [{ op: 'setBlock', blockId, node: paragraph('Une fois.') }] },
        { expectedRevision: 2, commandId },
      );

    const first = await save();
    const second = await save();

    expect(second).toEqual(first);
    expect(await context.store.history(manuscriptId)).toHaveLength(3);
  });

  it('lecture d’une révision antérieure et recherche', async () => {
    const context = setup();
    const { projectId, manuscriptId } = await newManuscript(context);

    const first = await context.data<ManuscriptSnapshot>(
      context.invoke('manuscripts:read', { manuscriptId, sequence: 1 }),
    );
    expect(first.state.chapters).toEqual([]);

    const { hits } = await context.data<{ hits: { blockId: string }[] }>(
      context.invoke('manuscripts:search', { projectId, query: 'INITIAL' }),
    );
    expect(hits).toHaveLength(1);
  });

  it('manuscrit inconnu : NOT_FOUND ; titre vide : INVALID', async () => {
    const context = setup();

    expect(
      await context.invoke('manuscripts:read', {
        manuscriptId: '99999999-9999-4999-8999-000000000001',
      }),
    ).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
    expect(await context.invoke('manuscripts:createProject', { title: '   ' })).toMatchObject({
      ok: false,
      error: { code: 'INVALID' },
    });
  });
});

describe('Bibliothèque et nouveau roman (L05.03 ; REQ-FUN-001.01, 001.02)', () => {
  it('nouveau roman : projet et manuscrit créés ensemble, listés dans la bibliothèque', async () => {
    const { invoke, data } = setup();

    const created = await data<{ projectId: string; manuscriptId: string }>(
      invoke('manuscripts:createNovel', { title: '  Le Phare fictif  ' }),
    );
    const { novels } = await data<{
      novels: { projectId: string; manuscriptId: string; title: string }[];
    }>(invoke('manuscripts:library', {}));

    expect(novels).toEqual([expect.objectContaining({ ...created, title: 'Le Phare fictif' })]);
    // Le manuscrit est utilisable aussitôt.
    expect(
      await data<{ revision: { sequence: number } }>(
        invoke('manuscripts:read', { manuscriptId: created.manuscriptId }),
      ),
    ).toMatchObject({ revision: { sequence: 1 } });
  });

  it('titre vide ou trop long : refusé, rien de créé', async () => {
    const { invoke, data } = setup();

    for (const title of ['   ', 'x'.repeat(201)]) {
      expect(await invoke('manuscripts:createNovel', { title })).toMatchObject({
        ok: false,
        error: { code: 'INVALID' },
      });
    }

    expect(await data(invoke('manuscripts:library', {}))).toEqual({ novels: [] });
  });
});

describe('Vie des ouvrages (L06.01 ; REQ-FUN-004.01, 025.01 à 025.04)', () => {
  type Library = {
    novels: { manuscriptId: string; title: string; kind: string; synopsis: string }[];
  };

  it('roman et nouvelle : types distincts dans la bibliothèque (CA-004.01)', async () => {
    const { invoke, data } = setup();
    await data(invoke('manuscripts:createNovel', { title: 'Roman fictif' }));
    await data(invoke('manuscripts:createNovel', { title: 'Nouvelle fictive', kind: 'nouvelle' }));

    const { novels } = await data<Library>(invoke('manuscripts:library', {}));
    expect(novels.map((novel) => [novel.title, novel.kind]).sort()).toEqual([
      ['Nouvelle fictive', 'nouvelle'],
      ['Roman fictif', 'roman'],
    ]);
    expect(await invoke('manuscripts:createNovel', { title: 'x', kind: 'essai' })).toMatchObject({
      ok: false,
      error: { code: 'INVALID' },
    });
  });

  it('titre, type et synopsis modifiés : relus à l’ouverture (CA-025.02)', async () => {
    const { invoke, data } = setup();
    const { manuscriptId } = await data<{ manuscriptId: string }>(
      invoke('manuscripts:createNovel', { title: 'Brouillon fictif' }),
    );

    await data(
      invoke('manuscripts:updateNovel', {
        manuscriptId,
        title: 'Le Phare fictif',
        kind: 'nouvelle',
        synopsis: 'Une gardienne de phare fictive.',
      }),
    );
    const { novels } = await data<Library>(invoke('manuscripts:library', {}));
    expect(novels[0]).toMatchObject({
      title: 'Le Phare fictif',
      kind: 'nouvelle',
      synopsis: 'Une gardienne de phare fictive.',
    });
    expect(
      await data<{ title: string }>(invoke('manuscripts:read', { manuscriptId })),
    ).toMatchObject({ title: 'Le Phare fictif' });
    expect(
      await invoke('manuscripts:updateNovel', {
        manuscriptId,
        title: 'x',
        kind: 'roman',
        synopsis: 'y'.repeat(5001),
      }),
    ).toMatchObject({ ok: false, error: { code: 'INVALID' } });
  });

  it('dupliquer : identifiants distincts, texte identique ; archiver l’original (CA-025.01)', async () => {
    const { invoke, data } = setup();
    const { manuscriptId } = await data<{ manuscriptId: string }>(
      invoke('manuscripts:createNovel', { title: 'Original fictif' }),
    );
    await data(
      invoke(
        'manuscripts:change',
        {
          manuscriptId,
          changes: [
            { op: 'addChapter', chapterId: nextId('aaaaaaaa-aaaa-4aaa-8aaa'), title: 'Chapitre 1' },
          ],
        },
        { expectedRevision: 1 },
      ),
    );
    const original = await data<ManuscriptSnapshot>(invoke('manuscripts:read', { manuscriptId }));
    const chapterId = original.state.chapters[0]?.id ?? '';
    await data(
      invoke(
        'manuscripts:change',
        {
          manuscriptId,
          changes: [
            {
              op: 'addScene',
              chapterId,
              sceneId: nextId('bbbbbbbb-bbbb-4bbb-8bbb'),
              title: 'Scène 1',
            },
          ],
        },
        { expectedRevision: 2 },
      ),
    );
    const withScene = await data<ManuscriptSnapshot>(invoke('manuscripts:read', { manuscriptId }));
    const sceneId = withScene.state.chapters[0]?.scenes[0]?.id ?? '';
    await data(
      invoke(
        'manuscripts:change',
        {
          manuscriptId,
          changes: [
            {
              op: 'insertBlock',
              sceneId,
              blockId: nextId('cccccccc-cccc-4ccc-8ccc'),
              node: paragraph('Texte fictif.'),
            },
          ],
        },
        { expectedRevision: 3 },
      ),
    );
    const source = await data<ManuscriptSnapshot>(invoke('manuscripts:read', { manuscriptId }));

    const copy = await data<{ manuscriptId: string; projectId: string }>(
      invoke('manuscripts:duplicateNovel', { manuscriptId }),
    );
    const copied = await data<ManuscriptSnapshot>(
      invoke('manuscripts:read', { manuscriptId: copy.manuscriptId }),
    );

    expect(copied.title).toBe('Original fictif (copie)');
    expect(textOf(copied)).toEqual(textOf(source));
    const ids = (snapshot: ManuscriptSnapshot) => [
      snapshot.manuscriptId,
      snapshot.projectId,
      ...snapshot.state.chapters.flatMap((chapter) => [
        chapter.id,
        ...chapter.scenes.flatMap((scene) => [scene.id, ...scene.blocks.map((block) => block.id)]),
      ]),
    ];
    expect(ids(copied).filter((id) => ids(source).includes(id))).toEqual([]);

    await data(invoke('manuscripts:archiveNovel', { manuscriptId, archived: true }));
    const active = await data<Library>(invoke('manuscripts:library', {}));
    const archives = await data<Library>(invoke('manuscripts:library', { view: 'archives' }));
    expect(active.novels.map((novel) => novel.title)).toEqual(['Original fictif (copie)']);
    expect(archives.novels.map((novel) => novel.title)).toEqual(['Original fictif']);
    // L'original archivé reste intact.
    expect(
      textOf(await data<ManuscriptSnapshot>(invoke('manuscripts:read', { manuscriptId }))),
    ).toEqual(textOf(source));
  });

  it('corbeille puis restauration : contenu intact ; à la corbeille, plus d’édition (CA-025.03)', async () => {
    const { invoke, data } = setup();
    const { manuscriptId } = await data<{ manuscriptId: string }>(
      invoke('manuscripts:createNovel', { title: 'Roman fictif' }),
    );
    const before = await data<ManuscriptSnapshot>(invoke('manuscripts:read', { manuscriptId }));

    await data(invoke('manuscripts:trashNovel', { manuscriptId, trashed: true }));
    expect((await data<Library>(invoke('manuscripts:library', {}))).novels).toEqual([]);
    expect(
      (await data<Library>(invoke('manuscripts:library', { view: 'corbeille' }))).novels,
    ).toHaveLength(1);
    expect(
      await invoke(
        'manuscripts:change',
        {
          manuscriptId,
          changes: [{ op: 'addChapter', chapterId: nextId('dddddddd-dddd-4ddd-8ddd'), title: 'x' }],
        },
        { expectedRevision: 1 },
      ),
    ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });

    await data(invoke('manuscripts:trashNovel', { manuscriptId, trashed: false }));
    expect(await data<ManuscriptSnapshot>(invoke('manuscripts:read', { manuscriptId }))).toEqual(
      before,
    );
    expect((await data<Library>(invoke('manuscripts:library', {}))).novels).toHaveLength(1);
  });

  it('suppression définitive : seulement depuis la corbeille, titre retapé ; annulée, rien n’est effacé (CA-025.04)', async () => {
    const { invoke, data } = setup();
    const { manuscriptId } = await data<{ manuscriptId: string }>(
      invoke('manuscripts:createNovel', { title: 'Roman fictif' }),
    );

    expect(
      await invoke('manuscripts:purgeNovel', { manuscriptId, confirmTitle: 'Roman fictif' }),
    ).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });

    await data(invoke('manuscripts:trashNovel', { manuscriptId, trashed: true }));
    for (const confirmTitle of ['', 'roman fictif', 'Roman']) {
      expect(await invoke('manuscripts:purgeNovel', { manuscriptId, confirmTitle })).toMatchObject({
        ok: false,
        error: { code: 'INVALID' },
      });
    }
    expect(
      (await data<Library>(invoke('manuscripts:library', { view: 'corbeille' }))).novels,
    ).toHaveLength(1);

    await data(invoke('manuscripts:purgeNovel', { manuscriptId, confirmTitle: 'Roman fictif' }));
    expect(
      (await data<Library>(invoke('manuscripts:library', { view: 'corbeille' }))).novels,
    ).toEqual([]);
    expect(await invoke('manuscripts:read', { manuscriptId })).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });
});
