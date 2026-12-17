import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  buildDocx,
  type DocSpec,
  type SPara,
} from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { png } from '../../../packages/import/tests/fixtures/media.ts';
import { analyzeRequest } from '../src/worker/docx.ts';
import { openImportsApp, type ImportsApp } from './fixtures/importsApp.ts';

/**
 * Importation Word, zone d'attente et confirmation (L07.02 ; CA-002.01,
 * CA-031.02). Documents fictifs ; base et dossiers réels, temporaires.
 */

const CHILD = fileURLToPath(new URL('./fixtures/importChild.ts', import.meta.url));
const STYLES = [
  { id: 'Heading1', name: 'heading 1', type: 'paragraph' as const, outline: 0 },
  { id: 'Heading2', name: 'heading 2', type: 'paragraph' as const, outline: 1 },
];
const p = (text: string, extra: Partial<SPara> = {}): SPara => ({ runs: [{ t: text }], ...extra });
const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

const DOCUMENT: DocSpec = {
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
};

let directory: string;
let app: ImportsApp;

beforeEach(() => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  directory = mkdtempSync(join(tmpdir(), 'rs-poc-l07-imports-'));
  app = openImportsApp(directory);
});

afterEach(() => {
  app.close();
  rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

/** Écrit un document fictif « sur le disque de l'auteur » et le choisit. */
function author(spec: DocSpec, name = 'phare-fictif.docx'): { path: string; bytes: Buffer } {
  const path = join(directory, name);
  const bytes = buildDocx(spec);
  writeFileSync(path, bytes);
  app.choose(path);
  return { path, bytes };
}

async function prepare() {
  const { token } = await app.data<{ token: string }>('imports:choose', {});
  return app.data<{
    importId: string;
    name: string;
    title: string;
    report: { inventory: Record<string, number>; trackedChanges: { insertions: number } };
  }>('imports:prepare', { token });
}

const novels = () => app.count('SELECT COUNT(*) FROM manuscripts');
const waiting = () => {
  const folder = join(directory, 'sources', '.attente');
  return existsSync(folder) ? readdirSync(folder).length : 0;
};

describe('Copie immuable de l’original (CA-002.01)', () => {
  it('importer puis écrire dans le roman : original et copie inchangés, copie en lecture seule', async () => {
    const { path, bytes } = author(DOCUMENT);
    const original = sha256(bytes);

    const prepared = await prepare();
    expect(prepared).toMatchObject({ name: 'phare-fictif.docx', title: 'Le Phare fictif' });
    expect(JSON.stringify(prepared)).not.toContain(directory);
    const { manuscriptId } = await app.data<{ manuscriptId: string }>('imports:confirm', {
      importId: prepared.importId,
    });

    // L'auteur écrit dans le roman importé.
    const head = await app.data<{
      revision: { sequence: number };
      state: { chapters: { scenes: { id: string }[] }[] };
    }>('manuscripts:read', { manuscriptId });
    const sceneId = head.state.chapters[0]?.scenes[0]?.id ?? '';
    const changed = await app.invoke(
      'manuscripts:change',
      {
        manuscriptId,
        changes: [
          {
            op: 'insertBlock',
            sceneId,
            node: { type: 'paragraph', content: [{ type: 'text', text: 'Ajout fictif.' }] },
          },
        ],
      },
      head.revision.sequence,
    );
    expect(changed['ok']).toBe(true);

    expect(sha256(readFileSync(path))).toBe(original);
    expect(app.sources.currentSha256(original)).toBe(original);
    const copy = app.sources.filePath(original);
    expect(statSync(copy).mode & 0o222).toBe(0);
    expect(app.imports.get(manuscriptId)).toMatchObject({
      sourceSha256: original,
      sourceName: 'phare-fictif.docx',
      sourceSize: bytes.length,
      trackedChanges: 'none',
    });
  });

  it('roman créé en une révision « import » : chapitres, scènes, image rattachée, annexe', async () => {
    author(DOCUMENT);
    const prepared = await prepare();
    const { manuscriptId, title } = await app.data<{ manuscriptId: string; title: string }>(
      'imports:confirm',
      { importId: prepared.importId },
    );
    expect(title).toBe('Le Phare fictif');

    const head = await app.data<{
      revision: { sequence: number; kind: string };
      state: {
        chapters: {
          title: string;
          scenes: { title: string; blocks: { node: { type: string } }[] }[];
        }[];
      };
    }>('manuscripts:read', { manuscriptId });
    expect(head.revision).toMatchObject({ sequence: 2, kind: 'import' });
    expect(
      head.state.chapters.map((chapter) => ({
        title: chapter.title,
        scenes: chapter.scenes.map((scene) => [
          scene.title,
          scene.blocks.map((block) => block.node.type),
        ]),
      })),
    ).toEqual([
      { title: 'Chapitre premier', scenes: [['Arrivée', ['paragraph', 'paragraph', 'image']]] },
      { title: 'Chapitre deux', scenes: [['', ['paragraph']]] },
    ]);

    const image = sha256(png(3, 2, 5));
    expect(await app.data('assets:list', { manuscriptId })).toEqual({
      assets: [{ sha256: image, size: png(3, 2, 5).length, mediaType: 'image/png' }],
    });
    expect(app.count('SELECT COUNT(*) FROM revision_annexes')).toBe(1);

    expect(await app.data('imports:list', {})).toEqual({ manuscriptIds: [manuscriptId] });

    // Instantané automatique de la version importée (L08.01).
    expect(
      (await app.data<{ snapshots: unknown[] }>('manuscripts:versions', { manuscriptId }))
        .snapshots,
    ).toMatchObject([
      { name: 'Importation de « phare-fictif.docx »', sequence: 2, origin: 'auto' },
    ]);

    const report = await app.data<{
      sourceName: string;
      report: { inventory: { images: number } };
    }>('imports:report', { manuscriptId });
    expect(report).toMatchObject({
      sourceName: 'phare-fictif.docx',
      report: { inventory: { images: 1 } },
    });
  });
});

describe('Zone d’attente (CA-031.02)', () => {
  it('annuler : aucun nouveau roman, aucune trace, confirmation ensuite refusée', async () => {
    author(DOCUMENT);
    const before = novels();
    const prepared = await prepare();
    expect(novels()).toBe(before);
    expect(waiting()).toBe(1);

    expect(await app.data('imports:cancel', { importId: prepared.importId })).toEqual({
      cancelled: true,
    });
    expect(novels()).toBe(before);
    expect(waiting()).toBe(0);
    expect(app.count('SELECT COUNT(*) FROM imports')).toBe(0);
    expect(await app.invoke('imports:confirm', { importId: prepared.importId })).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Importation expirée ou inconnue : relancez-la.' },
    });
  });

  it('attente oubliée : expirée au bout de 30 minutes, copie effacée', async () => {
    let clock = Date.parse('2026-12-17T10:00:00.000Z');
    app.close();
    app = openImportsApp(directory, { now: () => new Date(clock) });
    author(DOCUMENT);
    const prepared = await prepare();

    clock += 30 * 60 * 1000;
    expect(await app.invoke('imports:confirm', { importId: prepared.importId })).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Importation expirée ou inconnue : relancez-la.' },
    });
    expect(waiting()).toBe(0);
    expect(novels()).toBe(0);
  });

  it('jeton du document : à usage unique', async () => {
    author(DOCUMENT);
    const { token } = await app.data<{ token: string }>('imports:choose', {});
    await app.data('imports:prepare', { token });
    expect((await app.invoke('imports:prepare', { token }))['ok']).toBe(false);
  });

  it('document illisible : refus lisible, rien en attente', async () => {
    const path = join(directory, 'faux.docx');
    writeFileSync(path, 'texte fictif, pas un document Word');
    app.choose(path);
    const { token } = await app.data<{ token: string }>('imports:choose', {});
    expect(await app.invoke('imports:prepare', { token })).toMatchObject({
      ok: false,
      error: { code: 'INVALID' },
    });
    expect(waiting()).toBe(0);
  });
});

