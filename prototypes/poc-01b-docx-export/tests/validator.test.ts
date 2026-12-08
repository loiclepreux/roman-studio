/**
 * Validateur indépendant : chaque divergence volontaire (VAL-001 à
 * VAL-012), chaque archive invalide (ZIP-001 à ZIP-020) et chaque
 * structure dangereuse introduite après génération (SEC-001 à SEC-013,
 * SEC-017 à SEC-020) est détectée ; le document n'est donc jamais publié.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { png } from '../../poc-01a-docx-import/fixtures/generators/media.ts';
import { NativeBuilder } from '../fixtures/generators/native.ts';
import { DEFAULT_LIMITS, type ExportLimits } from '../src/config.ts';
import { validateDocx, type ValidationResult } from '../src/validate.ts';
import { installNative, produce, withBench, type Bench, type Produced } from './helpers.ts';
import {
  addContentType,
  addRelation,
  explode,
  rebuild,
  remove,
  setText,
  text,
  type Entry,
} from './tamper.ts';
import type { ValidatedSource } from '../src/source.ts';

function composite(): ReturnType<NativeBuilder['build']> {
  const builder = new NativeBuilder(31, 'Composite de validation');
  builder.chapter('Chapitre de validation');
  const alpha = builder.paragraph('ALPHA premier paragraphe de contrôle');
  builder.paragraph('BETA deuxième paragraphe de contrôle');
  builder.note('footnote', alpha, 5, 'NOTE-FICTIVE de bas de page');
  builder.comment(alpha, 0, 5, 'Relectrice A', 'COMMENTAIRE-FICTIF');
  const linked = builder.paragraph('Voir le site fictif pour la suite');
  builder.link(linked, 5, 4, { url: 'https://exemple.invalid/' });
  builder.table([
    [{ paragraphs: ['CELLULE-A'] }, { paragraphs: ['CELLULE-B'] }],
    [{ paragraphs: ['CELLULE-C'] }, { paragraphs: ['CELLULE-D'] }],
  ]);
  const figure = builder.paragraph('Figure fictive');
  builder.image(figure, 0, 'png', 30, 20, 'illustration de contrôle');
  builder.heading(2, 'Sous-titre de contrôle');
  builder.paragraph('OMEGA dernier paragraphe');
  return builder.build('VAL');
}

interface Context {
  bench: Bench;
  produced: Produced;
  source: ValidatedSource;
}

async function withProduced(operation: (context: Context) => Promise<void>): Promise<void> {
  await withBench(async (bench) => {
    const source = installNative(bench, composite());
    const produced = await produce(bench, source);
    expect(produced.validation.findings).toEqual([]);
    await operation({ bench, produced, source });
  });
}

function revalidate(
  context: Context,
  limits: ExportLimits = DEFAULT_LIMITS,
): Promise<ValidationResult> {
  const { produced, source } = context;
  return validateDocx({
    path: produced.path,
    source,
    profile: produced.profile,
    report: produced.analysis.report,
    resources: produced.analysis.resources,
    limits,
  });
}

async function mutate(
  context: Context,
  change: (entries: Entry[]) => void,
): Promise<ValidationResult> {
  const entries = await explode(context.produced.path);
  change(entries);
  rebuild(context.produced.path, entries);
  return revalidate(context);
}

function documentXml(entries: Entry[], change: (xml: string) => string): void {
  const before = text(entries, 'word/document.xml');
  const after = change(before);
  if (after === before) throw new Error('mutation sans effet');
  setText(entries, 'word/document.xml', after);
}

function paragraph(xml: string, marker: string): string {
  const pattern = /<w:p\b(?:(?!<w:p\b)[\s\S])*?<\/w:p>/gu;
  for (const match of xml.matchAll(pattern)) if (match[0].includes(marker)) return match[0];
  throw new Error(`paragraphe ${marker} introuvable`);
}

function cell(xml: string, marker: string): string {
  for (const match of xml.matchAll(/<w:tc>[\s\S]*?<\/w:tc>/gu))
    if (match[0].includes(marker)) return match[0];
  throw new Error(`cellule ${marker} introuvable`);
}

const VAL: [string, (entries: Entry[]) => void][] = [
  [
    'VAL-001',
    (entries) => documentXml(entries, (xml) => xml.replace('BETA deuxième', 'BETA deuxièm')),
  ],
  [
    'VAL-002',
    (entries) => documentXml(entries, (xml) => xml.replace('BETA deuxième', 'BETA deuxièmes')),
  ],
  [
    'VAL-003',
    (entries) => documentXml(entries, (xml) => xml.replace('BETA deuxième', 'BETA deuxièmx')),
  ],
  [
    'VAL-004',
    (entries) =>
      documentXml(entries, (xml) => {
        const a = paragraph(xml, 'ALPHA');
        const b = paragraph(xml, 'BETA');
        return xml.replace(a, '\u0000A').replace(b, a).replace('\u0000A', b);
      }),
  ],
  [
    'VAL-005',
    (entries) =>
      documentXml(entries, (xml) => {
        const b = paragraph(xml, 'BETA');
        return xml.replace(b, b + b);
      }),
  ],
  ['VAL-006', (entries) => documentXml(entries, (xml) => xml.replace(cell(xml, 'CELLULE-B'), ''))],
  [
    'VAL-007',
    (entries) =>
      documentXml(entries, (xml) =>
        xml
          .replace('CELLULE-A', '\u0000')
          .replace('CELLULE-B', 'CELLULE-A')
          .replace('\u0000', 'CELLULE-B'),
      ),
  ],
  [
    'VAL-008',
    (entries) => documentXml(entries, (xml) => xml.replace('w:val="Heading2"', 'w:val="Heading3"')),
  ],
  [
    'VAL-009',
    (entries) => {
      const media = entries.find((entry) => entry.name.startsWith('word/media/'));
      if (!media) throw new Error('image absente');
      media.data = png(30, 20, 250);
    },
  ],
  [
    'VAL-010',
    (entries) =>
      setText(
        entries,
        'word/footnotes.xml',
        text(entries, 'word/footnotes.xml').replace('NOTE-FICTIVE', 'NOTE-ALTÉRÉE'),
      ),
  ],
  [
    'VAL-011',
    (entries) =>
      setText(
        entries,
        'docProps/core.xml',
        text(entries, 'docProps/core.xml').replace(
          '</cp:coreProperties>',
          '<dc:description>diagnostic privé</dc:description></cp:coreProperties>',
        ),
      ),
  ],
  [
    'VAL-012',
    (entries) =>
      documentXml(entries, (xml) =>
        xml.replace(/<w:hyperlink\b[^>]*>([\s\S]*?)<\/w:hyperlink>/u, '$1'),
      ),
  ],
];

describe('Validateur : divergences volontaires', () => {
  for (const [rule, change] of VAL) {
    it(`${rule} : divergence détectée`, async () => {
      await withProduced(async (context) => {
        const result = await mutate(context, change);
        expect(result.valid).toBe(false);
        expect(result.findings.length).toBeGreaterThan(0);
      });
    });
  }
});

function eocd(buffer: Buffer): number {
  return buffer.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
}

const ZIP: [string, string | null, (context: Context) => Promise<void> | void][] = [
  ['ZIP-001', 'ZIP-001', ({ produced }) => writeFileSync(produced.path, Buffer.alloc(0))],
  [
    'ZIP-002',
    'ZIP-002',
    ({ produced }) => {
      const buffer = readFileSync(produced.path);
      buffer[0] = 0x51;
      writeFileSync(produced.path, buffer);
    },
  ],
  [
    'ZIP-003',
    null,
    ({ produced }) => {
      const buffer = readFileSync(produced.path);
      writeFileSync(produced.path, buffer.subarray(0, Math.floor(buffer.length * 0.6)));
    },
  ],
  [
    'ZIP-004',
    null,
    ({ produced }) => {
      const buffer = readFileSync(produced.path);
      const end = eocd(buffer);
      writeFileSync(produced.path, buffer.subarray(0, buffer.readUInt32LE(end + 16)));
    },
  ],
  [
    'ZIP-005',
    null,
    ({ produced }) => {
      const buffer = readFileSync(produced.path);
      const end = eocd(buffer);
      buffer.writeUInt16LE(buffer.readUInt16LE(end + 10) + 3, end + 10);
      writeFileSync(produced.path, buffer);
    },
  ],
  [
    'ZIP-006',
    'ZIP-006',
    async ({ produced }) => {
      const entries = await explode(produced.path);
      const target = entries.find((entry) => entry.name === 'word/document.xml');
      if (target) target.crc = 0x12345678;
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-007',
    null,
    async ({ produced }) => {
      const entries = await explode(produced.path);
      const target = entries.find((entry) => entry.name === 'word/document.xml');
      if (target) target.rawCompressed = deflateRawSync(target.data).subarray(0, 40);
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-008',
    null,
    async ({ produced }) => {
      const entries = await explode(produced.path);
      const target = entries.find((entry) => entry.name === 'word/styles.xml');
      if (target) {
        target.method = 0;
        target.declaredSize = target.data.length + 10;
      }
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-009',
    null,
    async ({ produced }) => {
      const entries = await explode(produced.path);
      const target = entries.find((entry) => entry.name === 'word/styles.xml');
      if (target) entries.push({ ...target });
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-010',
    'ZIP-010',
    async ({ produced }) => {
      const entries = await explode(produced.path);
      entries.push({ name: '../evasion.xml', data: Buffer.from('<x/>') });
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-011',
    null,
    async ({ produced }) => {
      const entries = await explode(produced.path);
      entries.push({ name: '/racine/absolu.xml', data: Buffer.from('<x/>') });
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-012',
    null,
    async ({ produced }) => {
      const entries = await explode(produced.path);
      const target = entries.find((entry) => entry.name === 'word/styles.xml');
      if (target) target.method = 12;
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-013',
    'ZIP-013',
    async ({ produced }) => {
      const entries = await explode(produced.path);
      const target = entries.find((entry) => entry.name === 'word/styles.xml');
      if (target) target.flags = 1;
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-014',
    null,
    async ({ produced }) => {
      const entries = await explode(produced.path);
      remove(entries, '[Content_Types].xml');
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-015',
    null,
    async ({ produced }) => {
      const entries = await explode(produced.path);
      remove(entries, '_rels/.rels');
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-016',
    'ZIP-016',
    async ({ produced }) => {
      const entries = await explode(produced.path);
      remove(entries, 'word/document.xml');
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-017',
    'ZIP-017',
    async ({ produced }) => {
      const entries = await explode(produced.path);
      setText(entries, 'word/settings.xml', text(entries, 'word/settings.xml').slice(0, 80));
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-018',
    null,
    async ({ produced }) => {
      const entries = await explode(produced.path);
      remove(entries, 'word/fontTable.xml');
      rebuild(produced.path, entries);
    },
  ],
  [
    'ZIP-019',
    'ZIP-019',
    async ({ produced }) => {
      const entries = await explode(produced.path);
      remove(entries, /^word\/media\//u);
      rebuild(produced.path, entries);
    },
  ],
];

describe('Validateur : archives invalides', () => {
  for (const [rule, expected, change] of ZIP) {
    it(`${rule} : archive rejetée`, async () => {
      await withProduced(async (context) => {
        await change(context);
        const result = await revalidate(context);
        expect(result.valid).toBe(false);
        const codes = result.findings.map((finding) => finding.code);
        if (expected) expect(codes).toContain(expected);
        else expect(codes.some((code) => code.startsWith('ZIP-'))).toBe(true);
      });
    });
  }

  it('ZIP-020 : archive au-delà des limites', async () => {
    await withProduced(async (context) => {
      const result = await revalidate(context, { ...DEFAULT_LIMITS, maxDocxBytes: 1024 });
      expect(result.findings.map((finding) => finding.code)).toContain('ZIP-020');
    });
  });
});

const RELS = 'word/_rels/document.xml.rels';
const SECURITY: [string, (entries: Entry[]) => void][] = [
  [
    'SEC-001',
    (entries) => {
      entries.push({ name: 'word/vbaProject.bin', data: Buffer.from('macro fictive') });
      addContentType(
        entries,
        '<Override PartName="/word/vbaProject.bin" ContentType="application/vnd.ms-office.vbaProject"/>',
      );
    },
  ],
  [
    'SEC-002',
    (entries) =>
      entries.push({
        name: 'word/vbaData.xml',
        data: Buffer.from(
          '<wne:vbaSuppData xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml"/>',
        ),
      }),
  ],
  [
    'SEC-003',
    (entries) => {
      entries.push({ name: 'word/embeddings/oleObject1.bin', data: Buffer.from('ole fictif') });
      addRelation(
        entries,
        RELS,
        '<Relationship Id="rIdOle" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/oleObject" Target="embeddings/oleObject1.bin"/>',
      );
    },
  ],
  [
    'SEC-004',
    (entries) =>
      entries.push({
        name: 'word/activeX/activeX1.xml',
        data: Buffer.from('<ax:ocx xmlns:ax="http://schemas.microsoft.com/office/2006/activeX"/>'),
      }),
  ],
  [
    'SEC-005',
    (entries) => {
      entries.push({
        name: 'word/media/script.svg',
        data: Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"><script>alert(1)</script></svg>',
        ),
      });
    },
  ],
  [
    'SEC-006',
    (entries) =>
      addRelation(
        entries,
        RELS,
        '<Relationship Id="rIdX" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/oleObject" Target="file:///C:/fictif.bin" TargetMode="External"/>',
      ),
  ],
  [
    'SEC-007',
    (entries) =>
      addRelation(
        entries,
        RELS,
        '<Relationship Id="rIdImg" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="https://exemple.invalid/pixel.png" TargetMode="External"/>',
      ),
  ],
  [
    'SEC-008',
    (entries) => {
      setText(
        entries,
        'word/_rels/settings.xml.rels',
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdT" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/attachedTemplate" Target="https://exemple.invalid/modele.dotm" TargetMode="External"/></Relationships>',
      );
    },
  ],
  [
    'SEC-009',
    (entries) =>
      addRelation(
        entries,
        RELS,
        '<Relationship Id="rIdJs" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="javascript:alert(1)" TargetMode="External"/>',
      ),
  ],
  [
    'SEC-010',
    (entries) =>
      documentXml(entries, (xml) =>
        xml.replace(
          /^(<\?xml[^>]*\?>)/u,
          '$1<!DOCTYPE w:document [<!ENTITY ext SYSTEM "file:///etc/hostname">]>',
        ),
      ),
  ],
  [
    'SEC-011',
    (entries) =>
      documentXml(entries, (xml) => xml.replace(/^(<\?xml[^>]*\?>)/u, '$1<!DOCTYPE w:document>')),
  ],
  [
    'SEC-012',
    (entries) =>
      documentXml(entries, (xml) =>
        xml.replace(
          /^(<\?xml[^>]*\?>)/u,
          `$1<!DOCTYPE w:document [<!ENTITY a "aaaaaaaaaa">${Array.from({ length: 8 }, (_, index) => `<!ENTITY e${String(index)} "${'&a;'.repeat(10)}">`).join('')}]>`,
        ),
      ),
  ],
  [
    'SEC-013',
    (entries) =>
      documentXml(entries, (xml) =>
        xml.replace(
          '<w:body>',
          `<w:body>${'<w:customXml>'.repeat(5000)}${'</w:customXml>'.repeat(5000)}`,
        ),
      ),
  ],
  [
    'SEC-017',
    (entries) => entries.push({ name: 'word/../../evasion.xml', data: Buffer.from('<x/>') }),
  ],
  [
    'SEC-018',
    (entries) => entries.push({ name: 'C:/Windows/evasion.xml', data: Buffer.from('<x/>') }),
  ],
  [
    'SEC-019',
    (entries) =>
      entries.push({
        name: 'word/bombe.xml',
        data: Buffer.alloc(0),
        declaredSize: 2_000_000_000,
        rawCompressed: deflateRawSync(Buffer.alloc(4 * 1024 * 1024)),
      }),
  ],
  [
    'SEC-020',
    (entries) => {
      const target = entries.find((entry) => entry.name === 'word/document.xml');
      if (target) entries.push({ ...target, data: Buffer.from('<w:document/>') });
    },
  ],
];

describe('Validateur : structures dangereuses après génération', () => {
  for (const [rule, change] of SECURITY) {
    it(`${rule} : rejet`, async () => {
      await withProduced(async (context) => {
        const result = await mutate(context, change);
        expect(result.valid).toBe(false);
      });
    });
  }
});
