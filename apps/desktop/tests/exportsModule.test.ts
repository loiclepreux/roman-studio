import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { analyzeDocument } from '@roman-studio/import';

import { buildDocx, type SPara } from '../../../packages/import/tests/fixtures/docxSpec.ts';
import { png } from '../../../packages/import/tests/fixtures/media.ts';
import { suggestedFileName } from '../src/main/exportsModule.ts';
import { openExportsApp, type ExportsApp } from './fixtures/exportsApp.ts';

/**
 * Exportation Word par les commandes (L09.01 ; CA-064.01, CA-064.03,
 * CA-064.04). Romans fictifs importés puis exportés ; base et dossiers
 * réels, temporaires. Le chemin choisi ne quitte jamais le processus
 * principal.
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
  directory = mkdtempSync(join(tmpdir(), 'rs-poc-l09-exports-'));
  documents = join(directory, 'Documents');
  mkdirSync(documents);
  app = openExportsApp(directory);
});

afterEach(() => {
  app.close();
  rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

/** Importe un roman fictif (image et commentaire compris) et rend son identifiant. */
async function importedNovel(comment = true): Promise<string> {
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
        comment
          ? p('', {
              runs: [
                { commentStart: 1 },
                { t: 'Le navire approche.' },
                { commentEnd: 1 },
                { commentRef: 1 },
              ],
            })
          : p('Le navire approche.'),
      ],
      images: [{ part: 'word/media/image1.png', bytes: png(3, 2, 5), alt: 'Un phare fictif' }],
      ...(comment
        ? { comments: [{ id: 1, author: 'Relectrice fictive', paras: [p('Remarque fictive')] }] }
        : {}),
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
  title: string;
  report: {
    exportable: boolean;
    counts: Record<string, number>;
    notExported: { code: string; count: number }[];
    blocking: { code: string; chapters: number[] }[];
  };
}

const prepare = (manuscriptId: string) => app.data<Prepared>('exports:prepare', { manuscriptId });

async function choose(exportId: string, name = 'Le Phare fictif.docx') {
  app.choose(join(documents, name));
  return app.data<{ name: string; exists: boolean }>('exports:chooseDestination', { exportId });
}

const listing = () => readdirSync(documents).sort();
const errorOf = (response: Record<string, unknown>) =>
  (response['error'] as { code: string; message: string } | undefined) ?? { code: '', message: '' };

describe('Export Word par les commandes (CA-064.01)', () => {
  it('prépare, choisit, exporte : le document relu rend le roman', async () => {
    const manuscriptId = await importedNovel();
    const prepared = await prepare(manuscriptId);

    expect(prepared.title).toBe('Le Phare fictif');
    expect(prepared.report).toMatchObject({ exportable: true });
    expect(prepared.report.counts).toMatchObject({ chapters: 2, images: 1 });
    expect(await choose(prepared.exportId)).toEqual({
      name: 'Le Phare fictif.docx',
      exists: false,
    });
    expect(app.suggested).toEqual(['Le Phare fictif.docx']);

    const result = await app.data<{ name: string; bytes: number; replaced: boolean }>(
      'exports:confirm',
      { exportId: prepared.exportId, replace: false },
    );

    expect(result).toMatchObject({ name: 'Le Phare fictif.docx', replaced: false });
    expect(listing()).toEqual(['Le Phare fictif.docx']);

    const analysis = await analyzeDocument(readFileSync(join(documents, 'Le Phare fictif.docx')));
    const chapters = analysis.manuscripts.final.chapters;
    expect(chapters.map((chapter) => chapter.title)).toEqual(['Chapitre premier', 'Chapitre deux']);
    expect(analysis.report.inventory).toMatchObject({ images: 1, comments: 0 });
    expect(app.events).toEqual([
      expect.objectContaining({ outcome: 'published', format: 'docx', chapters: 2, images: 1 }),
    ]);
  });

  it('aucun chemin ni texte dans les réponses ni dans le journal', async () => {
    const manuscriptId = await importedNovel();
    const prepared = await prepare(manuscriptId);
    await choose(prepared.exportId);
    const confirmed = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    const all = JSON.stringify([prepared, confirmed, app.events]);

    expect(all).not.toContain(directory);
    expect(all).not.toContain('gardienne');
    expect(all).not.toContain('Relectrice');
  });
});

