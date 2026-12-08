/**
 * RES-001 à RES-015 : chaque anomalie de ressource est détectée et
 * déclarée avant l'exportation ; l'illustration concernée est omise
 * (limitation N3), les fichiers d'origine ne sont jamais modifiés et le
 * document produit reste valide.
 */
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { createHash } from 'node:crypto';
import { png } from '../../poc-01a-docx-import/fixtures/generators/media.ts';
import { nat007, type NativeDocument } from '../fixtures/generators/native.ts';
import { DEFAULT_LIMITS } from '../src/config.ts';
import { validateSource } from '../src/source.ts';
import { installNative, produce, withBench, type Bench } from './helpers.ts';

const sha = (data: Buffer): string => createHash('sha256').update(data).digest('hex');

type Resource = NativeDocument['source']['resources'][number];

interface Case {
  rule: string;
  code: string;
  /** Modifie le fichier et/ou la fiche de la première ressource (index 0, PNG). */
  apply: (bench: Bench, resource: Resource, document: NativeDocument) => void;
  skipOnWindows?: boolean;
}

function file(bench: Bench, resource: Resource): string {
  return join(bench.workspace, resource.path);
}

function setBytes(bench: Bench, resource: Resource, bytes: Buffer, reseal = true): void {
  writeFileSync(file(bench, resource), bytes);
  if (reseal) {
    resource.size = bytes.length;
    resource.sha256 = sha(bytes);
  }
}

const CASES: Case[] = [
  {
    rule: 'RES-001',
    code: 'RESOURCE_MISSING',
    apply: (bench, resource) => rmSync(file(bench, resource)),
  },
  {
    rule: 'RES-002',
    code: 'RESOURCE_UNREADABLE',
    apply: (bench, resource) => {
      // Un dossier à la place du fichier : illisible sur toutes les plateformes.
      rmSync(file(bench, resource));
      mkdirSync(file(bench, resource));
    },
  },
  {
    rule: 'RES-003',
    code: 'RESOURCE_EMPTY',
    apply: (bench, resource) => setBytes(bench, resource, Buffer.alloc(0), false),
  },
  {
    rule: 'RES-004',
    code: 'RESOURCE_TRUNCATED',
    apply: (bench, resource) =>
      setBytes(bench, resource, readFileSync(file(bench, resource)).subarray(0, 40), false),
  },
  {
    rule: 'RES-005',
    code: 'RESOURCE_CORRUPTED',
    apply: (bench, resource) => {
      const bytes = Buffer.from(readFileSync(file(bench, resource)));
      bytes[40] = (bytes[40] ?? 0) ^ 0xff; // CRC d'un bloc PNG invalide
      setBytes(bench, resource, bytes);
    },
  },
  {
    rule: 'RES-006',
    code: 'RESOURCE_HASH_MISMATCH',
    apply: (_bench, resource) => {
      resource.sha256 = '0'.repeat(64);
    },
  },
  {
    rule: 'RES-007',
    code: 'RESOURCE_EXTENSION_MISLEADING',
    apply: (bench, resource) => {
      const bytes = readFileSync(file(bench, resource));
      resource.path = resource.path.replace(/\.png$/u, '.jpg');
      writeFileSync(file(bench, resource), bytes);
    },
  },
  {
    rule: 'RES-008',
    code: 'RESOURCE_MIME_MISMATCH',
    apply: (_bench, resource) => {
      resource.mime = 'image/gif';
    },
  },
  {
    rule: 'RES-009',
    code: 'RESOURCE_FORMAT_UNKNOWN',
    apply: (bench, resource) =>
      setBytes(bench, resource, Buffer.from('ceci n’est pas une image fictive')),
  },
  {
    rule: 'RES-010',
    code: 'RESOURCE_DIMENSIONS_INVALID',
    apply: (bench, resource) => setBytes(bench, resource, png(0, 0)),
  },
  {
    rule: 'RES-011',
    code: 'RESOURCE_REFERENCE_MISSING',
    apply: (_bench, _resource, document) => {
      document.source.resources.shift();
    },
  },
  {
    rule: 'RES-013',
    code: 'RESOURCE_DUPLICATED',
    apply: (_bench, resource, document) => {
      document.source.resources.push({ ...resource });
    },
  },
  {
    rule: 'RES-014',
    code: 'RESOURCE_METADATA_INVALID',
    apply: (bench, _resource, document) => {
      // Ressource SVG (index 4) sans dimensions.
      const svg = document.source.resources[4];
      if (!svg) throw new Error('SVG attendu');
      const bytes = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect/></svg>');
      writeFileSync(join(bench.workspace, svg.path), bytes);
      svg.size = bytes.length;
      svg.sha256 = sha(bytes);
    },
  },
  {
    rule: 'RES-015',
    code: 'RESOURCE_CONVERSION_UNAVAILABLE',
    apply: (bench, resource) => {
      // WebP fictif valide : aucun convertisseur embarqué (pas de Sharp).
      const header = Buffer.alloc(30);
      header.write('RIFF', 0, 'latin1');
      header.writeUInt32LE(22, 4);
      header.write('WEBPVP8X', 8, 'latin1');
      header.writeUInt32LE(10, 16);
      header.writeUIntLE(39, 24, 3);
      header.writeUIntLE(29, 27, 3);
      resource.path = resource.path.replace(/\.png$/u, '.webp');
      resource.mime = 'image/webp';
      setBytes(bench, resource, header);
    },
  },
];

