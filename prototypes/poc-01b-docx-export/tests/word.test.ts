/**
 * Contrôle Word (REC, § 14.17) : exploite les résultats de
 * scripts/word-check.ps1 lorsqu'ils existent (poste Windows avec Word).
 * - 20 documents ouverts sans réparation ;
 * - texte attendu retrouvé, dans l'ordre, dans la copie réenregistrée
 *   par Word (relue par le lecteur POC-01A).
 * Sans Word (Linux, CI), l'essai est ignoré.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { analyzeDocx } from '../../poc-01a-docx-import/src/analyze.ts';
import { DEFAULT_LIMITS as IMPORT_LIMITS } from '../../poc-01a-docx-import/src/config.ts';
import { streamsOf } from '../../poc-01a-docx-import/src/streams.ts';

const root = fileURLToPath(new URL('..', import.meta.url));
const resaved = join(root, 'fixtures', 'generated', 'word-resaved');
const evidence = join(root, 'fixtures', 'evidence', 'word-check.json');
const manifestFile = join(root, 'fixtures', 'generated', 'word-output', 'manifest.json');

function files(): string[] {
  return existsSync(resaved)
    ? readdirSync(resaved)
        .filter((name) => name.endsWith('.docx'))
        .sort()
    : [];
}

/** PowerShell peut écrire une marque d'ordre des octets UTF-8. */
function withoutBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/** Les jetons attendus apparaissent dans l'ordre (ajouts déclarés tolérés). */
function subsequence(expected: readonly string[], actual: readonly string[]): number {
  let cursor = 0;
  for (const token of actual)
    if (cursor < expected.length && token === expected[cursor]) cursor += 1;
  return cursor;
}

describe.skipIf(files().length === 0)('Microsoft Word', () => {
  it('20 documents ouverts sans réparation', () => {
    const report = JSON.parse(withoutBom(readFileSync(evidence, 'utf8'))) as {
      total: number;
      opened: number;
      word: { version: string };
    };
    expect(report.total).toBe(20);
    expect(report.opened).toBe(20);
    expect(report.word.version).not.toBe('');
  });

  it('texte attendu intact après réenregistrement par Word', async () => {
    const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as Record<
      string,
      { text: string[] }
    >;
    for (const name of files()) {
      const expected = manifest[name]?.text ?? [];
      const main = streamsOf(
        (await analyzeDocx(join(resaved, name), IMPORT_LIMITS)).variants.final,
      ).main;
      expect(subsequence(expected, main), name).toBe(expected.length);
    }
  });
});
