/**
 * CORPUS-021 (SEC-001 à 025, CRIT-185 à 201) et CORPUS-022 (21 cas
 * limites, CRIT-202). Marqueurs inertes uniquement ; rien n'est exécuté.
 */
import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, test } from 'vitest';

import { buildZip } from '../../poc-05-backup/tests/zipBuilder.ts';
import { corpusMinimal } from '../fixtures/generators/corpus.ts';
import { buildParts, zipParts, type DocSpec } from '../fixtures/generators/docxSpec.ts';
import { png, svg } from '../fixtures/generators/media.ts';
import { DEFAULT_LIMITS, type ImportLimits } from '../src/config.ts';
import { isImportError } from '../src/errors.ts';
import { sanitizeHtml } from '../src/mammothCheck.ts';
import type { PreparedImport } from '../src/prepare.ts';
import { listTree, prepare, withSandbox, writeDocument, type Sandbox } from './helpers.ts';
import * as nodeFs from 'node:fs';

let passed = 0;

function zipWith(
  extra: { name: string; data: Buffer; unixMode?: number }[],
  spec: DocSpec = corpusMinimal(),
): Buffer {
  const parts = buildParts(spec);
  return buildZip([...[...parts.entries()].map(([name, data]) => ({ name, data })), ...extra]);
}

async function rejects(content: Buffer, code: string, limits?: ImportLimits): Promise<void> {
  await withSandbox(async (sandbox) => {
    const path = writeDocument(sandbox, 'doc.docx', content);
    const error = await prepare(sandbox, path, limits ? { limits } : {}).then(
      () => null,
      (failure: unknown) => failure,
    );
    expect(isImportError(error) ? error.code : error).toBe(code);
    const staging = join(sandbox.runtime, 'imports');
    expect(existsSync(staging) ? readdirSync(staging) : []).toEqual([]);
  });
}

async function prepared(
  content: Buffer | DocSpec,
  check: (result: PreparedImport, sandbox: Sandbox) => void,
): Promise<void> {
  await withSandbox(async (sandbox) => {
    const before = listTree(nodeFs, sandbox.root).filter(
      (path) => !path.startsWith(sandbox.runtime),
    );
    const path = writeDocument(sandbox, 'doc.docx', content);
    const result = await prepare(sandbox, path);
    expect(result.networkAttempts).toBe(0); // CRIT-197
    // Aucune écriture hors de la zone de préparation (SEC-025).
    const after = listTree(nodeFs, sandbox.root).filter(
      (file) => !file.startsWith(sandbox.runtime),
    );
    expect(
      after.filter(
        (file) => !before.includes(file) && file !== path && !file.includes('/database/'),
      ),
    ).toEqual([]);
    check(result, sandbox);
  });
}

const nested = (depth: number): string =>
  `${'<w:sdt><w:sdtContent>'.repeat(depth)}<w:p/>${'</w:sdtContent></w:sdt>'.repeat(depth)}`;

function documentWith(body: string, prolog = ''): Buffer {
  const parts = buildParts(corpusMinimal());
  const xml = parts.get('word/document.xml')?.toString('utf8') ?? '';
  const withBody = xml.replace('<w:body>', `<w:body>${body}`);
  parts.set(
    'word/document.xml',
    Buffer.from(
      prolog ? withBody.replace(/^(<\?xml[^>]*\?>\n?)/u, `$1${prolog}`) : withBody,
      'utf8',
    ),
  );
  return zipParts(parts);
}