describe('Ressources', () => {
  for (const item of CASES) {
    it(`${item.rule} : ${item.code} déclaré, originaux préservés`, async () => {
      await withBench(async (bench) => {
        const document = nat007();
        installNative(bench, document);
        const first = document.source.resources[0];
        if (!first) throw new Error('ressource attendue');
        item.apply(bench, first, document);
        const before = new Map(
          document.files.map((entry) => {
            try {
              return [entry.path, sha(readFileSync(join(bench.workspace, entry.path)))];
            } catch {
              return [entry.path, null];
            }
          }),
        );
        const source = validateSource(JSON.parse(JSON.stringify(document.source)), DEFAULT_LIMITS);
        const produced = await produce(bench, source);
        const codes = produced.analysis.report.limitations.map((limitation) => limitation.code);
        expect(codes).toContain(item.code);
        // Un doublon d'identifiant n'omet rien : la première occurrence est utilisée.
        const omitted = produced.analysis.report.resources.some((row) => row.status === 'omitted');
        expect(omitted).toBe(item.rule !== 'RES-013');
        expect(produced.validation.findings).toEqual([]);
        for (const [path, digest] of before) {
          let now: string | null;
          try {
            now = sha(readFileSync(join(bench.workspace, path)));
          } catch {
            now = null;
          }
          expect(now).toBe(digest);
        }
      });
    });
  }

  it('RES-012 : référence interprojets interdite (source rejetée)', () => {
    const document = nat007();
    const first = document.source.resources[0];
    if (first) first.projectId = '11111111-2222-4333-8444-555555555555';
    expect(() => validateSource(document.source, DEFAULT_LIMITS)).toThrow(
      expect.objectContaining({ details: ['RSD-011'] }) as Error,
    );
  });

  it('ressource hors de l’espace de travail : jamais lue', async () => {
    await withBench(async (bench) => {
      const document = nat007();
      installNative(bench, document);
      const first = document.source.resources[0];
      if (first) first.path = '../secret.png';
      writeFileSync(join(bench.root, 'secret.png'), png(10, 10));
      const produced = await produce(bench, validateSource(document.source, DEFAULT_LIMITS));
      expect(produced.analysis.report.limitations.map((limitation) => limitation.code)).toContain(
        'RESOURCE_OUTSIDE_WORKSPACE',
      );
    });
  });
});
