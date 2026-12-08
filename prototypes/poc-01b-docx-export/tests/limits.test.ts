/**
 * LIM-001 à LIM-030 : bornes inférieure, égale et supérieure.
 *
 * Les limites de comptage, de profondeur et de pixels sont essayées à
 * leur valeur réelle. Les limites de volume (128 MiB, 512 MiB, 64 MiB,
 * 256 MiB, 1 GiB) sont essayées avec le même code de comparaison sur une
 * limite fixée à la taille exacte de l'objet (égal : accepté ; un octet
 * de moins : refusé), et leurs valeurs de production sont vérifiées.
 */
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32 } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { createHash } from 'node:crypto';
import { NativeBuilder, nat007, type NativeDocument } from '../fixtures/generators/native.ts';
import { analyzeCompatibility } from '../src/analyze.ts';
import { DEFAULT_LIMITS, profileSchema, type ExportLimits } from '../src/config.ts';
import { validateSource } from '../src/source.ts';
import { validateDocx } from '../src/validate.ts';
import { installNative, produce, withBench, type Bench } from './helpers.ts';
import { explode } from './tamper.ts';

const MIB = 1024 * 1024;
const sha = (data: Buffer): string => createHash('sha256').update(data).digest('hex');

async function analyze(
  bench: Bench,
  document: NativeDocument,
  limits: ExportLimits,
): Promise<unknown> {
  const source = validateSource(JSON.parse(JSON.stringify(document.source)), limits);
  return analyzeCompatibility({
    exportId: crypto.randomUUID(),
    source,
    profile: profileSchema.parse({}),
    profileSha256: '0'.repeat(64),
    workspace: bench.workspace,
    limits,
    destination: { name: 'x.docx', exists: false, sha256: null },
  });
}

function limitError(details: string): unknown {
  return expect.objectContaining({ code: 'LIMIT_EXCEEDED', details: [details] });
}

