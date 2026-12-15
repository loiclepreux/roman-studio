import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp();
});

afterAll(async () => {
  await launched.close();
});

/** Commande envoyée par la fenêtre, avec commandId et révision attendue. */
const invoke = (command: string, payload: unknown, expectedRevision?: number) =>
  launched.page.evaluate(
    ([name, value, expected]) =>
      window.romanStudio.invoke(name, {
        requestId: crypto.randomUUID(),
        commandId: crypto.randomUUID(),
        ...(expected === null ? {} : { expectedRevision: expected }),
        payload: value,
      }),
    [command, payload, expectedRevision ?? null] as const,
  );

async function data<T>(promise: Promise<unknown>): Promise<T> {
  const response = (await promise) as { ok: boolean; data?: T; error?: unknown };

  if (!response.ok) {
    throw new Error(`échec inattendu : ${JSON.stringify(response.error)}`);
  }

  return response.data as T;
}

const CHAPTER = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000001';
const SCENE = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000002';
const BLOCK = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000003';

const paragraph = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

describe('Manuscrits dans l’application (L04.01b)', () => {
  it('créer un projet sans réseau : la base est dans l’espace de travail local (CA-014.01)', async () => {
    await data(invoke('manuscripts:createProject', { title: 'Projet fictif' }));

    expect(existsSync(join(launched.workspace, 'roman-studio.db'))).toBe(true);
    expect(existsSync(join(launched.userData, 'data', 'roman-studio.db'))).toBe(false);
  });

  it('deux versions concurrentes : la seconde est en CONFLICT, sans écraser la première (scénario du chapitre 14)', async () => {
    const { projectId } = await data<{ projectId: string }>(
      invoke('manuscripts:createProject', { title: 'Projet fictif' }),
    );
    const { manuscriptId } = await data<{ manuscriptId: string }>(
      invoke('manuscripts:createManuscript', { projectId, title: 'Roman fictif' }),
    );
    await data(
      invoke(
        'manuscripts:change',
        {
          manuscriptId,
          changes: [
            { op: 'addChapter', chapterId: CHAPTER, title: 'Chapitre 1' },
            { op: 'addScene', chapterId: CHAPTER, sceneId: SCENE, title: 'Scène 1' },
            {
              op: 'insertBlock',
              sceneId: SCENE,
              blockId: BLOCK,
              node: paragraph('Texte initial.'),
            },
          ],
        },
        1,
      ),
    );

    const save = (text: string) =>
      invoke(
        'manuscripts:change',
        { manuscriptId, changes: [{ op: 'setBlock', blockId: BLOCK, node: paragraph(text) }] },
        2,
      );

    expect(await save('Version A.')).toMatchObject({ ok: true });
    expect(await save('Version B.')).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });

    const head = await data<{
      revision: { sequence: number };
      state: { chapters: { scenes: { blocks: { node: { content: { text: string }[] } }[] }[] }[] };
    }>(invoke('manuscripts:read', { manuscriptId }));

    expect(head.revision.sequence).toBe(3);
    expect(head.state.chapters[0]?.scenes[0]?.blocks[0]?.node.content[0]?.text).toBe('Version A.');
  });
});
