/**
 * LIM-001 à LIM-030 : bornes MAX-001 à MAX-010 (juste sous, égale,
 * au-dessus). Comptes (blocs, ressources), profondeur et pixels sont
 * essayés à leur valeur réelle. Volumes (128, 64, 512, 256, 512 Mio)
 * et nombre de pages (10 000) : le même code de comparaison est essayé
 * avec une limite fixée à la taille exacte de l'objet produit (égale :
 * accepté ; un de moins : refusé), et les valeurs de production sont
 * vérifiées. Le validateur applique aussi les bornes PDF et pages.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { crc32 } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { validateSource } from '../../poc-01b-docx-export/src/source.ts';
import {
  NativeBuilder,
  nat005,
  prose,
  single,
  type NativeDocument,
} from '../fixtures/generators/pdf.ts';
import { analyzeCompatibility } from '../src/analyze.ts';
import { DEFAULT_LIMITS, profileSchema, type ExportLimits } from '../src/config.ts';
import { generatePdf } from '../src/engine.ts';
import { validatePdf } from '../src/validate.ts';
import { exportedImageCount } from '../src/service.ts';
import { installNative, sourceLimits, withBench, type Bench } from './helpers.ts';

const MIB = 1024 * 1024;
const sha = (data: Buffer): string => createHash('sha256').update(data).digest('hex');
const limitError = (details: string): unknown =>
  expect.objectContaining({ code: 'LIMIT_EXCEEDED', details: [details] });
const asSource = (limits: ExportLimits) =>
  ({ ...sourceLimits(), ...limits }) as Parameters<typeof validateSource>[1];

async function analyze(bench: Bench, document: NativeDocument, limits: ExportLimits) {
  const source = validateSource(JSON.parse(JSON.stringify(document.source)), asSource(limits));
  return analyzeCompatibility({
    exportId: crypto.randomUUID(),
    source,
    profile: profileSchema.parse({}),
    profileSha256: '0'.repeat(64),
    workspace: bench.workspace,
    limits,
    destination: { name: 'x.pdf', exists: false, sha256: null },
  });
}

/** Génération complète avec `limits` ; renvoie les tailles HTML, PDF brut et final. */
async function generate(bench: Bench, document: NativeDocument, limits: ExportLimits) {
  const source = installNative(bench, document);
  const analysis = await analyze(bench, document, DEFAULT_LIMITS);
  const work = mkdtempSync(join(bench.root, 'travail-'));
  const generated = await generatePdf({
    source,
    profile: profileSchema.parse({}),
    images: analysis.images,
    fonts: analysis.fonts,
    limits,
    workDirectory: work,
  });
  return {
    source,
    analysis,
    generated,
    html: generated.htmlBytes,
    raw: statSync(join(work, 'rendu.pdf')).size,
  };
}

