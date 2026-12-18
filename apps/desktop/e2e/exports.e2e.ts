import { createHash } from 'node:crypto';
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

import { analyzeDocument } from '@roman-studio/import';

import { buildDocx } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { png } from '../../../packages/import/tests/fixtures/media.ts';
import { launchApp, type LaunchedApp } from './launch.ts';

/**
 * Exportation Word dans l'application (L09.01 ; CA-064.01, CA-064.04) :
 * génération par le worker isolé réel, relecture par le worker « docx »,
 * publication sûre, reprise au démarrage. Romans fictifs ; la fenêtre
 * « Enregistrer sous » est remplacée par un choix fictif.
 */

const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const OLD = Buffer.from('ancien export fictif, à préserver');
const EXPORT_ID = '0123abcd-0000-4000-8000-0000000000e2';

let launched: LaunchedApp;
let exports: string;
let interrupted: string;

beforeAll(async () => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  const userData = mkdtempSync(join(tmpdir(), 'rs-poc-l09-exports-e2e-'));
  exports = join(userData, 'Exports');
  mkdirSync(exports, { recursive: true });

  // Exportation coupée pendant un remplacement : l'ancien fichier est de côté.
  interrupted = join(exports, 'Coupure fictive.docx');
  const journal = join(userData, 'exportation');
  mkdirSync(journal, { recursive: true });
  writeFileSync(`${interrupted}.0123abcd.previous`, OLD);
  writeFileSync(`${interrupted}.0123abcd.partial`, 'document à moitié écrit');
  writeFileSync(
    join(journal, `${EXPORT_ID}.json`),
    JSON.stringify({
      version: 1,
      id: EXPORT_ID,
      destination: interrupted,
      partial: `${interrupted}.0123abcd.partial`,
      previous: `${interrupted}.0123abcd.previous`,
      sha256: 'b'.repeat(64),
      step: 'replace',
    }),
  );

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
        { runs: [{ t: 'Le navire approche.' }] },
      ],
      images: [{ part: 'word/media/image1.png', bytes: png(3, 2, 5), alt: 'Un phare fictif' }],
    }),
  );

  // Fenêtres du système remplacées par des choix fictifs.
  await launched.app.evaluate(
    ({ dialog }, [document, folder]) => {
      dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [document] });
      dialog.showSaveDialog = () =>
        Promise.resolve({ canceled: false, filePath: `${folder}/Le Phare fictif.docx` });
    },
    [source, exports] as const,
  );
}, 120_000);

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
  ) as Promise<{ ok: boolean; data?: Record<string, unknown>; error?: { code: string } }>;

const data = async <T>(command: string, payload: unknown): Promise<T> => {
  const response = await invoke(command, payload);
  expect(response.ok, `${command} : ${JSON.stringify(response.error)}`).toBe(true);
  return response.data as T;
};

async function importedNovel(): Promise<string> {
  const { token } = await data<{ token: string }>('imports:choose', {});
  const { importId } = await data<{ importId: string }>('imports:prepare', { token });
  const { manuscriptId } = await data<{ manuscriptId: string }>('imports:confirm', { importId });
  return manuscriptId;
}

const exportEvents = () => launched.journal().filter((entry) => entry['type'] === 'export');

describe('Exportation Word dans l’application (L09.01)', () => {
  it('au démarrage : l’exportation coupée est défaite, l’ancien fichier remis', () => {
    expect(readFileSync(interrupted)).toEqual(OLD);
    expect(readdirSync(exports)).toEqual(['Coupure fictive.docx']);
    expect(readdirSync(join(launched.userData, 'exportation'))).toEqual([]);
    expect(exportEvents()).toEqual([
      expect.objectContaining({ outcome: 'recovered', restored: 1, cleaned: 1 }),
    ]);
  });

  it('préparer, choisir, exporter : document publié et relu à l’identique (CA-064.01)', async () => {
    const manuscriptId = await importedNovel();
    const prepared = await data<{ exportId: string; report: { exportable: boolean } }>(
      'exports:prepare',
      { manuscriptId },
    );
    expect(prepared.report.exportable).toBe(true);
    expect(await data('exports:chooseDestination', { exportId: prepared.exportId })).toEqual({
      name: 'Le Phare fictif.docx',
      exists: false,
    });

    const confirmed = await data<{ name: string; replaced: boolean }>('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(confirmed).toMatchObject({ name: 'Le Phare fictif.docx', replaced: false });

    const file = join(exports, 'Le Phare fictif.docx');
    const analysis = await analyzeDocument(readFileSync(file));
    expect(analysis.manuscripts.final.chapters.map((chapter) => chapter.title)).toEqual([
      'Chapitre premier',
      'Chapitre deux',
    ]);
    expect(analysis.report.inventory).toMatchObject({ images: 1 });
    expect(readdirSync(exports).sort()).toEqual(['Coupure fictive.docx', 'Le Phare fictif.docx']);
  });

  it('fichier existant : refus sans accord, remplacement avec accord (CA-064.04)', async () => {
    const file = join(exports, 'Le Phare fictif.docx');
    const before = sha256(readFileSync(file));
    const manuscriptId = await importedNovel();
    const prepared = await data<{ exportId: string }>('exports:prepare', { manuscriptId });

    expect(await data('exports:chooseDestination', { exportId: prepared.exportId })).toEqual({
      name: 'Le Phare fictif.docx',
      exists: true,
    });

    const refused = await invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(refused).toMatchObject({ ok: false, error: { code: 'CONFLICT' } });
    expect(sha256(readFileSync(file))).toBe(before);

    const replaced = await data<{ replaced: boolean }>('exports:confirm', {
      exportId: prepared.exportId,
      replace: true,
    });
    expect(replaced.replaced).toBe(true);
    expect(readdirSync(exports).sort()).toEqual(['Coupure fictive.docx', 'Le Phare fictif.docx']);
  });

  it('journal : nombres et codes seulement, aucun chemin ni texte', () => {
    const events = JSON.stringify(exportEvents());

    expect(exportEvents()).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ outcome: 'published', format: 'docx', replaced: false }),
        expect.objectContaining({ outcome: 'failed', code: 'DESTINATION_EXISTS' }),
        expect.objectContaining({ outcome: 'published', format: 'docx', replaced: true }),
      ]),
    );
    expect(events).not.toContain('Exports');
    expect(events).not.toContain('Phare');
    expect(existsSync(join(launched.userData, 'exportation'))).toBe(true);
  });
});
