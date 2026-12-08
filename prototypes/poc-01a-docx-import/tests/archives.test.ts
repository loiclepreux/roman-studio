/**
 * CORPUS-019 (ZIP-001 à 015) et CORPUS-020 (XML-001 à 020) :
 * comportements attendus figés ici (CRIT-026, CRIT-027).
 * Un rejet ne laisse aucune donnée de préparation (CRIT-166).
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, test } from 'vitest';

import { buildZip } from '../../poc-05-backup/tests/zipBuilder.ts';
import { corpusMinimal } from '../fixtures/generators/corpus.ts';
import { buildParts, zipParts, type DocSpec } from '../fixtures/generators/docxSpec.ts';
import { png } from '../fixtures/generators/media.ts';
import { isImportError } from '../src/errors.ts';
import { prepare, withSandbox, writeDocument } from './helpers.ts';

type Expectation = { reject: string } | { anomaly: string; blocking?: boolean };

const results = { zip: 0, xml: 0 };

async function expectOutcome(
  content: Buffer,
  expectation: Expectation,
  name = 'document.docx',
): Promise<void> {
  await withSandbox(async (sandbox) => {
    const path = writeDocument(sandbox, name, content);
    if ('reject' in expectation) {
      const error = await prepare(sandbox, path).then(
        () => null,
        (failure: unknown) => failure,
      );
      expect(isImportError(error) ? error.code : error).toBe(expectation.reject);
      const staging = join(sandbox.runtime, 'imports');
      expect(existsSync(staging) ? readdirSync(staging) : []).toEqual([]);
    } else {
      const prepared = await prepare(sandbox, path);
      const codes = prepared.report.anomalies.map((anomaly) => anomaly.code);
      expect(codes).toContain(expectation.anomaly);
      expect(prepared.report.activationAllowed).toBe(!expectation.blocking);
    }
  });
}

function minimalParts(spec: DocSpec = corpusMinimal()): Map<string, Buffer> {
  return buildParts(spec);
}

function entries(parts: Map<string, Buffer>): { name: string; data: Buffer }[] {
  return [...parts.entries()].map(([name, data]) => ({ name, data }));
}

const ZIP_CASES: [string, () => Buffer, Expectation][] = [
  ['ZIP-001 fichier vide', () => Buffer.alloc(0), { reject: 'INVALID_ARCHIVE' }],
  [
    'ZIP-002 texte renommé',
    () => Buffer.from('Ceci est un texte fictif.\n', 'utf8'),
    { reject: 'UNSUPPORTED_FORMAT' },
  ],
  ['ZIP-003 image renommée', () => png(4, 4), { reject: 'UNSUPPORTED_FORMAT' }],
  [
    'ZIP-004 ZIP non OOXML',
    () => buildZip([{ name: 'lisezmoi.txt', data: Buffer.from('fictif') }]),
    { reject: 'INVALID_PACKAGE' },
  ],
  [
    'ZIP-005 archive tronquée',
    () => zipParts(minimalParts()).subarray(0, 300),
    { reject: 'INVALID_ARCHIVE' },
  ],
  [
    'ZIP-006 en-tête local invalide',
    () => {
      const zip = Buffer.from(zipParts(minimalParts()));
      zip.writeUInt32LE(0x12345678, 0);
      zip.write('PK\u0003\u0004', 0, 'latin1');
      zip.writeUInt16LE(0xffff, 26);
      return zip;
    },
    { reject: 'INVALID_ARCHIVE' },
  ],
  [
    'ZIP-007 répertoire central invalide',
    () => {
      const zip = Buffer.from(zipParts(minimalParts()));
      const central = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
      zip.writeUInt32LE(0xdeadbeef, central);
      return zip;
    },
    { reject: 'INVALID_ARCHIVE' },
  ],
  [
    'ZIP-008 données compressées corrompues',
    () => {
      const parts = minimalParts();
      return buildZip(
        entries(parts).map((entry) =>
          entry.name === 'word/document.xml'
            ? { ...entry, method: 8, rawCompressed: Buffer.from([0xff, 0xff, 0xff, 0x00, 0x01]) }
            : { ...entry, method: 8 },
        ),
      );
    },
    { reject: 'INVALID_ARCHIVE' },
  ],
  [
    'ZIP-009 CRC incorrect',
    () =>
      buildZip(
        entries(minimalParts()).map((entry) =>
          entry.name === 'word/document.xml' ? { ...entry, crc: 0x1234 } : entry,
        ),
      ),
    { reject: 'INVALID_ARCHIVE' },
  ],
  [
    'ZIP-010 compression non prise en charge',
    () =>
      buildZip(
        entries(minimalParts()).map((entry) =>
          entry.name === 'word/document.xml' ? { ...entry, method: 12 } : entry,
        ),
      ),
    { reject: 'INVALID_ARCHIVE' },
  ],
  [
    'ZIP-011 entrées dupliquées',
    () =>
      buildZip([
        ...entries(minimalParts()),
        { name: 'word/document.xml', data: Buffer.from('<x/>') },
      ]),
    { reject: 'INVALID_ARCHIVE' },
  ],
  [
    'ZIP-012 taille déclarée incohérente',
    () =>
      buildZip(
        entries(minimalParts()).map((entry) =>
          entry.name === 'word/document.xml'
            ? { ...entry, method: 8, declaredSize: entry.data.length + 100 }
            : entry,
        ),
      ),
    { reject: 'INVALID_ARCHIVE' },
  ],
  [
    'ZIP-013 archive ZIP chiffrée',
    () => buildZip(entries(minimalParts()).map((entry) => ({ ...entry, flags: 1 }))),
    { reject: 'ENCRYPTED' },
  ],
  [
    'ZIP-014 Word protégé par mot de passe',
    () =>
      Buffer.concat([
        Buffer.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]),
        Buffer.alloc(504),
      ]),
    { reject: 'ENCRYPTED' },
  ],
  [
    'ZIP-015 nombre excessif d’entrées',
    () =>
      buildZip([
        ...entries(minimalParts()),
        ...Array.from({ length: 10_000 }, (_, index) => ({
          name: `word/extra/p${String(index)}.xml`,
          data: Buffer.from('<x/>'),
          method: 0,
        })),
      ]),
    { reject: 'LIMIT_EXCEEDED' },
  ],
];

function withPart(name: string, content: string | Buffer | null, spec?: DocSpec): Buffer {
  const parts = minimalParts(spec);
  if (content === null) parts.delete(name);
  else parts.set(name, typeof content === 'string' ? Buffer.from(content, 'utf8') : content);
  return zipParts(parts);
}

function editPart(name: string, edit: (xml: string) => string, spec?: DocSpec): Buffer {
  const parts = minimalParts(spec);
  parts.set(name, Buffer.from(edit(parts.get(name)?.toString('utf8') ?? ''), 'utf8'));
  return zipParts(parts);
}

const withNotes: DocSpec = {
  blocks: [
    {
      runs: [
        { t: 'Texte' },
        { note: 'foot', id: 1 },
        { commentStart: 1 },
        { t: ' fictif' },
        { commentEnd: 1 },
        { commentRef: 1 },
      ],
    },
  ],
  footnotes: [{ id: 1, paras: [{ runs: [{ t: 'Note' }] }] }],
  comments: [{ id: 1, author: 'A', paras: [{ runs: [{ t: 'Commentaire' }] }] }],
  numbering: [{ id: 1, abstract: 1, levels: [{ fmt: 'bullet' }] }],
};

const XML_CASES: [string, () => Buffer, Expectation][] = [
  [
    'XML-001 types de contenus absents',
    () => withPart('[Content_Types].xml', null),
    { reject: 'INVALID_PACKAGE' },
  ],
  [
    'XML-002 relations principales absentes',
    () => withPart('_rels/.rels', null),
    { reject: 'INVALID_PACKAGE' },
  ],
  [
    'XML-003 document principal absent',
    () => withPart('word/document.xml', null),
    { reject: 'INVALID_PACKAGE' },
  ],
  [
    'XML-004 document principal mal formé',
    () => editPart('word/document.xml', (xml) => xml.replace('</w:body>', '</w:corps>')),
    { reject: 'INVALID_XML' },
  ],
  [
    'XML-005 styles invalides',
    () => editPart('word/styles.xml', (xml) => xml.replace('</w:styles>', '')),
    { reject: 'INVALID_XML' },
  ],
  [
    'XML-006 numérotation invalide',
    () => editPart('word/numbering.xml', (xml) => xml.replace('<w:num ', '<w:num <'), withNotes),
    { reject: 'INVALID_XML' },
  ],
  [
    'XML-007 commentaires invalides',
    () =>
      editPart(
        'word/comments.xml',
        (xml) => xml.replace('</w:comments>', '</w:commentaires>'),
        withNotes,
      ),
    { reject: 'INVALID_XML' },
  ],
  [
    'XML-008 notes invalides',
    () =>
      editPart(
        'word/footnotes.xml',
        (xml) => xml.replace('<w:footnote w:id="1">', '<w:footnote w:id="1"'),
        withNotes,
      ),
    { reject: 'INVALID_XML' },
  ],
  [
    'XML-009 espace de noms incorrect',
    () =>
      editPart('word/document.xml', (xml) =>
        xml.replace(
          '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"',
          '<w:document xmlns:w="urn:fictif:autre"',
        ),
      ),
    { reject: 'INVALID_PACKAGE' },
  ],
  [
    'XML-010 identifiant de relation dupliqué',
    () => editPart('word/_rels/document.xml.rels', (xml) => xml.replace('Id="rId2"', 'Id="rId1"')),
    { reject: 'INVALID_PACKAGE' },
  ],
  [
    'XML-011 cible interne manquante',
    () => withPart('word/settings.xml', null),
    { anomaly: 'RELATIONSHIP_TARGET_MISSING' },
  ],
  [
    'XML-012 image manquante',
    () =>
      zipParts(
        buildParts({
          blocks: [{ runs: [{ t: 'Image : ' }, { image: 0 }] }],
          images: [{ part: 'word/media/image1.png', bytes: png(2, 2), omitPart: true }],
        }),
      ),
    { anomaly: 'IMAGE_MISSING' },
  ],
  [
    'XML-013 style manquant',
    () => zipParts(buildParts({ blocks: [{ style: 'StyleInconnu', runs: [{ t: 'Texte' }] }] })),
    { anomaly: 'STYLE_MISSING' },
  ],
  [
    'XML-014 note manquante',
    () =>
      zipParts(
        buildParts({
          blocks: [{ runs: [{ t: 'Texte' }, { note: 'foot', id: 9 }] }],
          footnotes: [{ id: 1, paras: [{ runs: [{ t: 'Note' }] }] }],
        }),
      ),
    { anomaly: 'NOTE_MISSING' },
  ],
  [
    'XML-015 commentaire manquant',
    () =>
      zipParts(
        buildParts({
          blocks: [{ runs: [{ t: 'Texte' }, { commentRef: 7 }] }],
          comments: [{ id: 1, author: 'A', paras: [{ runs: [{ t: 'C' }] }] }],
        }),
      ),
    { anomaly: 'COMMENT_MISSING' },
  ],
  [
    'XML-016 identifiant documentaire incohérent',
    () =>
      editPart(
        'word/footnotes.xml',
        (xml) =>
          xml.replace(
            '</w:footnotes>',
            '<w:footnote w:id="1"><w:p><w:r><w:t>Doublon</w:t></w:r></w:p></w:footnote></w:footnotes>',
          ),
        withNotes,
      ),
    { anomaly: 'NOTE_ID_DUPLICATED', blocking: true },
  ],
  [
    'XML-017 encodage invalide',
    () => {
      const parts = minimalParts();
      const xml = parts.get('word/document.xml') ?? Buffer.alloc(0);
      const index = xml.indexOf(Buffer.from('<w:t'));
      parts.set(
        'word/document.xml',
        Buffer.concat([xml.subarray(0, index), Buffer.from([0xc3, 0x28]), xml.subarray(index)]),
      );
      return zipParts(parts);
    },
    { reject: 'INVALID_XML' },
  ],
  [
    'XML-018 caractère interdit',
    () =>
      editPart('word/document.xml', (xml) =>
        xml.replace('<w:t xml:space="preserve">', '<w:t xml:space="preserve">\u0001'),
      ),
    { reject: 'INVALID_XML' },
  ],
  [
    'XML-019 structure de tableau incohérente',
    () =>
      zipParts(
        buildParts({
          blocks: [
            {
              table: true,
              grid: 3,
              rows: [
                {
                  cells: [
                    { content: [{ runs: [{ t: 'A' }] }] },
                    { content: [{ runs: [{ t: 'B' }] }] },
                  ],
                },
              ],
            },
          ],
        }),
      ),
    { anomaly: 'TABLE_STRUCTURE_INCONSISTENT' },
  ],
  [
    'XML-020 héritage cyclique des styles',
    () =>
      zipParts(
        buildParts({
          blocks: [{ style: 'A', runs: [{ t: 'Texte' }] }],
          styles: [
            { id: 'A', name: 'Style A', type: 'paragraph', basedOn: 'B' },
            { id: 'B', name: 'Style B', type: 'paragraph', basedOn: 'A' },
          ],
        }),
      ),
    { anomaly: 'STYLE_INHERITANCE_CYCLE' },
  ],
];

describe('CORPUS-019 — archives ZIP invalides (CRIT-026 : 15/15)', () => {
  test.each(ZIP_CASES)('%s', async (_name, build, expectation) => {
    await expectOutcome(build(), expectation);
    results.zip += 1;
  });
});

describe('CORPUS-020 — composants XML invalides (CRIT-027 : 20/20)', () => {
  test.each(XML_CASES)('%s', async (_name, build, expectation) => {
    await expectOutcome(build(), expectation);
    results.xml += 1;
  });

  test('Bilan : 15/15 et 20/20', () => {
    expect(results).toEqual({ zip: 15, xml: 20 });
  });
});
