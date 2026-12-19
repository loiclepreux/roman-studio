import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { buildDocx, type SPara } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { png } from '../../../packages/import/tests/fixtures/media.ts';
import { suggestedFileName } from '../src/main/exportsModule.ts';
import { openExportsApp, type ExportsApp } from './fixtures/exportsApp.ts';

/**
 * Export PDF par les commandes (L09.02 ; CA-064.01, CA-064.03, CA-064.04).
 * Romans fictifs importés puis exportés en PDF ; base et dossiers réels,
 * temporaires ; rendu par Electron lancé à part.
 */

const STYLES = [
  { id: 'Heading1', name: 'heading 1', type: 'paragraph' as const, outline: 0 },
  { id: 'Heading2', name: 'heading 2', type: 'paragraph' as const, outline: 1 },
];
const p = (text: string, extra: Partial<SPara> = {}): SPara => ({ runs: [{ t: text }], ...extra });

let directory: string;
let documents: string;
let app: ExportsApp;

beforeEach(() => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  directory = mkdtempSync(join(tmpdir(), 'rs-poc-l09-pdf-'));
  documents = join(directory, 'Documents');
  mkdirSync(documents);
  app = openExportsApp(directory);
});

afterEach(() => {
  app.close();
  rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

async function importedNovel(): Promise<string> {
  const path = join(directory, 'phare.docx');
  writeFileSync(
    path,
    buildDocx({
      styles: STYLES,
      core: { title: 'Le Phare fictif' },
      blocks: [
        p('Chapitre premier', { style: 'Heading1' }),
        p('Arrivée', { style: 'Heading2' }),
        p('La gardienne fictive allume la lampe.'),
        p('', { runs: [{ image: 0 }] }),
        p('Chapitre deux', { style: 'Heading1' }),
        p('Le navire approche.'),
      ],
      images: [{ part: 'word/media/image1.png', bytes: png(3, 2, 5), alt: 'Un phare fictif' }],
    }),
  );
  app.chooseImport(path);
  const { token } = await app.data<{ token: string }>('imports:choose', {});
  const { importId } = await app.data<{ importId: string }>('imports:prepare', { token });
  const { manuscriptId } = await app.data<{ manuscriptId: string }>('imports:confirm', {
    importId,
  });
  return manuscriptId;
}

interface Prepared {
  exportId: string;
  report: { format: string; exportable: boolean; blocking: { code: string; chapters: number[] }[] };
}

const preparePdf = (manuscriptId: string) =>
  app.data<Prepared>('exports:prepare', { manuscriptId, format: 'pdf' });

async function choose(exportId: string, name = 'Le Phare fictif.pdf') {
  app.choose(join(documents, name));
  return app.data<{ name: string; exists: boolean }>('exports:chooseDestination', { exportId });
}

const listing = () => readdirSync(documents).sort();
const errorOf = (response: Record<string, unknown>) =>
  (response['error'] as { code: string; message: string } | undefined) ?? { code: '', message: '' };

describe('Export PDF par les commandes (CA-064.01)', { timeout: 120_000 }, () => {
  it('prépare, choisit, exporte : PDF validé et publié', async () => {
    const prepared = await preparePdf(await importedNovel());

    expect(prepared.report).toMatchObject({ format: 'pdf', exportable: true });
    expect(await choose(prepared.exportId)).toEqual({ name: 'Le Phare fictif.pdf', exists: false });
    expect(app.suggested).toEqual(['Le Phare fictif.pdf']);

    const result = await app.data<{ name: string; bytes: number; replaced: boolean }>(
      'exports:confirm',
      { exportId: prepared.exportId, replace: false },
    );

    expect(result).toMatchObject({ name: 'Le Phare fictif.pdf', replaced: false });
    expect(listing()).toEqual(['Le Phare fictif.pdf']);
    expect(readFileSync(join(documents, 'Le Phare fictif.pdf')).subarray(0, 5).toString()).toBe(
      '%PDF-',
    );
    expect(app.events).toEqual([
      expect.objectContaining({ outcome: 'published', format: 'pdf', chapters: 2, images: 1 }),
    ]);
  });

  it('extension .pdf ajoutée ; le Word reste le format par défaut', async () => {
    const manuscriptId = await importedNovel();
    const prepared = await preparePdf(manuscriptId);

    expect(await choose(prepared.exportId, 'Manuscrit')).toEqual({
      name: 'Manuscrit.pdf',
      exists: false,
    });

    const word = await app.data<Prepared>('exports:prepare', { manuscriptId });
    expect(word.report.format).toBe('docx');
    expect(suggestedFileName('Le Phare', 'pdf')).toBe('Le Phare.pdf');
  });
});

describe('Blocage et sûreté (CA-064.03, CA-064.04)', { timeout: 120_000 }, () => {
  it('caractère sans dessin dans la police : bloqué, rien n’est écrit', async () => {
    const manuscriptId = await importedNovel();
    const head = await app.data<{
      revision: { sequence: number };
      state: { chapters: { scenes: { id: string }[] }[] };
    }>('manuscripts:read', { manuscriptId });
    const changed = await app.invoke(
      'manuscripts:change',
      {
        manuscriptId,
        changes: [
          {
            op: 'insertBlock',
            sceneId: head.state.chapters[1]?.scenes[0]?.id ?? '',
            node: { type: 'paragraph', content: [{ type: 'text', text: 'Phare 🗼 fictif.' }] },
          },
        ],
      },
      head.revision.sequence,
    );
    expect(changed['ok']).toBe(true);

    const prepared = await preparePdf(manuscriptId);
    expect(prepared.report.blocking).toEqual([
      expect.objectContaining({ code: 'GLYPH_MISSING', chapters: [2] }),
    ]);

    await choose(prepared.exportId);
    const refused = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(errorOf(refused).code).toBe('FORBIDDEN');
    expect(listing()).toEqual([]);
  });

  it('relecture qui trouve un écart : rien n’est publié, l’ancien fichier reste', async () => {
    app.close();
    app = openExportsApp(directory, {
      pdf: {
        covers: () => true,
        render: () => Promise.resolve(Buffer.from('%PDF-1.7 fictif')),
        check: () => Promise.resolve({ ok: true, problems: ['TEXT_MISMATCH:4'], pages: 1 }),
      },
    });
    const existing = join(documents, 'Le Phare fictif.pdf');
    writeFileSync(existing, 'ancien PDF fictif');
    const prepared = await preparePdf(await importedNovel());
    await choose(prepared.exportId);

    const refused = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: true,
    });
    expect(errorOf(refused)).toMatchObject({ code: 'IO_ERROR' });
    expect(readFileSync(existing, 'utf8')).toBe('ancien PDF fictif');
    expect(listing()).toEqual(['Le Phare fictif.pdf']);
    expect(app.events).toEqual([
      expect.objectContaining({ outcome: 'failed', format: 'pdf', code: 'VALIDATION_FAILED' }),
    ]);
  });

  it('relecture impossible ou rendu en échec : rien n’est publié', async () => {
    app.close();
    let renderFails = false;
    app = openExportsApp(directory, {
      pdf: {
        covers: () => true,
        render: () =>
          renderFails
            ? Promise.reject(new Error('rendu fictif en échec'))
            : Promise.resolve(Buffer.from('%PDF-1.7 fictif')),
        check: () => Promise.resolve({ ok: false, code: 'CHECK_FAILED' }),
      },
    });
    const manuscriptId = await importedNovel();
    const prepared = await preparePdf(manuscriptId);
    await choose(prepared.exportId);

    const unread = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(errorOf(unread).code).toBe('IO_ERROR');

    renderFails = true;
    const failed = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(errorOf(failed).code).toBe('IO_ERROR');
    expect(listing()).toEqual([]);
    expect(app.events.map((event) => ('code' in event ? event.code : ''))).toEqual([
      'VALIDATION_FAILED',
      'IO_ERROR',
    ]);
  });

  it('annulation pendant le rendu : rien n’est publié', async () => {
    app.close();
    let started: () => void = () => undefined;
    const rendering = new Promise<void>((resolve) => {
      started = resolve;
    });
    app = openExportsApp(directory, {
      pdf: {
        covers: () => true,
        render: (_input, signal) =>
          new Promise((_resolve, reject) => {
            started();
            signal.addEventListener('abort', () => {
              reject(new Error('annulé'));
            });
          }),
        check: () => Promise.resolve({ ok: true, problems: [], pages: 1 }),
      },
    });
    const prepared = await preparePdf(await importedNovel());
    await choose(prepared.exportId);

    const confirming = app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    await rendering;
    // Pendant le rendu, le texte s'enregistre encore ; puis « Annuler ».
    expect((await app.invoke('manuscripts:library', {}))['ok']).toBe(true);
    expect(await app.data('exports:cancel', { exportId: prepared.exportId })).toEqual({
      cancelled: true,
    });

    expect(errorOf(await confirming).code).toBe('CANCELLED');
    expect(listing()).toEqual([]);
  });

  it('sans moteur PDF, ou format inconnu : refus clair', async () => {
    const manuscriptId = await importedNovel();
    const unknown = await app.invoke('exports:prepare', { manuscriptId, format: 'odt' });
    expect(errorOf(unknown).code).toBe('INVALID');

    app.close();
    app = openExportsApp(directory, { pdf: undefined });
    const missing = await app.invoke('exports:prepare', { manuscriptId, format: 'pdf' });
    expect(errorOf(missing)).toMatchObject({ code: 'INVALID' });
    expect(errorOf(missing).message).toContain('PDF');
  });
});
