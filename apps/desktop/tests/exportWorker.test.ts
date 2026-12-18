import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { compareExport, inspectPackage } from '@roman-studio/export';
import { analyzeDocument } from '@roman-studio/import';

import { richNovel } from '../../../packages/export/tests/fixtures/novel.ts';
import { runIsolated } from '../src/main/isolatedWorker.ts';
import { exportRequest } from '../src/worker/export.ts';
import { buildIsolatedWorker } from '../worker.build.ts';

/**
 * Worker isolé « export » (L09.01 ; REQ-FUN-007.04, 064.01) : construit
 * comme dans l'application, lancé sous le modèle de permissions de Node,
 * sur un roman fictif.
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

const novelRequest = () => {
  const { state, images } = richNovel();
  return {
    title: 'Roman fictif',
    state,
    images: [...images.values()].map((image) => ({
      sha256: image.sha256,
      mediaType: image.mediaType,
      data: image.bytes.toString('base64'),
    })),
  };
};

beforeAll(async () => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  directory = mkdtempSync(join(tmpdir(), 'rs-poc-l09-export-worker-'));
  await buildIsolatedWorker(join(APP_DIRECTORY, 'src/worker/export.ts'), directory, 'export');
  worker = join(directory, 'export.js');
}, 120_000);

afterAll(() => {
  rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

describe('Fichier construit du worker « export »', () => {
  it('d’un seul tenant, sans module réseau, de processus ni de thread', () => {
    const source = readFileSync(worker, 'utf8');
    const modules = [
      ...source.matchAll(/(?:from\s*|require\()\s*["']((?:node:)?[a-z_/0-9]+)["']/gu),
    ].map((match) => (match[1] ?? '').replace(/^node:/u, ''));

    expect(modules.filter((name) => FORBIDDEN.includes(name.split('/')[0] ?? ''))).toEqual([]);
    expect(modules.filter((name) => name.startsWith('.') || name.startsWith('/'))).toEqual([]);
  });
});

describe('Worker réel sous Electron en mode Node (L09.01)', { timeout: 90_000 }, () => {
  it('produit un document que le validateur indépendant accepte', async () => {
    const request = novelRequest();
    const response = (await runIsolated(worker, request, {
      executable: electron,
      timeoutMs: 60_000,
      maxOutputBytes: 64 * 1024 * 1024,
    })) as { ok: boolean; document: string };

    expect(response.ok).toBe(true);
    const document = Buffer.from(response.document, 'base64');
    const analysis = await analyzeDocument(document);

    expect(await inspectPackage(document)).toEqual([]);
    expect(
      compareExport(request.state, {
        report: analysis.report,
        manuscript: analysis.manuscripts.final,
      }),
    ).toEqual([]);
  });
});

describe('Requête du worker', () => {
  it('requête invalide : refusée', async () => {
    for (const request of [null, { title: 'x' }, { ...novelRequest(), state: { chapters: 1 } }]) {
      expect(await exportRequest(request)).toEqual({ ok: false, code: 'INVALID_REQUEST' });
    }
  });

  it('caractère interdit : blocage nommé, sans texte', async () => {
    const request = JSON.parse(
      JSON.stringify(novelRequest()).replace('"Arrivée"', '"Arri\\u0007vée"'),
    ) as unknown;
    expect(await exportRequest(request)).toEqual({ ok: false, code: 'BLOCKED' });
  });

  it('image absente : refus', async () => {
    expect(await exportRequest({ ...novelRequest(), images: [] })).toEqual({
      ok: false,
      code: 'EXPORT_FAILED',
    });
  });
});
