import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { buildDocx, type SPara } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { png } from '../../../packages/import/tests/fixtures/media.ts';
import { runIsolated } from '../src/main/isolatedWorker.ts';
import { analyzeRequest } from '../src/worker/docx.ts';
import { buildIsolatedWorker } from '../worker.build.ts';

/**
 * Worker isolé « docx » (L07.01 ; REQ-FUN-007.04, 031.01, 031.03) : construit
 * comme dans l'application, lancé sous le modèle de permissions de Node,
 * sur des documents Word fictifs.
 */

const APP_DIRECTORY = fileURLToPath(new URL('..', import.meta.url));
const electron = createRequire(join(APP_DIRECTORY, 'package.json'))('electron') as string;
const STYLES = [
  { id: 'Heading1', name: 'heading 1', type: 'paragraph' as const, outline: 0 },
  { id: 'Heading2', name: 'heading 2', type: 'paragraph' as const, outline: 1 },
];
const p = (text: string, extra: Partial<SPara> = {}): SPara => ({ runs: [{ t: text }], ...extra });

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

beforeAll(async () => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  directory = mkdtempSync(join(tmpdir(), 'rs-poc-l07-docx-'));
  await buildIsolatedWorker(join(APP_DIRECTORY, 'src/worker/docx.ts'), directory, 'docx');
  worker = join(directory, 'docx.js');
}, 120_000);

afterAll(() => {
  rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

const run = (document: Buffer) =>
  runIsolated(
    worker,
    { document: document.toString('base64') },
    { executable: electron, timeoutMs: 60_000, maxOutputBytes: 256 * 1024 * 1024 },
  ) as Promise<{ ok: boolean; code?: string; analysis?: Record<string, never> }>;

describe('Fichier construit du worker « docx »', () => {
  it('d’un seul tenant, sans module réseau, de processus ni de thread', () => {
    const source = readFileSync(worker, 'utf8');
    const modules = [
      ...source.matchAll(/(?:from\s*|require\()\s*["']((?:node:)?[a-z_/0-9]+)["']/gu),
    ].map((match) => (match[1] ?? '').replace(/^node:/u, ''));

    expect(modules.filter((name) => FORBIDDEN.includes(name.split('/')[0] ?? ''))).toEqual([]);
    // Aucun fichier voisin : tout le code est dans docx.js.
    expect(modules.filter((name) => name.startsWith('.') || name.startsWith('/'))).toEqual([]);
  });
});

describe('Worker réel sous Electron en mode Node (L07.01)', { timeout: 90_000 }, () => {
  it('analyse un document fictif : inventaire, image et macro exclue, sans rien exécuter', async () => {
    const image = png(4, 3, 9);
    const response = await run(
      buildDocx({
        styles: STYLES,
        blocks: [
          p('Chapitre fictif', { style: 'Heading1' }),
          p('La gardienne allume la lampe.'),
          p('', { runs: [{ image: 0 }] }),
        ],
        images: [{ part: 'word/media/image1.png', bytes: image, alt: 'Un phare fictif' }],
        macros: true,
      }),
    );

    expect(response.ok).toBe(true);
    const analysis = response.analysis as unknown as {
      report: { inventory: { chapters: number; images: number }; excluded: { kind: string }[] };
      images: { mediaType: string; data: string }[];
    };
    expect(analysis.report.inventory).toMatchObject({ chapters: 1, images: 1 });
    expect(analysis.report.excluded.map((entry) => entry.kind)).toContain('macros');
    expect(analysis.images).toEqual([
      expect.objectContaining({ mediaType: 'image/png', data: image.toString('base64') }),
    ]);
  });

  it('fichier qui n’est pas un document Word : refus lisible, pas de plantage', async () => {
    expect(await run(Buffer.from('texte fictif, pas un zip'))).toMatchObject({
      ok: false,
      code: 'INVALID_ARCHIVE',
    });
  });
});

describe('Requête du worker', () => {
  it('requête invalide : refusée', async () => {
    for (const request of [null, { texte: 'x' }, { document: 42 }]) {
      expect(await analyzeRequest(request)).toMatchObject({ ok: false, code: 'INVALID_REQUEST' });
    }
    expect(await analyzeRequest({ texte: 'x' })).toEqual({
      ok: false,
      code: 'INVALID_REQUEST',
      message: 'Requête invalide.',
    });
  });
});
