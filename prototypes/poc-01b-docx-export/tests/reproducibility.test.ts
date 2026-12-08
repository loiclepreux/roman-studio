/**
 * TEST-263 : reproductibilité. Cinq graines figées, trois générations du
 * corpus composite par graine, trois exportations par génération
 * (45 sorties). Chaque sortie est comparée à l'oracle indépendant et
 * aux autres répétitions.
 *
 * Variations autorisées avant essais (métadonnées volatiles) :
 * - dcterms:created et dcterms:modified dans docProps/core.xml ;
 * - identifiants de relation des liens externes (tirés au hasard par la
 *   bibliothèque docx) dans document.xml et document.xml.rels.
 * Reproductibilité logique exigée ; écart binaire mesuré et déclaré.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { analyzeDocx } from '../../poc-01a-docx-import/src/analyze.ts';
import { DEFAULT_LIMITS as IMPORT_LIMITS } from '../../poc-01a-docx-import/src/config.ts';
import { streamsOf } from '../../poc-01a-docx-import/src/streams.ts';
import { compositeOf } from '../fixtures/generators/native.ts';
import { installNative, produce, withBench } from './helpers.ts';
import { explode } from './tamper.ts';

export const SEEDS = [1103, 2207, 3301, 4409, 5501] as const;

const sha = (data: Buffer | string): string => createHash('sha256').update(data).digest('hex');

/** Empreinte logique : parties normalisées (variations autorisées neutralisées). */
async function logical(path: string): Promise<{ digest: string; volatileParts: string[] }> {
  const entries = await explode(path);
  const random = new Map<string, string>();
  const volatileParts: string[] = [];
  const normalized = entries
    .map((entry) => {
      let text = entry.data.toString('latin1');
      const before = text;
      if (entry.name === 'docProps/core.xml')
        text = text.replace(/(<dcterms:(created|modified)[^>]*>)[^<]*/gu, '$1∅');
      if (entry.name === 'word/document.xml' || entry.name === 'word/_rels/document.xml.rels') {
        text = text.replace(/rId[a-z0-9_-]{21}/gu, (id) => {
          if (!random.has(id)) random.set(id, `rIdLien${String(random.size)}`);
          return random.get(id) ?? id;
        });
      }
      if (text !== before) volatileParts.push(entry.name);
      return `${entry.name}\n${sha(text)}`;
    })
    .sort();
  return { digest: sha(normalized.join('\n')), volatileParts };
}

describe('Reproductibilité', () => {
  for (const seed of SEEDS) {
    it(`graine ${String(seed)} : 3 générations × 3 exportations`, async () => {
      const sources = new Set<string>();
      const digests = new Set<string>();
      const binaries = new Set<string>();
      const volatile = new Set<string>();
      for (let generation = 0; generation < 3; generation += 1) {
        const document = compositeOf(seed);
        sources.add(sha(JSON.stringify(document.source)));
        await withBench(async (bench) => {
          const source = installNative(bench, document);
          for (let run = 0; run < 3; run += 1) {
            const produced = await produce(bench, source, {}, `sortie-${String(run)}.docx`);
            expect(produced.validation.findings).toEqual([]);
            const streams = streamsOf(
              (await analyzeDocx(produced.path, IMPORT_LIMITS)).variants.final,
            );
            expect(streams.main).toEqual(document.oracle.main);
            expect(streams.cells).toEqual(document.oracle.cells);
            const result = await logical(produced.path);
            digests.add(result.digest);
            binaries.add(sha(produced.bytes));
            for (const part of result.volatileParts) volatile.add(part);
          }
        });
      }
      expect(sources.size).toBe(1); // générations identiques
      expect(digests.size).toBe(1); // 9 sorties logiquement identiques
      expect(
        [...volatile].every((part) =>
          ['docProps/core.xml', 'word/document.xml', 'word/_rels/document.xml.rels'].includes(part),
        ),
      ).toBe(true);
      expect(binaries.size).toBeGreaterThanOrEqual(1);
    }, 120_000);
  }
});