describe('Garde-fous de la confirmation', () => {
  it('confirmation rejouée avec le même identifiant : refusée, un seul roman', async () => {
    author(DOCUMENT);
    const prepared = await prepare();
    await app.data('imports:confirm', { importId: prepared.importId });

    expect(await app.invoke('imports:confirm', { importId: prepared.importId })).toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND', message: 'Importation expirée ou inconnue : relancez-la.' },
    });
    expect(novels()).toBe(1);
  });

  it('image altérée entre l’analyse et la confirmation : importation annulée, aucun roman', async () => {
    app.close();
    app = openImportsApp(directory, {
      analyze: async (document) => {
        const response = (await analyzeRequest({ document: document.toString('base64') })) as {
          analysis: { images: { data: string }[] };
        };
        for (const image of response.analysis.images) {
          image.data = png(9, 9, 9).toString('base64');
        }
        return response;
      },
    });
    author(DOCUMENT);
    const prepared = await prepare();

    expect(await app.invoke('imports:confirm', { importId: prepared.importId })).toMatchObject({
      ok: false,
      error: { code: 'CONFLICT', message: 'Image importée altérée : importation annulée.' },
    });
    expect(novels()).toBe(0);
  });

  it('image du paquet absente du texte : non gardée dans les ressources', async () => {
    app.close();
    const extra = png(7, 7, 1);
    app = openImportsApp(directory, {
      analyze: async (document) => {
        const response = (await analyzeRequest({ document: document.toString('base64') })) as {
          analysis: { images: { sha256: string; mediaType: string; data: string }[] };
        };
        response.analysis.images.push({
          sha256: sha256(extra),
          mediaType: 'image/png',
          data: extra.toString('base64'),
        });
        return response;
      },
    });
    author(DOCUMENT);
    const prepared = await prepare();
    await app.data('imports:confirm', { importId: prepared.importId });

    expect(app.count('SELECT COUNT(*) FROM assets')).toBe(1);
    expect(app.assets.get(sha256(extra))).toBeUndefined();
  });

  it('modifications suivies : choix exigé ; « refuser » garde le texte d’origine', async () => {
    author({
      styles: STYLES,
      blocks: [
        p('', {
          runs: [
            { t: 'Le phare ' },
            { ins: [{ t: 'neuf ' }], author: 'Auteur fictif' },
            { del: [{ t: 'ancien ' }], author: 'Auteur fictif' },
            { t: 'brille.' },
          ],
        }),
      ],
    });
    const prepared = await prepare();

    expect(await app.invoke('imports:confirm', { importId: prepared.importId })).toMatchObject({
      ok: false,
      error: { code: 'INVALID' },
    });
    expect(novels()).toBe(0);

    const { manuscriptId } = await app.data<{ manuscriptId: string }>('imports:confirm', {
      importId: prepared.importId,
      trackedChanges: 'reject',
    });
    const head = await app.data<{
      state: { chapters: { scenes: { blocks: { node: { content: { text: string }[] } }[] }[] }[] };
    }>('manuscripts:read', { manuscriptId });
    expect(
      head.state.chapters[0]?.scenes[0]?.blocks[0]?.node.content
        .map((inline) => inline.text)
        .join(''),
    ).toBe('Le phare ancien brille.');
    expect(app.imports.get(manuscriptId)?.trackedChanges).toBe('rejected');
  });

  it('anomalie bloquante au rapport : confirmation refusée, aucun roman', async () => {
    app.close();
    app = openImportsApp(directory, {
      analyze: async (document) => {
        const response = (await analyzeRequest({ document: document.toString('base64') })) as {
          analysis: { report: { activationAllowed: boolean } };
        };
        response.analysis.report.activationAllowed = false;
        return response;
      },
    });
    author(DOCUMENT);
    const prepared = await prepare();

    expect(await app.invoke('imports:confirm', { importId: prepared.importId })).toMatchObject({
      ok: false,
      error: {
        code: 'INVALID',
        message: 'Importation refusée : une anomalie bloquante a été trouvée (voir le rapport).',
      },
    });
    expect(novels()).toBe(0);
  });

  it('échec en pleine confirmation : rien dans la base ; la copie orpheline est retirée au démarrage', async () => {
    app.close();
    app = openImportsApp(directory, {
      checkpoint: (point) => {
        if (point === 'database') {
          throw new Error('coupure simulée');
        }
      },
    });
    const { bytes } = author(DOCUMENT);
    const prepared = await prepare();

    expect((await app.invoke('imports:confirm', { importId: prepared.importId }))['ok']).toBe(
      false,
    );
    expect(novels()).toBe(0);
    expect(app.count('SELECT COUNT(*) FROM imports')).toBe(0);
    expect(app.sources.currentSha256(sha256(bytes))).toBe(sha256(bytes));

    expect(app.sources.cleanup(app.imports.referencedSources())).toBe(1);
    expect(app.sources.currentSha256(sha256(bytes))).toBeUndefined();
  });
});

