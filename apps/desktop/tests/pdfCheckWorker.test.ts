import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { DEFAULT_STYLE } from '@roman-studio/export';
import { buildPdfHtml, loadPdfFonts } from '@roman-studio/export/pdf';

import { richNovel } from '../../../packages/export/tests/fixtures/novel.ts';
import { renderHtml } from '../../../packages/export/tests/fixtures/renderPdf.ts';
import { runIsolated } from '../src/main/isolatedWorker.ts';
import { checkRequest } from '../src/worker/pdfCheck.ts';
import { buildIsolatedWorker } from '../worker.build.ts';

/**
 * Worker isolé « pdfcheck » (L09.02 ; REQ-FUN-007.04, 064.04) : construit
 * comme dans l'application, lancé sous le modèle de permissions de Node,
 * sur le PDF du roman fictif.
 */

const APP_DIRECTORY = fileURLToPath(new URL('..', import.meta.url));
const electron = createRequire(join(APP_DIRECTORY, 'package.json'))('electron') as string;

/** Modules qu'un worker ne doit jamais utiliser (le réseau n'est pas bloqué par Node). */
const FORBIDDEN = [
  'net',
  'http',
  'https',
  'http2',
  'tls',
  'dns',
  'dgram',
  'child_process',
  'worker_threads',
  'cluster',
];

let directory: string;
let worker: string;
let pdf: Buffer;
const { state, images } = richNovel();

beforeAll(async () => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  directory = mkdtempSync(join(tmpdir(), 'rs-poc-l09-pdfcheck-'));
  await buildIsolatedWorker(join(APP_DIRECTORY, 'src/worker/pdfCheck.ts'), directory, 'pdfcheck');
  worker = join(directory, 'pdfcheck.js');
  pdf = await renderHtml(
    buildPdfHtml({ title: 'Roman fictif', state, images, fonts: loadPdfFonts() }),
  );
}, 180_000);

afterAll(() => {
  rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

const run = (request: unknown) =>
  runIsolated(worker, request, {
    executable: electron,
    timeoutMs: 60_000,
    maxOutputBytes: 1024 * 1024,
  });

describe('Fichier construit du worker « pdfcheck »', () => {
  it('d’un seul tenant, sans module réseau, de processus ni de thread', () => {
    const source = readFileSync(worker, 'utf8');
    const modules = [
      ...source.matchAll(/(?:from\s*|require\()\s*["']((?:node:)?[a-z_/0-9]+)["']/gu),
    ].map((match) => (match[1] ?? '').replace(/^node:/u, ''));

    expect(modules.filter((name) => FORBIDDEN.includes(name.split('/')[0] ?? ''))).toEqual([]);
    expect(modules.filter((name) => name.startsWith('.') || name.startsWith('/'))).toEqual([]);
  });
});

describe('Worker réel sous Electron en mode Node (L09.02)', { timeout: 90_000 }, () => {
  it('relit le PDF du roman fictif : aucun écart', async () => {
    expect(await run({ document: pdf.toString('base64'), title: 'Roman fictif', state })).toEqual({
      ok: true,
      problems: [],
      pages: 4,
    });
  });

  it('un autre roman que celui du PDF : écart signalé, sans texte', async () => {
    const other = JSON.parse(JSON.stringify(state).replace('lentement', 'vite')) as unknown;
    const response = (await run({
      document: pdf.toString('base64'),
      title: 'Roman fictif',
      state: other,
    })) as { ok: boolean; problems: string[] };

    expect(response.ok).toBe(true);
    expect(response.problems).toEqual([expect.stringMatching(/^TEXT_MISMATCH:\d+$/u)]);
  });
});

describe('Requête du worker', () => {
  it('requête invalide : refusée', async () => {
    for (const request of [null, { document: 1 }, { document: '', title: 'x', state: {} }]) {
      expect(await checkRequest(request)).toEqual({ ok: false, code: 'INVALID_REQUEST' });
    }
  });

  it('réglages d’export transmis : sans numéros de page ni « * * * »', async () => {
    const style = { ...DEFAULT_STYLE, pageNumbers: false, sceneSeparator: '• • •' } as const;
    const plain = await renderHtml(
      buildPdfHtml({ title: 'Roman fictif', state, images, fonts: loadPdfFonts(), style }),
    );
    const request = { document: plain.toString('base64'), title: 'Roman fictif', state };

    expect(await checkRequest({ ...request, style })).toEqual({ ok: true, problems: [], pages: 4 });
    expect(await checkRequest(request)).toMatchObject({
      ok: true,
      problems: expect.arrayContaining(['PAGE_NUMBERS']) as unknown,
    });
  }, 120_000);

  it('document illisible : écart, pas de plantage', async () => {
    expect(
      await checkRequest({ document: 'cGFzIHVuIHBkZg==', title: 'Roman fictif', state }),
    ).toEqual({ ok: true, problems: ['PDF_UNREADABLE'], pages: 0 });
  });
});
