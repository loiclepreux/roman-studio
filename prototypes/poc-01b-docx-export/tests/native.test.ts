/**
 * NAT-001 à NAT-010 : documents natifs exportés puis relus par le
 * lecteur POC-01A ; comparaison avec l'oracle du générateur
 * (indépendant du moteur) et avec le validateur.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { analyzeDocx } from '../../poc-01a-docx-import/src/analyze.ts';
import { DEFAULT_LIMITS as IMPORT_LIMITS } from '../../poc-01a-docx-import/src/config.ts';
import { streamsOf } from '../../poc-01a-docx-import/src/streams.ts';
import { sniffFormat } from '../../poc-01a-docx-import/src/resources.ts';
import { NATIVE_DOCUMENTS } from '../fixtures/generators/native.ts';
import { stripImageMetadata } from '../src/analyze.ts';
import { installNative, produce, withBench } from './helpers.ts';

const sha = (data: Buffer): string => createHash('sha256').update(data).digest('hex');

describe('Documents natifs de référence', () => {
  for (const [name, make] of Object.entries(NATIVE_DOCUMENTS)) {
    it(`${name} : export fidèle à l'oracle`, async () => {
      await withBench(async (bench) => {
        const document = make();
        const source = installNative(bench, document);
        const produced = await produce(bench, source);
        expect(produced.analysis.report.blockingReasons).toEqual([]);
        expect(produced.validation.findings).toEqual([]);

        const reimport = (await analyzeDocx(produced.path, IMPORT_LIMITS)).variants.final;
        const streams = streamsOf(reimport);
        const oracle = document.oracle;
        expect(streams.main).toEqual(oracle.main);
        expect(streams.cells).toEqual(oracle.cells);
        expect(reimport.annex.notes.map((note) => `${note.kind}:${note.text}`)).toEqual(
          oracle.notes,
        );
        expect(
          reimport.annex.comments.map((comment) => `${comment.author}:${comment.text}`),
        ).toEqual(oracle.comments);
        // Oracle : octets d'origine, métadonnées privées retirées (CONF-011).
        const expectedImages = document.files.map((file) =>
          sha(stripImageMetadata(file.bytes, sniffFormat(file.bytes))),
        );
        expect(reimport.annex.images.map((image) => image.sha256)).toEqual(expectedImages);
        expect(
          (reimport.annex.links ?? []).map(
            (link) => `${link.anchor !== undefined ? `#${link.anchor}` : link.target}:${link.text}`,
          ),
        ).toEqual(oracle.links);
      });
    });
  }
});
