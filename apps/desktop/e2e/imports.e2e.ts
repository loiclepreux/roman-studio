import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildDocx } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Importation Word dans l'application (L07.02) : analyse par le worker
 * isolé réel, zone d'attente, confirmation, nettoyage au démarrage.
 * Document fictif.
 */

const ORPHAN = 'a'.repeat(64);
const DOCUMENT = buildDocx({
  styles: [{ id: 'Heading1', name: 'heading 1', type: 'paragraph', outline: 0 }],
  core: { title: 'La Baie fictive' },
  blocks: [
    { runs: [{ t: 'Chapitre premier' }], style: 'Heading1' },
    { runs: [{ t: 'La marée fictive monte.' }] },
  ],
});
const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp({
    // Restes d'une importation coupée : attente et copie que rien ne cite.
    prepareWorkspace: (workspace) => {
      mkdirSync(join(workspace, 'sources', '.attente'), { recursive: true });
      writeFileSync(join(workspace, 'sources', '.attente', 'coupee.docx'), 'reste fictif');
      writeFileSync(join(workspace, 'sources', `${ORPHAN}.docx`), 'copie orpheline fictive');
    },
  });
  const file = join(launched.userData, 'baie-fictive.docx');
  writeFileSync(file, DOCUMENT);

  // Remplace la fenêtre de choix du système par un choix fictif.
  await launched.app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, file);
});

afterAll(async () => {
  await launched.close();
});

const invoke = (command: string, payload: unknown) =>
  launched.page.evaluate(
    ([name, value]) =>
      window.romanStudio.invoke(name, {
        requestId: crypto.randomUUID(),
        commandId: crypto.randomUUID(),
        payload: value,
      }),
    [command, payload] as const,
  );

describe('Importation Word dans l’application (L07.02 ; CA-002.01, CA-031.02)', () => {
  it('au démarrage : restes d’importations coupées retirés', () => {
    const sources = join(launched.workspace, 'sources');

    expect(existsSync(join(sources, `${ORPHAN}.docx`))).toBe(false);
    expect(
      existsSync(join(sources, '.attente')) ? readdirSync(join(sources, '.attente')) : [],
    ).toEqual([]);
  });

  it('choisir, analyser, confirmer : roman créé, copie immuable, aucun chemin transmis', async () => {
    const chosen = (await invoke('imports:choose', {})) as { ok: boolean; data: { token: string } };
    expect(chosen).toMatchObject({ ok: true, data: { name: 'baie-fictive.docx' } });

    const prepared = (await invoke('imports:prepare', { token: chosen.data.token })) as {
      ok: boolean;
      data: { importId: string; title: string };
    };
    expect(prepared).toMatchObject({ ok: true, data: { title: 'La Baie fictive' } });

    const confirmed = (await invoke('imports:confirm', { importId: prepared.data.importId })) as {
      ok: boolean;
      data: { manuscriptId: string };
    };
    expect(confirmed.ok).toBe(true);
    expect(JSON.stringify([chosen, prepared, confirmed])).not.toContain(launched.userData);

    const library = (await invoke('manuscripts:library', { view: 'active' })) as {
      data: { novels: { title: string }[] };
    };
    expect(library.data.novels.map((novel) => novel.title)).toContain('La Baie fictive');

    const copy = join(launched.workspace, 'sources', `${sha256(DOCUMENT)}.docx`);
    expect(statSync(copy).mode & 0o222).toBe(0);
  });

  it('jeton inventé ou importation inconnue : refusés', async () => {
    expect(await invoke('imports:prepare', { token: 'inventé' })).toMatchObject({ ok: false });
    expect(
      await invoke('imports:confirm', { importId: '00000000-0000-4000-8000-000000000000' }),
    ).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
  });
});