describe('Limites', () => {
  it('valeurs de production conformes au protocole (MAX-001 à MAX-010)', () => {
    expect(DEFAULT_LIMITS).toEqual({
      maxSourceBytes: 128 * MIB,
      maxBlocks: 100_000,
      maxDepth: 128,
      maxResources: 1000,
      maxResourceBytes: 64 * MIB,
      maxResourcesBytes: 512 * MIB,
      maxImagePixels: 50_000_000,
      maxHtmlBytes: 256 * MIB,
      maxPdfBytes: 512 * MIB,
      maxPages: 10_000,
    });
  });

  it('LIM-001 à LIM-003 : volume de la source RS-DOC', () => {
    const raw = nat005().source;
    const size = Buffer.byteLength(JSON.stringify(raw));
    expect(() =>
      validateSource(raw, asSource({ ...DEFAULT_LIMITS, maxSourceBytes: size + 1 })),
    ).not.toThrow();
    expect(() =>
      validateSource(raw, asSource({ ...DEFAULT_LIMITS, maxSourceBytes: size })),
    ).not.toThrow();
    expect(() =>
      validateSource(raw, asSource({ ...DEFAULT_LIMITS, maxSourceBytes: size - 1 })),
    ).toThrow(limitError('LIM-SOURCE') as Error);
  });

  it('LIM-004 à LIM-006 : 99999, 100000 et 100001 blocs', () => {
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
        sha256: sha(
          Buffer.from(document.blocks.map((block) => `${block.id}:${block.hash}`).join('\n')),
        ),
      };
      return document;
    };
    expect(() => validateSource(cut(99_999), asSource(DEFAULT_LIMITS))).not.toThrow();
    expect(() => validateSource(cut(100_000), asSource(DEFAULT_LIMITS))).not.toThrow();
    expect(() => validateSource(full, asSource(DEFAULT_LIMITS))).toThrow(
      limitError('LIM-BLOCKS') as Error,
    );
  }, 300_000);

  it('LIM-007 à LIM-009 : profondeur structurelle 127, 128 et 129', () => {
    const depthOf = (depth: number): unknown => {
      const document = nat005().source;
      const annex = document.annex as unknown as { tables: unknown[] };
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
    expect(validateSource(depthOf(127), asSource(DEFAULT_LIMITS)).depth).toBe(127);
    expect(validateSource(depthOf(128), asSource(DEFAULT_LIMITS)).depth).toBe(128);
    expect(() => validateSource(depthOf(129), asSource(DEFAULT_LIMITS))).toThrow(
      limitError('LIM-DEPTH') as Error,
    );
  });

  it('LIM-010 à LIM-012 : 999, 1000 et 1001 ressources', async () => {
    await withBench(async (bench) => {
      for (const [count, accepted] of [
        [999, true],
        [1000, true],
        [1001, false],
      ] as const) {
        const document = nat005();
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

  it('LIM-013 à LIM-018 : ressource individuelle et volume cumulé', async () => {
    await withBench(async (bench) => {
      const document = nat005();
      installNative(bench, document);
      const total = document.source.resources.reduce((sum, resource) => sum + resource.size, 0);
      const largest = Math.max(...document.source.resources.map((resource) => resource.size));
      for (const [limits, accepted, code] of [
        [{ maxResourceBytes: largest + 1 }, true, ''],
        [{ maxResourceBytes: largest }, true, ''],
        [{ maxResourceBytes: largest - 1 }, false, 'LIM-RESOURCE'],
        [{ maxResourcesBytes: total + 1 }, true, ''],
        [{ maxResourcesBytes: total }, true, ''],
        [{ maxResourcesBytes: total - 1 }, false, 'LIM-RESOURCES-BYTES'],
      ] as const) {
        const attempt = analyze(bench, document, { ...DEFAULT_LIMITS, ...limits });
        if (accepted) await expect(attempt).resolves.toBeDefined();
        else await expect(attempt).rejects.toEqual(limitError(code));
      }
    });
  });

  it('LIM-019 à LIM-021 : images de 49 999 999, 50 000 000 et 50 000 001 pixels (en-tête lu avant tout décodage)', async () => {
    /** PNG à en-tête déclaratif (CRC valides) : jamais décodé quand il dépasse la borne. */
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
        const document = single('LIM-PIXELS', (b) =>
          b.image(b.paragraph('image'), 0, 'png', 10, 10, 'image'),
        );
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
        if (accepted) {
          // Borne respectée : l'image passe au décodage (ici en-tête seul, donc omise et déclarée).
          const analysis = await attempt;
          expect(analysis.report.limitations.map((item) => item.code)).toContain(
            'RESOURCE_CORRUPTED',
          );
        } else await expect(attempt).rejects.toEqual(limitError('LIM-PIXELS'));
      }
    });
  });

  it('LIM-022 à LIM-027 : HTML intermédiaire et PDF (limite égale à la taille produite)', async () => {
    await withBench(async (bench) => {
      const document = nat005();
      const reference = await generate(bench, document, DEFAULT_LIMITS);
      const pdfSize = Math.max(reference.raw, reference.generated.bytes.length);
      for (const [limits, accepted, code] of [
        [{ maxHtmlBytes: reference.html + 1 }, true, ''],
        [{ maxHtmlBytes: reference.html }, true, ''],
        [{ maxHtmlBytes: reference.html - 1 }, false, 'LIM-HTML'],
        [{ maxPdfBytes: pdfSize + 1 }, true, ''],
        [{ maxPdfBytes: pdfSize }, true, ''],
        [{ maxPdfBytes: pdfSize - 1 }, false, 'LIM-PDF'],
      ] as const) {
        const attempt = generate(bench, document, { ...DEFAULT_LIMITS, ...limits });
        if (accepted) await expect(attempt).resolves.toBeDefined();
        else await expect(attempt).rejects.toEqual(limitError(code));
      }
      // Validateur : borne PDF appliquée au fichier lui-même.
      const path = join(bench.root, 'borne.pdf');
      writeFileSync(path, reference.generated.bytes);
      const validation = await validatePdf({
        path,
        source: reference.source,
        profile: profileSchema.parse({}),
        report: reference.analysis.report,
        exportedImages: exportedImageCount(reference.source, reference.analysis),
        limits: { ...DEFAULT_LIMITS, maxPdfBytes: reference.generated.bytes.length - 1 },
      });
      expect(validation.findings.map((finding) => finding.code)).toContain('LIM-PDF');
    });
  }, 300_000);

  it('LIM-028 à LIM-030 : nombre de pages (limite égale au nombre produit)', async () => {
    await withBench(async (bench) => {
      const document = single('LIM-PAGES', (b) => void prose(b, 1500, 60));
      const reference = await generate(bench, document, DEFAULT_LIMITS);
      const pages = reference.generated.pages;
      expect(pages).toBeGreaterThan(3);
      await expect(
        generate(bench, document, { ...DEFAULT_LIMITS, maxPages: pages + 1 }),
      ).resolves.toBeDefined();
      await expect(
        generate(bench, document, { ...DEFAULT_LIMITS, maxPages: pages }),
      ).resolves.toBeDefined();
      await expect(
        generate(bench, document, { ...DEFAULT_LIMITS, maxPages: pages - 1 }),
      ).rejects.toEqual(limitError('LIM-PAGES'));
      const path = join(bench.root, 'pages.pdf');
      writeFileSync(path, reference.generated.bytes);
      const validation = await validatePdf({
        path,
        source: reference.source,
        profile: profileSchema.parse({}),
        report: reference.analysis.report,
        exportedImages: 0,
        limits: { ...DEFAULT_LIMITS, maxPages: pages - 1 },
      });
      expect(validation.findings.map((finding) => finding.code)).toContain('LIM-PAGES');
    });
  }, 300_000);
});
