/**
 * CORPUS-030 — confidentialité et confinement local (CRIT-203 à 212).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, test, vi } from 'vitest';

import { corpusNotes, corpusStructured } from '../fixtures/generators/corpus.ts';
import { buildParts, zipParts } from '../fixtures/generators/docxSpec.ts';
import { isImportError } from '../src/errors.ts';
import { cancelImport } from '../src/prepare.ts';
import { confirm, prepare, withSandbox, writeDocument } from './helpers.ts';

const MARKER = 'MARQUEUR-CONFIDENTIEL-7Q2';
const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

function captureOutput(): { text: () => string } {
  const chunks: string[] = [];
  for (const method of ['log', 'info', 'warn', 'error', 'debug'] as const) {
    vi.spyOn(console, method).mockImplementation((...args: unknown[]) => {
      chunks.push(args.map(String).join(' '));
    });
  }
  for (const stream of [process.stdout, process.stderr]) {
    const write = stream.write.bind(stream);
    vi.spyOn(stream, 'write').mockImplementation(((chunk: unknown, ...rest: unknown[]) => {
      chunks.push(String(chunk));
      return (write as (...args: unknown[]) => boolean)(chunk, ...rest);
    }) as typeof stream.write);
  }
  return { text: () => chunks.join('\n') };
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('CORPUS-030 — confidentialité (10 contrôles)', () => {
  test('CONF-001/002 documents exclusivement fictifs, aucune donnée personnelle réelle', () => {
    const spec = corpusNotes();
    const authors = new Set(spec.comments?.map((comment) => comment.author));
    expect(
      [...authors].every((name) => /^Auteur (Alpha|Bêta|Gamma|Delta|Epsilon)$/u.test(name)),
    ).toBe(true);
    expect(JSON.stringify(spec)).not.toMatch(/@[a-z0-9-]+\.[a-z]{2,}/iu); // aucune adresse électronique
  });

  test('CONF-003/004/010 aucune transmission, aucun téléchargement, aucun diagnostic transmis', async () => {
    await withSandbox(async (sandbox) => {
      const fetchSpy = vi.spyOn(globalThis, 'fetch');
      const prepared = await prepare(
        sandbox,
        writeDocument(sandbox, 'doc.docx', {
          blocks: [
            {
              runs: [
                { link: 'https://exemple.invalid', external: true, runs: [{ t: 'lien' }] },
                { image: 0 },
              ],
            },
          ],
          images: [
            { part: 'x', bytes: Buffer.alloc(0), external: 'https://exemple.invalid/a.png' },
          ],
        }),
        { compareMammoth: true },
      );
      expect(prepared.networkAttempts).toBe(0); // dans le worker d'analyse
      expect(fetchSpy).not.toHaveBeenCalled(); // dans le fil principal
    });
  });

  test('CONF-005/006 aucun texte narratif ni commentaire dans les journaux', async () => {
    const output = captureOutput();
    await withSandbox(async (sandbox) => {
      const spec = {
        blocks: [
          {
            runs: [
              { t: `Texte ${MARKER}` },
              { commentStart: 1 },
              { t: 'x' },
              { commentEnd: 1 },
              { commentRef: 1 },
            ],
          },
        ],
        comments: [
          { id: 1, author: 'Auteur fictif', paras: [{ runs: [{ t: `Commentaire ${MARKER}` }] }] },
        ],
      };
      const prepared = await prepare(sandbox, writeDocument(sandbox, 'doc.docx', spec), {
        compareMammoth: true,
      });
      await confirm(sandbox, prepared.importId);
      // Erreur volontaire sur un document contenant le marqueur : message expurgé.
      const parts = buildParts(spec);
      parts.set(
        'word/document.xml',
        Buffer.from(
          `${parts.get('word/document.xml')?.toString('utf8').replace('</w:body>', '') ?? ''}`,
          'utf8',
        ),
      );
      const error = await prepare(
        sandbox,
        writeDocument(sandbox, 'casse.docx', zipParts(parts)),
      ).catch((failure: unknown) => failure);
      expect(isImportError(error)).toBe(true);
      expect(String((error as Error).message)).not.toContain(MARKER);
    });
    expect(output.text()).not.toContain(MARKER);
  });

  test('CONF-007 corpus exclus de Git', () => {
    const ignore = readFileSync(join(ROOT, '.gitignore'), 'utf8');
    for (const pattern of [
      '*.docx',
      'prototypes/*/fixtures/generated/',
      'prototypes/*/fixtures/expected/',
      'prototypes/*/fixtures/evidence/',
    ]) {
      expect(ignore).toContain(pattern);
    }
  });

  test('CONF-008/009 aucun fichier temporaire hors espace autorisé, nettoyage effectif', async () => {
    // Les autres campagnes s'exécutent en parallèle avec leurs propres bacs à
    // sable (rs-poc…) : seuls les autres fichiers temporaires sont suspects.
    const foreign = (): string[] => readdirSync(tmpdir()).filter((name) => !/^rs-poc/u.test(name));
    const before = new Set(foreign());
    let root = '';
    await withSandbox(async (sandbox) => {
      root = sandbox.root;
      const source = writeDocument(sandbox, 'doc.docx', corpusStructured(30, 2, 2, 3, 10));
      const prepared = await prepare(sandbox, source, { compareMammoth: true });
      await confirm(sandbox, prepared.importId);
      const cancelled = await prepare(sandbox, source);
      await cancelImport(sandbox.fs, sandbox.runtime, cancelled.importId);
      expect(readdirSync(join(sandbox.runtime, 'imports'))).toEqual([]);
    });
    expect(foreign().filter((name) => !before.has(name))).toEqual([]);
    expect(existsSync(root)).toBe(false);
  });
});