describe('Rapport avant export (CA-064.03)', () => {
  it('les commentaires de l’importation Word sont nommés comme non exportés', async () => {
    const prepared = await prepare(await importedNovel(true));

    expect(prepared.report.notExported).toEqual([
      expect.objectContaining({ code: 'COMMENTS', count: 1 }),
    ]);
  });

  it('sans commentaire, rien n’est annoncé comme perdu', async () => {
    const prepared = await prepare(await importedNovel(false));
    expect(prepared.report.notExported).toEqual([]);
  });

  it('un caractère interdit bloque : rien n’est écrit', async () => {
    const manuscriptId = await importedNovel(false);
    const head = await app.data<{
      revision: { sequence: number };
      state: { chapters: { scenes: { id: string }[] }[] };
    }>('manuscripts:read', { manuscriptId });
    const sceneId = head.state.chapters[1]?.scenes[0]?.id ?? '';
    const changed = await app.invoke(
      'manuscripts:change',
      {
        manuscriptId,
        changes: [
          {
            op: 'insertBlock',
            sceneId,
            node: { type: 'paragraph', content: [{ type: 'text', text: 'Bip\u0007 fictif.' }] },
          },
        ],
      },
      head.revision.sequence,
    );
    expect(changed['ok']).toBe(true);

    const prepared = await prepare(manuscriptId);
    expect(prepared.report.exportable).toBe(false);
    expect(prepared.report.blocking).toEqual([
      expect.objectContaining({ code: 'FORBIDDEN_CHARACTER', chapters: [2] }),
    ]);

    await choose(prepared.exportId);
    const refused = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(errorOf(refused).code).toBe('FORBIDDEN');
    expect(listing()).toEqual([]);
  });
});

