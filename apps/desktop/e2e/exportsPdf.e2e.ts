import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { checkPdf } from '@roman-studio/export/pdf-check';
import { expectedPdf } from '@roman-studio/export/pdf-expected';
import type { ManuscriptState } from '@roman-studio/writing';

import { buildDocx } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { png } from '../../../packages/import/tests/fixtures/media.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Exportation PDF dans l'application (L09.02 ; CA-064.01, CA-064.03,
 * CA-064.04) : rendu par la fenêtre Chromium cachée, relecture par le
 * worker « pdfcheck » réel, publication sûre. Romans fictifs ; la fenêtre
 * « Enregistrer sous » est remplacée par un choix fictif.
 */

let launched: LaunchedApp;
let exports: string;

beforeAll(async () => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  const userData = mkdtempSync(join(tmpdir(), 'rs-poc-l09-pdf-e2e-'));
  exports = join(userData, 'Exports');
  mkdirSync(exports, { recursive: true });
  // Reste d'un rendu coupé : effacé au démarrage.
  mkdirSync(join(userData, 'exportation', 'rendu-coupe'), { recursive: true });
  writeFileSync(join(userData, 'exportation', 'rendu-coupe', 'document.html'), 'reste fictif');

  launched = await launchApp({ userData });

  const source = join(userData, 'phare-fictif.docx');
  writeFileSync(
    source,
    buildDocx({
      styles: [
        { id: 'Heading1', name: 'heading 1', type: 'paragraph', outline: 0 },
        { id: 'Heading2', name: 'heading 2', type: 'paragraph', outline: 1 },
      ],
      core: { title: 'Le Phare fictif' },
      blocks: [
        { runs: [{ t: 'Chapitre premier' }], style: 'Heading1' },
        { runs: [{ t: 'Arrivée' }], style: 'Heading2' },
        { runs: [{ t: 'La gardienne fictive allume la lampe.' }] },
        { runs: [{ image: 0 }] },
        { runs: [{ t: 'Chapitre deux' }], style: 'Heading1' },
        { runs: [{ t: 'Le navire approche, « enfin ».' }] },
      ],
      images: [{ part: 'word/media/image1.png', bytes: png(3, 2, 5), alt: 'Un phare fictif' }],
    }),
  );

  await launched.app.evaluate(
    ({ dialog }, [document, folder]) => {
      dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [document] });
      dialog.showSaveDialog = () =>
        Promise.resolve({ canceled: false, filePath: `${folder}/Le Phare fictif.pdf` });
    },
    [source, exports] as const,
  );
}, 120_000);

afterAll(async () => {
  await launched.close();
});

const invoke = (command: string, payload: unknown, expectedRevision?: number) =>
  launched.page.evaluate(
    ([name, value, revision]) =>
      window.romanStudio.invoke(name, {
        requestId: crypto.randomUUID(),
        commandId: crypto.randomUUID(),
        payload: value,
        ...(revision === undefined ? {} : { expectedRevision: revision }),
      }),
    [command, payload, expectedRevision] as const,
  ) as Promise<{ ok: boolean; data?: Record<string, unknown>; error?: { code: string } }>;

const data = async <T>(command: string, payload: unknown, expectedRevision?: number) => {
  const response = await invoke(command, payload, expectedRevision);
  expect(response.ok, `${command} : ${JSON.stringify(response.error)}`).toBe(true);
  return response.data as T;
};

let manuscriptId: string;

describe('Exportation PDF dans l’application (L09.02)', () => {
  it('au démarrage : le reste d’un rendu coupé est effacé', () => {
    expect(readdirSync(join(launched.userData, 'exportation'))).toEqual([]);
  });

  it('préparer, choisir, exporter : PDF publié, relu à l’identique (CA-064.01)', async () => {
    const { token } = await data<{ token: string }>('imports:choose', {});
    const { importId } = await data<{ importId: string }>('imports:prepare', { token });
    ({ manuscriptId } = await data<{ manuscriptId: string }>('imports:confirm', { importId }));

    const prepared = await data<{
      exportId: string;
      report: { format: string; exportable: boolean };
    }>('exports:prepare', { manuscriptId, format: 'pdf' });
    expect(prepared.report).toMatchObject({ format: 'pdf', exportable: true });
    expect(await data('exports:chooseDestination', { exportId: prepared.exportId })).toEqual({
      name: 'Le Phare fictif.pdf',
      exists: false,
    });
    expect(
      await data('exports:confirm', { exportId: prepared.exportId, replace: false }),
    ).toMatchObject({ name: 'Le Phare fictif.pdf', replaced: false });

    const file = join(exports, 'Le Phare fictif.pdf');
    const bytes = readFileSync(file);
    expect(bytes.subarray(0, 5).toString()).toBe('%PDF-');

    // Relecture indépendante, ici dans le processus d'essai.
    const { state } = await data<{ state: ManuscriptState }>('manuscripts:read', { manuscriptId });
    const result = await checkPdf(bytes, {
      title: 'Le Phare fictif',
      texts: expectedPdf(state).texts,
      pageNumbers: true,
    });
    expect(result.problems).toEqual([]);
    expect(result.pages).toBe(2);
    expect(readdirSync(exports)).toEqual(['Le Phare fictif.pdf']);
    expect(readdirSync(join(launched.userData, 'exportation'))).toEqual([]);
  });

  it('caractère sans dessin dans la police : export bloqué, chapitre indiqué', async () => {
    const head = await data<{
      revision: { sequence: number };
      state: { chapters: { scenes: { id: string }[] }[] };
    }>('manuscripts:read', { manuscriptId });
    await data(
      'manuscripts:change',
      {
        manuscriptId,
        changes: [
          {
            op: 'insertBlock',
            sceneId: head.state.chapters[1]?.scenes[0]?.id ?? '',
            node: { type: 'paragraph', content: [{ type: 'text', text: 'Un phare 🗼 fictif.' }] },
          },
        ],
      },
      head.revision.sequence,
    );

    const prepared = await data<{
      exportId: string;
      report: { exportable: boolean; blocking: { code: string; chapters: number[] }[] };
    }>('exports:prepare', { manuscriptId, format: 'pdf' });
    expect(prepared.report.exportable).toBe(false);
    expect(prepared.report.blocking).toEqual([
      expect.objectContaining({ code: 'GLYPH_MISSING', chapters: [2] }),
    ]);

    // Le Word, lui, reste possible.
    const word = await data<{ report: { exportable: boolean } }>('exports:prepare', {
      manuscriptId,
      format: 'docx',
    });
    expect(word.report.exportable).toBe(true);
  });

  it('journal : format PDF, nombres et codes seulement', () => {
    const events = launched.journal().filter((entry) => entry['type'] === 'export');

    expect(events).toEqual([
      expect.objectContaining({ outcome: 'published', format: 'pdf', replaced: false }),
    ]);
    expect(JSON.stringify(events)).not.toContain('Phare');
    expect(existsSync(join(exports, 'Le Phare fictif.pdf'))).toBe(true);
  });
});
