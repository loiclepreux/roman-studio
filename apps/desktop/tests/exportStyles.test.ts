import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { DEFAULT_STYLE, type ExportStyle } from '@roman-studio/export';

import { unzip } from '../../../packages/export/tests/fixtures/zip.ts';
import { FileExportStyleStore } from '../src/main/exportStyles.ts';
import { openExportsApp, type ExportsApp } from './fixtures/exportsApp.ts';

/**
 * Fichier des styles d'exportation (L09.03) : valeurs par défaut si le
 * fichier manque ou est abîmé ; écriture en deux temps.
 */

let directory: string;
let path: string;

beforeEach(() => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  directory = mkdtempSync(join(tmpdir(), 'rs-poc-l09-styles-'));
  path = join(directory, 'reglages-export.json');
});

afterEach(() => {
  rmSync(directory, { recursive: true, force: true });
});

const custom: ExportStyle = { ...DEFAULT_STYLE, chapterTitleSize: 24, sceneSeparator: '• • •' };

describe('Fichier des styles d’exportation', () => {
  it('absent : valeurs par défaut', async () => {
    expect(await new FileExportStyleStore(path).read()).toEqual(DEFAULT_STYLE);
  });

  it('écrit puis relu, sans fichier provisoire restant', async () => {
    const store = new FileExportStyleStore(path);
    await store.write(custom);

    expect(await store.read()).toEqual(custom);
    expect(readdirSync(directory)).toEqual(['reglages-export.json']);
    expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual(custom);
  });

  it('abîmé ou hors limites : valeurs par défaut, sans plantage', async () => {
    for (const content of ['{', '"texte"', JSON.stringify({ ...DEFAULT_STYLE, size: 40 })]) {
      writeFileSync(path, content);
      expect(await new FileExportStyleStore(path).read()).toEqual(DEFAULT_STYLE);
    }
  });

  it('réglage refusé : le fichier n’est pas touché', async () => {
    const store = new FileExportStyleStore(path);
    await store.write(custom);

    await expect(store.write({ ...custom, size: 30 } as unknown as ExportStyle)).rejects.toThrow();
    expect(await store.read()).toEqual(custom);
    expect(readdirSync(directory)).toEqual(['reglages-export.json']);
  });
});

describe('Commandes des styles et exportation (L09.03 ; CA-056.01)', () => {
  let app: ExportsApp;

  beforeEach(() => {
    mkdirSync(join(directory, 'Documents'));
    app = openExportsApp(directory);
  });

  afterEach(() => {
    app.close();
  });

  const errorOf = (response: Record<string, unknown>) =>
    (response['error'] as { code: string } | undefined)?.code;

  it('lecture, enregistrement, refus d’un réglage hors limites', async () => {
    expect(await app.data('exports:style', {})).toEqual({
      style: DEFAULT_STYLE,
      defaults: DEFAULT_STYLE,
    });
    expect(await app.data('exports:setStyle', { style: custom })).toEqual({ style: custom });
    expect(await app.data('exports:style', {})).toMatchObject({ style: custom });
    expect(JSON.parse(readFileSync(app.styleFile, 'utf8'))).toEqual(custom);

    const refused = await app.invoke('exports:setStyle', {
      style: { ...custom, chapterTitleSize: 40 },
    });
    expect(errorOf(refused)).toBe('INVALID');
    expect(await app.data('exports:style', {})).toMatchObject({ style: custom });
  });

  it('les réglages retenus sont ceux du moment de « Préparer »', async () => {
    const { manuscriptId } = await app.data<{ manuscriptId: string }>('manuscripts:createNovel', {
      title: 'Roman fictif',
    });
    await app.data('exports:setStyle', { style: { ...DEFAULT_STYLE, chapterTitleSize: 24 } });
    const { exportId } = await app.data<{ exportId: string }>('exports:prepare', {
      manuscriptId,
    });

    // Changés après la préparation : sans effet sur cette exportation.
    await app.data('exports:setStyle', { style: { ...DEFAULT_STYLE, chapterTitleSize: 16 } });
    app.choose(join(directory, 'Documents', 'Roman.docx'));
    await app.data('exports:chooseDestination', { exportId });
    await app.data('exports:confirm', { exportId, replace: false });

    const word = await unzip(readFileSync(join(directory, 'Documents', 'Roman.docx')));
    expect(word.get('word/styles.xml')?.toString('utf8')).toMatch(
      /w:styleId="Heading1"[\s\S]*?<w:sz w:val="48"\/>/u,
    );
  });
});