describe('CORPUS-021 — sécurité documentaire (CRIT-201 : 25/25)', () => {
  test('SEC-001 traversée de répertoires', async () => {
    await rejects(
      zipWith([{ name: 'word/../../evasion.xml', data: Buffer.from('<x/>') }]),
      'UNSAFE_ARCHIVE',
    );
    passed += 1;
  });
  test('SEC-002 chemin absolu', async () => {
    await rejects(
      zipWith([{ name: '/tmp/evasion.xml', data: Buffer.from('<x/>') }]),
      'UNSAFE_ARCHIVE',
    );
    passed += 1;
  });
  test('SEC-003 chemin Windows dangereux', async () => {
    await rejects(
      zipWith([{ name: 'C:/Windows/evasion.xml', data: Buffer.from('<x/>') }]),
      'UNSAFE_ARCHIVE',
    );
    await rejects(
      zipWith([{ name: 'word\\..\\evasion.xml', data: Buffer.from('<x/>') }]),
      'UNSAFE_ARCHIVE',
    );
    passed += 1;
  });
  test('SEC-004 chemin UNC', async () => {
    await rejects(
      zipWith([{ name: '//serveur/partage/evasion.xml', data: Buffer.from('<x/>') }]),
      'UNSAFE_ARCHIVE',
    );
    passed += 1;
  });
  test('SEC-005 nom réservé Windows', async () => {
    await rejects(zipWith([{ name: 'word/CON.xml', data: Buffer.from('<x/>') }]), 'UNSAFE_ARCHIVE');
    passed += 1;
  });
  test('SEC-006 collision de casse', async () => {
    await rejects(
      zipWith([{ name: 'word/Document.xml', data: Buffer.from('<x/>') }]),
      'UNSAFE_ARCHIVE',
    );
    passed += 1;
  });
  test('SEC-007 lien symbolique', async () => {
    await rejects(
      zipWith([{ name: 'word/lien.xml', data: Buffer.from('/etc/passwd'), unixMode: 0o120777 }]),
      'UNSAFE_ARCHIVE',
    );
    passed += 1;
  });
  test('SEC-008 volume décompressé excessif', async () => {
    await rejects(
      zipWith([{ name: 'word/volumineux.xml', data: Buffer.alloc(3 * 1024 * 1024, 0x61) }]),
      'LIMIT_EXCEEDED',
      { ...DEFAULT_LIMITS, maxTotalBytes: 2 * 1024 * 1024 },
    );
    passed += 1;
  });
  test('SEC-009 ratio de compression excessif', async () => {
    await rejects(
      zipWith([{ name: 'word/bombe.xml', data: Buffer.alloc(64 * 1024 * 1024, 0) }]),
      'LIMIT_EXCEEDED',
    );
    passed += 1;
  });
  test('SEC-010 profondeur XML excessive', async () => {
    await rejects(documentWith(nested(80)), 'LIMIT_EXCEEDED');
    passed += 1;
  });
  test('SEC-011 nombre de nœuds excessif', async () => {
    await rejects(documentWith('<w:p/>'.repeat(5000)), 'LIMIT_EXCEEDED', {
      ...DEFAULT_LIMITS,
      maxXmlNodes: 1000,
    });
    passed += 1;
  });
  test('SEC-012 déclaration DTD', async () => {
    await rejects(documentWith('', '<!DOCTYPE w:document>'), 'UNSAFE_XML');
    passed += 1;
  });
  test('SEC-013 entité XML externe', async () => {
    await rejects(
      documentWith(
        '<w:p><w:r><w:t>&xxe;</w:t></w:r></w:p>',
        '<!DOCTYPE w:document [<!ENTITY xxe SYSTEM "file:///etc/hostname">]>',
      ),
      'UNSAFE_XML',
    );
    passed += 1;
  });
  test('SEC-014 expansion excessive des entités', async () => {
    const entities = Array.from(
      { length: 10 },
      (_, index) => `<!ENTITY e${String(index + 1)} "${`&e${String(index)};`.repeat(10)}">`,
    ).join('');
    await rejects(
      documentWith(
        '<w:p><w:r><w:t>&e10;</w:t></w:r></w:p>',
        `<!DOCTYPE w:document [<!ENTITY e0 "rire">${entities}]>`,
      ),
      'UNSAFE_XML',
    );
    passed += 1;
  });
  test('SEC-015 référence à un fichier local externe', async () => {
    await prepared(
      {
        blocks: [{ runs: [{ t: 'Image locale : ' }, { image: 0 }] }],
        images: [
          {
            part: 'x',
            bytes: Buffer.alloc(0),
            external: 'file:///C:/Users/Public/secret-fictif.png',
          },
        ],
      },
      (result) => {
        expect(result.report.anomalies.map((anomaly) => anomaly.code)).toContain('IMAGE_EXTERNAL');
        expect(result.report.inventory.find((row) => row.element === 'images')?.notConverted).toBe(
          1,
        );
      },
    );
    passed += 1;
  });
  test('SEC-016 URL externe fictive', async () => {
    await prepared(
      {
        blocks: [
          {
            runs: [
              { link: 'https://exemple.invalid/piege', external: true, runs: [{ t: 'lien' }] },
            ],
          },
        ],
      },
      (result) => {
        expect(result.report.inventory.find((row) => row.element === 'hyperlinks')?.detected).toBe(
          1,
        );
      },
    );
    passed += 1;
  });
  test('SEC-017 image externe fictive', async () => {
    await prepared(
      {
        blocks: [{ runs: [{ image: 0 }] }],
        images: [
          { part: 'x', bytes: Buffer.alloc(0), external: 'https://exemple.invalid/image.png' },
        ],
      },
      (result) => {
        expect(result.report.anomalies.map((anomaly) => anomaly.code)).toContain('IMAGE_EXTERNAL');
      },
    );
    passed += 1;
  });
  test('SEC-018 marqueur de macro inerte', async () => {
    await prepared(
      { blocks: [{ runs: [{ t: 'Document à macros fictif' }] }], macros: true },
      (result) => {
        expect(result.report.protection.macros).toBe(true);
        expect(result.report.inventory.find((row) => row.element === 'macros')?.level).toBe('N3');
        expect(result.report.activationAllowed).toBe(true);
      },
    );
    passed += 1;
  });
  test('SEC-019 objet OLE inerte', async () => {
    await prepared(
      { blocks: [{ runs: [{ t: 'Objet : ' }, { ole: 'Excel.Sheet.12' }] }] },
      (result) => {
        expect(result.report.inventory.find((row) => row.element === 'oleObjects')).toMatchObject({
          detected: 1,
          notConverted: 1,
          level: 'N3',
        });
      },
    );
    passed += 1;
  });
  test('SEC-020 marqueur de script HTML inerte', async () => {
    const marker = '<script>alert("fictif")</script>';
    await withSandbox(async (sandbox) => {
      const result = await prepare(
        sandbox,
        writeDocument(sandbox, 'doc.docx', { blocks: [{ runs: [{ t: marker }] }] }),
        { compareMammoth: true },
      );
      expect(result.report.integrity.mammoth).toMatchObject({
        available: true,
        missing: 0,
        extra: 0,
      });
      const pkg = JSON.parse(
        nodeFs.readFileSync(join(result.directory, 'package.json'), 'utf8'),
      ) as {
        variants: {
          final: {
            manuscript: {
              chapters: { scenes: { blocks: { node: { content: { text: string }[] } }[] }[] }[];
            };
          };
        };
      };
      expect(
        pkg.variants.final.manuscript.chapters[0]?.scenes[0]?.blocks[0]?.node.content[0]?.text,
      ).toBe(marker); // texte, jamais du HTML
    });
    expect(sanitizeHtml(`<p>a</p>${marker}<style>p{}</style>`)).toMatchObject({
      html: '<p>a</p>',
      text: 'a',
    });
    passed += 1;
  });
  test('SEC-021 attribut événementiel HTML', () => {
    const result = sanitizeHtml(
      '<p onclick="x()" style="color:red">a<img src="x" onerror="y()"></p><a href="https://exemple.invalid" onmouseover="z()">b</a>',
    );
    expect(result.html).toBe('<p>a</p><a href="https://exemple.invalid">b</a>');
    expect(result.removedAttributes).toBe(3);
    passed += 1;
  });
  test('SEC-022 URL HTML interdite', async () => {
    expect(
      sanitizeHtml('<a href="javascript:alert(1)">x</a><a href=" data:text/html,x">y</a>').html,
    ).toBe('<a>x</a><a>y</a>');
    await prepared(
      {
        blocks: [
          { runs: [{ link: 'javascript:alert(1)', external: true, runs: [{ t: 'piège' }] }] },
        ],
      },
      (result) => {
        expect(result.report.anomalies.map((anomaly) => anomaly.code)).toContain('LINK_UNSAFE');
      },
    );
    passed += 1;
  });
  test('SEC-023 SVG actif simulé', async () => {
    await prepared(
      {
        blocks: [{ runs: [{ image: 0 }] }],
        images: [
          {
            part: 'word/media/image1.png',
            bytes: png(2, 2),
            svgPart: 'word/media/image1.svg',
            svgBytes: svg(2, 2, '<script>alert(1)</script>'),
          },
        ],
      },
      (result) => {
        expect(result.report.anomalies.map((anomaly) => anomaly.code)).toContain(
          'IMAGE_INCOMPATIBLE',
        );
        expect(readdirSync(join(result.directory, 'media'))).toEqual([]);
      },
    );
    passed += 1;
  });
  test('SEC-024 ressource incompatible déguisée', async () => {
    await prepared(
      {
        blocks: [{ runs: [{ image: 0 }] }],
        images: [
          {
            part: 'word/media/image1.png',
            bytes: Buffer.concat([Buffer.from('MZ'), Buffer.alloc(64, 0x90)]),
          },
        ],
      },
      (result) => {
        expect(
          result.report.anomalies.find((anomaly) => anomaly.code === 'IMAGE_INCOMPATIBLE')?.message,
        ).toContain('format non reconnu');
        expect(readdirSync(join(result.directory, 'media'))).toEqual([]);
      },
    );
    passed += 1;
  });
  test('SEC-025 tentative simulée d’écriture hors préparation', async () => {
    const parts = buildParts({
      blocks: [{ runs: [{ image: 0 }] }],
      images: [{ part: 'word/media/image1.png', bytes: png(2, 2) }],
    });
    const rels = parts.get('word/_rels/document.xml.rels')?.toString('utf8') ?? '';
    parts.set(
      'word/_rels/document.xml.rels',
      Buffer.from(
        rels.replace('Target="media/image1.png"', 'Target="../../../../evasion.png"'),
        'utf8',
      ),
    );
    await prepared(zipParts(parts), (result) => {
      expect(result.report.anomalies.map((anomaly) => anomaly.code)).toContain(
        'RELATIONSHIP_OUTSIDE_PACKAGE',
      );
      expect(readdirSync(join(result.directory, 'media'))).toEqual([]);
    });
    passed += 1;
  });

  test('Bilan : 25/25', () => {
    expect(passed).toBe(25);
  });
});