describe('Sûreté de la destination (CA-064.04)', () => {
  it('un fichier existant n’est remplacé qu’avec accord', async () => {
    const existing = join(documents, 'Le Phare fictif.docx');
    writeFileSync(existing, 'ancien fichier fictif');
    const prepared = await prepare(await importedNovel());

    expect(await choose(prepared.exportId)).toEqual({ name: 'Le Phare fictif.docx', exists: true });

    const refused = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(errorOf(refused).code).toBe('CONFLICT');
    expect(readFileSync(existing, 'utf8')).toBe('ancien fichier fictif');
    expect(listing()).toEqual(['Le Phare fictif.docx']);
    expect(app.events).toEqual([
      expect.objectContaining({ outcome: 'failed', code: 'DESTINATION_EXISTS' }),
    ]);

    // L'attente reste : l'auteur accepte le remplacement.
    const replaced = await app.data<{ replaced: boolean }>('exports:confirm', {
      exportId: prepared.exportId,
      replace: true,
    });
    expect(replaced.replaced).toBe(true);
    expect(readFileSync(existing).subarray(0, 2).toString()).toBe('PK');
    expect(listing()).toEqual(['Le Phare fictif.docx']);
  });

  it('validation refusée : rien n’est publié, l’ancien fichier reste', async () => {
    app.close();
    app = openExportsApp(directory, {
      // Relecture qui voit un autre texte : la validation doit échouer.
      analyze: async (document) => {
        const analysis = await analyzeDocument(document);
        const final = analysis.manuscripts.final;
        const [first, ...others] = final.chapters;
        const chapters = first === undefined ? [] : [{ ...first, title: 'Autre titre' }, ...others];
        return {
          ok: true,
          analysis: { ...analysis, manuscripts: { final: { ...final, chapters } } },
        };
      },
    });
    const existing = join(documents, 'Le Phare fictif.docx');
    writeFileSync(existing, 'ancien fichier fictif');
    const prepared = await prepare(await importedNovel());
    await choose(prepared.exportId);

    const refused = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: true,
    });
    expect(errorOf(refused)).toMatchObject({ code: 'IO_ERROR' });
    expect(errorOf(refused).message).toContain('vérification');
    expect(readFileSync(existing, 'utf8')).toBe('ancien fichier fictif');
    expect(listing()).toEqual(['Le Phare fictif.docx']);
    expect(readdirSync(app.journalDir)).toEqual([]);
  });

  it('relecture impossible : rien n’est publié', async () => {
    app.close();
    app = openExportsApp(directory, {
      analyze: () => Promise.resolve({ ok: false, code: 'INVALID_ARCHIVE' }),
    });
    const prepared = await prepare(await importedNovel(false));
    await choose(prepared.exportId);

    const refused = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(errorOf(refused).code).toBe('IO_ERROR');
    expect(listing()).toEqual([]);
  });

  it('roman modifié après le rapport : refus, rien n’est écrit', async () => {
    const manuscriptId = await importedNovel(false);
    const prepared = await prepare(manuscriptId);
    await choose(prepared.exportId);

    const head = await app.data<{
      revision: { sequence: number };
      state: { chapters: { scenes: { id: string }[] }[] };
    }>('manuscripts:read', { manuscriptId });
    await app.invoke(
      'manuscripts:change',
      {
        manuscriptId,
        changes: [
          {
            op: 'insertBlock',
            sceneId: head.state.chapters[0]?.scenes[0]?.id ?? '',
            node: { type: 'paragraph', content: [{ type: 'text', text: 'Ajout.' }] },
          },
        ],
      },
      head.revision.sequence,
    );

    const refused = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(errorOf(refused).code).toBe('CONFLICT');
    expect(listing()).toEqual([]);
  });

  it('image modifiée sur le disque : refus, rien n’est écrit', async () => {
    const manuscriptId = await importedNovel(false);
    const prepared = await prepare(manuscriptId);
    await choose(prepared.exportId);
    const folder = join(app.workspace, 'ressources');
    const files = readdirSync(folder, { recursive: true, withFileTypes: true }).filter((entry) =>
      entry.isFile(),
    );
    expect(files.length).toBeGreaterThan(0);

    for (const file of files) {
      writeFileSync(join(file.parentPath, file.name), png(5, 5, 1));
    }

    const refused = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(errorOf(refused).code).toBe('CONFLICT');
    expect(listing()).toEqual([]);
  });

  it('jamais dans l’espace de travail de Roman Studio', async () => {
    const prepared = await prepare(await importedNovel(false));
    app.choose(join(app.workspace, 'ressources', 'roman.docx'));

    const refused = await app.invoke('exports:chooseDestination', {
      exportId: prepared.exportId,
    });
    expect(errorOf(refused).code).toBe('INVALID');
  });

  it('extension ajoutée, choix annulé, confirmation sans destination', async () => {
    const prepared = await prepare(await importedNovel(false));

    const none = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(errorOf(none).code).toBe('INVALID');

    app.choose(undefined);
    expect(
      errorOf(await app.invoke('exports:chooseDestination', { exportId: prepared.exportId })).code,
    ).toBe('CANCELLED');

    expect(await choose(prepared.exportId, 'Manuscrit')).toEqual({
      name: 'Manuscrit.docx',
      exists: false,
    });
  });

  it('annulation : l’attente disparaît, rien n’est écrit', async () => {
    const prepared = await prepare(await importedNovel(false));
    await choose(prepared.exportId);

    expect(await app.data('exports:cancel', { exportId: prepared.exportId })).toEqual({
      cancelled: true,
    });
    const gone = await app.invoke('exports:confirm', {
      exportId: prepared.exportId,
      replace: false,
    });
    expect(errorOf(gone).code).toBe('NOT_FOUND');
    expect(listing()).toEqual([]);
    expect(existsSync(app.journalDir) ? readdirSync(app.journalDir) : []).toEqual([]);
  });

  it('une attente expire au bout de 30 minutes', async () => {
    let clock = Date.now();
    app.close();
    app = openExportsApp(directory, { now: () => new Date(clock) });
    const prepared = await prepare(await importedNovel(false));
    clock += 30 * 60 * 1000 + 1;

    const expired = await app.invoke('exports:chooseDestination', { exportId: prepared.exportId });
    expect(errorOf(expired).code).toBe('NOT_FOUND');
  });
});

describe('Nom de fichier proposé', () => {
  it('retire les caractères refusés par Windows', () => {
    expect(suggestedFileName('Le Phare : tome 1/2?')).toBe('Le Phare tome 1 2.docx');
    expect(suggestedFileName('   ')).toBe('Roman.docx');
    expect(suggestedFileName('Fin...')).toBe('Fin.docx');
  });
});