/** Lance l'enfant et attend sa mort brutale. */
function runChild(document: string, point: string) {
  return new Promise<{ code: number | null; signal: NodeJS.Signals | null; stderr: string }>(
    (resolve, reject) => {
      const child = spawn(
        process.execPath,
        ['--experimental-strip-types', '--no-warnings', CHILD, directory, document, point],
        { stdio: ['ignore', 'ignore', 'pipe'] },
      );
      let stderr = '';
      child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
      child.on('error', reject);
      child.on('exit', (code, signal) => resolve({ code, signal, stderr }));
    },
  );
}

describe('Coupure brutale pendant la confirmation (CA-031.02)', { timeout: 60_000 }, () => {
  for (const point of ['source', 'images', 'database']) {
    it(`processus tué après l’étape « ${point} » : aucun roman ; au démarrage, rien ne reste`, async () => {
      app.close();
      const { bytes } = author(DOCUMENT);
      const result = await runChild(join(directory, 'phare-fictif.docx'), point);
      expect(result.stderr).toBe('');
      expect(result.signal === 'SIGKILL' || result.code === 1).toBe(true);

      app = openImportsApp(directory);
      expect(novels()).toBe(0);
      expect(app.count('SELECT COUNT(*) FROM imports')).toBe(0);
      app.sources.cleanup(app.imports.referencedSources());
      expect(app.sources.currentSha256(sha256(bytes))).toBeUndefined();
      expect(waiting()).toBe(0);
    });
  }

  it('processus tué juste après la confirmation : roman complet, copie gardée', async () => {
    app.close();
    const { bytes } = author(DOCUMENT);
    const result = await runChild(join(directory, 'phare-fictif.docx'), 'aucun');
    expect(result.signal === 'SIGKILL' || result.code === 1).toBe(true);

    app = openImportsApp(directory);
    expect(novels()).toBe(1);
    expect(app.count('SELECT COUNT(*) FROM imports')).toBe(1);
    app.sources.cleanup(app.imports.referencedSources());
    expect(app.sources.currentSha256(sha256(bytes))).toBe(sha256(bytes));
  });
});