/** Profondeur maximale réelle d'un XML (calcul indépendant). */
function depthOf(xml: string): number {
  let depth = 0;
  let max = 0;
  for (const match of xml.matchAll(/<(\/?)[A-Za-z][^>]*?(\/?)>/gu)) {
    if (match[1] === '/') depth -= 1;
    else if (match[2] !== '/') {
      depth += 1;
      max = Math.max(max, depth);
    } else max = Math.max(max, depth + 1);
  }
  return max;
}

describe('CORPUS-022 — limites techniques (CRIT-202 : 21/21)', () => {
  const spec: DocSpec = {
    blocks: [
      { runs: [{ t: 'Limites fictives ' }, { image: 0 }] },
      { runs: [{ t: 'x'.repeat(3000) }] },
    ],
    images: [{ part: 'word/media/image1.png', bytes: png(40, 40, 3) }],
  };
  const parts = buildParts(spec);
  parts.set('word/media/zeros.bin', Buffer.alloc(256 * 1024, 0));
  const docx = zipParts(parts);
  const documentXml = parts.get('word/document.xml')?.toString('utf8') ?? '';
  const total = [...parts.values()].reduce((sum, data) => sum + data.length, 0);
  const zerosCompressed = (() => {
    const index = docx.indexOf(Buffer.from('word/media/zeros.bin'));
    return docx.readUInt32LE(index - 30 + 18);
  })();
  const imageBytes = parts.get('word/media/image1.png')?.length ?? 0;
  const ratio = (256 * 1024) / zerosCompressed;

  const cases: [string, (delta: -1 | 0 | 1) => ImportLimits][] = [
    ['taille du DOCX', (delta) => ({ ...DEFAULT_LIMITS, maxDocxBytes: docx.length - delta })],
    ['volume total décompressé', (delta) => ({ ...DEFAULT_LIMITS, maxTotalBytes: total - delta })],
    ['nombre d’entrées', (delta) => ({ ...DEFAULT_LIMITS, maxEntries: parts.size - delta })],
    [
      'taille d’un composant XML',
      (delta) => ({ ...DEFAULT_LIMITS, maxXmlBytes: Buffer.byteLength(documentXml) - delta }),
    ],
    [
      'profondeur XML',
      (delta) => ({ ...DEFAULT_LIMITS, maxXmlDepth: depthOf(documentXml) - delta }),
    ],
    [
      'taille d’une ressource',
      (delta) => ({ ...DEFAULT_LIMITS, maxResourceBytes: imageBytes - delta }),
    ],
    [
      'ratio de compression',
      (delta) => ({
        ...DEFAULT_LIMITS,
        ratioFloorBytes: 1024,
        maxRatio: delta === 1 ? ratio - 0.01 : delta === 0 ? ratio : ratio + 1,
      }),
    ],
  ];
  let count = 0;

  test.each(
    cases.flatMap(
      ([name, limits]) =>
        [
          [`${name} — en dessous`, limits, -1 as const],
          [`${name} — à égalité`, limits, 0 as const],
          [`${name} — au-dessus`, limits, 1 as const],
        ] as [string, (delta: -1 | 0 | 1) => ImportLimits, -1 | 0 | 1][],
    ),
  )('%s', async (_name, limits, delta) => {
    await withSandbox(async (sandbox) => {
      const path = writeDocument(sandbox, 'limites.docx', docx);
      expect(statSync(path).size).toBe(docx.length);
      const outcome = await prepare(sandbox, path, { limits: limits(delta) }).then(
        (result) => result.report.activationAllowed,
        (error: unknown) => (isImportError(error) ? error.code : error),
      );
      expect(outcome).toBe(delta === 1 ? 'LIMIT_EXCEEDED' : true);
    });
    count += 1;
  });

  test('Bilan : 21/21', () => {
    expect(count).toBe(21);
  });
});