describe('Limites', () => {
  it('valeurs de production conformes au protocole', () => {
    expect(DEFAULT_LIMITS).toMatchObject({
      maxSourceBytes: 128 * MIB,
      maxResourcesBytes: 512 * MIB,
      maxResourceBytes: 64 * MIB,
      maxResources: 1000,
      maxBlocks: 100_000,
      maxDepth: 128,
      maxImagePixels: 50_000_000,
      maxXmlBytes: 128 * MIB,
      maxDocxBytes: 256 * MIB,
      maxUncompressedBytes: 1024 * MIB,
    });
  });

  it('LIM-001 à LIM-003 : volume de la source RS-DOC', () => {
    const raw = nat007().source;
    const size = Buffer.byteLength(JSON.stringify(raw));
    expect(() =>
      validateSource(raw, { ...DEFAULT_LIMITS, maxSourceBytes: size + 1 }),
    ).not.toThrow();
    expect(() => validateSource(raw, { ...DEFAULT_LIMITS, maxSourceBytes: size })).not.toThrow();
    expect(() => validateSource(raw, { ...DEFAULT_LIMITS, maxSourceBytes: size - 1 })).toThrow(
      limitError('LIM-SOURCE') as Error,
    );
  });

  it('LIM-004 à LIM-009 : volume cumulé et individuel des ressources', async () => {
    await withBench(async (bench) => {
      const document = nat007();
      installNative(bench, document);
      const total = document.source.resources.reduce((sum, resource) => sum + resource.size, 0);
      const largest = Math.max(...document.source.resources.map((resource) => resource.size));
      await expect(
        analyze(bench, document, { ...DEFAULT_LIMITS, maxResourcesBytes: total + 1 }),
      ).resolves.toBeDefined();
      await expect(
        analyze(bench, document, { ...DEFAULT_LIMITS, maxResourcesBytes: total }),
      ).resolves.toBeDefined();
      await expect(
        analyze(bench, document, { ...DEFAULT_LIMITS, maxResourcesBytes: total - 1 }),
      ).rejects.toEqual(limitError('LIM-RESOURCES-BYTES'));
      await expect(
        analyze(bench, document, { ...DEFAULT_LIMITS, maxResourceBytes: largest + 1 }),
      ).resolves.toBeDefined();
      await expect(
        analyze(bench, document, { ...DEFAULT_LIMITS, maxResourceBytes: largest }),
      ).resolves.toBeDefined();
      await expect(
        analyze(bench, document, { ...DEFAULT_LIMITS, maxResourceBytes: largest - 1 }),
      ).rejects.toEqual(limitError('LIM-RESOURCE'));
    });
  });

  it('LIM-010 à LIM-012 : 999, 1000 et 1001 ressources', async () => {
    await withBench(async (bench) => {
      for (const [count, accepted] of [
        [999, true],
        [1000, true],
        [1001, false],
      ] as const) {
        const document = nat007();
        const template = document.source.resources[0];
        if (!template) throw new Error('ressource attendue');
        while (document.source.resources.length < count)
          document.source.resources.push({ ...template, id: crypto.randomUUID() });
        document.source.resources.length = count;
        installNative(bench, document);
        const attempt = analyze(bench, document, DEFAULT_LIMITS);
        if (accepted) await expect(attempt).resolves.toBeDefined();
        else await expect(attempt).rejects.toEqual(limitError('LIM-RESOURCES'));
      }
    });
  });

  it('LIM-013 à LIM-015 : 99999, 100000 et 100001 blocs', () => {
    const builder = new NativeBuilder(51, 'Blocs');
    builder.chapter('Blocs');
    for (let index = 1; index < 100_001; index += 1) builder.paragraph(`b${String(index)}`);
    const full = builder.build('LIM-BLOCKS').source;
    expect(full.blocks.length).toBe(100_001);
    const cut = (count: number): unknown => {
      const document = structuredClone(full);
      const kept = new Set(document.blocks.slice(0, count).map((block) => block.id));
      document.blocks = document.blocks.slice(0, count);
      for (const chapter of document.chapters)
        for (const scene of chapter.scenes)
          scene.blockIds = scene.blockIds.filter((id) => kept.has(id));
      document.manifest = {
        blockCount: count,
        sha256: createHash('sha256')
          .update(document.blocks.map((block) => `${block.id}:${block.hash}`).join('\n'))
          .digest('hex'),
      };
      return document;
    };
    expect(() => validateSource(cut(99_999), DEFAULT_LIMITS)).not.toThrow();
    expect(() => validateSource(cut(100_000), DEFAULT_LIMITS)).not.toThrow();
    expect(() => validateSource(full, DEFAULT_LIMITS)).toThrow(limitError('LIM-BLOCKS') as Error);
  }, 300_000);

  it('LIM-016 à LIM-018 : profondeur structurelle 127, 128 et 129', () => {
    const depthOf = (depth: number): unknown => {
      const document = nat007().source;
      const annex = document.annex as unknown as { tables: unknown[] };
      // Chaîne de tableaux imbriqués : profondeur = tableaux + 1.
      annex.tables = Array.from({ length: depth - 1 }, (_, index) => ({
        index,
        grid: 1,
        rows: [
          {
            cells: [
              { gridSpan: 1, blockIds: [], tables: index + 1 < depth - 1 ? [index + 1] : [] },
            ],
          },
        ],
        ...(index > 0 ? { parent: { table: index - 1, row: 0, cell: 0 } } : {}),
      }));
      return document;
    };
    expect(validateSource(depthOf(127), DEFAULT_LIMITS).depth).toBe(127);
    expect(validateSource(depthOf(128), DEFAULT_LIMITS).depth).toBe(128);
    expect(() => validateSource(depthOf(129), DEFAULT_LIMITS)).toThrow(
      limitError('LIM-DEPTH') as Error,
    );
  });

  it('LIM-019 à LIM-021 : images de 49999999, 50000000 et 50000001 pixels', async () => {
    /** PNG à en-tête déclaratif (blocs aux CRC valides), sans pixels décodés. */
    const header = (width: number, height: number): Buffer => {
      const chunk = (type: string, data: Buffer): Buffer => {
        const out = Buffer.alloc(12 + data.length);
        out.writeUInt32BE(data.length, 0);
        out.write(type, 4, 'latin1');
        data.copy(out, 8);
        out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)) >>> 0, 8 + data.length);
        return out;
      };
      const ihdr = Buffer.alloc(13);
      ihdr.writeUInt32BE(width, 0);
      ihdr.writeUInt32BE(height, 4);
      ihdr[8] = 8;
      ihdr[9] = 2;
      return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', ihdr),
        chunk('IDAT', Buffer.from([0x78, 0x9c, 0x03, 0x00, 0x00, 0x00, 0x00, 0x01])),
        chunk('IEND', Buffer.alloc(0)),
      ]);
    };
    await withBench(async (bench) => {
      for (const [width, height, accepted] of [
        [7, 7_142_857, true],
        [10_000, 5_000, true],
        [3, 16_666_667, false],
      ] as const) {
        const builder = new NativeBuilder(52, 'Pixels');
        builder.chapter('Pixels');
        const id = builder.paragraph('image');
        builder.image(id, 0, 'png', 10, 10, 'image');
        const document = builder.build('LIM-PIXELS');
        const bytes = header(width, height);
        const file = document.files[0];
        const resource = document.source.resources[0];
        if (!file || !resource) throw new Error('ressource attendue');
        file.bytes = bytes;
        resource.size = bytes.length;
        resource.sha256 = sha(bytes);
        mkdirSync(join(bench.workspace, 'assets', 'images'), { recursive: true });
        writeFileSync(join(bench.workspace, resource.path), bytes);
        const attempt = analyze(bench, document, DEFAULT_LIMITS);
        expect(width * height).toBe(
          accepted ? (width === 7 ? 49_999_999 : 50_000_000) : 50_000_001,
        );
        if (accepted) await expect(attempt).resolves.toBeDefined();
        else await expect(attempt).rejects.toEqual(limitError('LIM-PIXELS'));
      }
    });
  });

  it('LIM-022 à LIM-030 : partie XML, DOCX et volume décompressé', async () => {
    await withBench(async (bench) => {
      const source = installNative(bench, nat007());
      const produced = await produce(bench, source);
      const entries = await explode(produced.path);
      const xml = entries.find((entry) => entry.name === 'word/document.xml')?.data.length ?? 0;
      const largestXml = Math.max(
        ...entries
          .filter((entry) => /\.(xml|rels)$/u.test(entry.name))
          .map((entry) => entry.data.length),
      );
      expect(largestXml).toBe(xml);
      const docx = statSync(produced.path).size;
      const uncompressed = entries.reduce((sum, entry) => sum + entry.data.length, 0);
      const check = async (limits: Partial<ExportLimits>): Promise<string[]> => {
        const result = await validateDocx({
          path: produced.path,
          source,
          profile: produced.profile,
          report: produced.analysis.report,
          resources: produced.analysis.resources,
          limits: { ...DEFAULT_LIMITS, ...limits },
        });
        return result.findings.map((finding) => finding.code);
      };
      for (const [key, value] of [
        ['maxXmlBytes', xml],
        ['maxDocxBytes', docx],
        ['maxUncompressedBytes', uncompressed],
      ] as const) {
        expect(await check({ [key]: value + 1 })).toEqual([]);
        expect(await check({ [key]: value })).toEqual([]);
        expect(await check({ [key]: value - 1 })).toContain('ZIP-020');
      }
    });
  });
});
