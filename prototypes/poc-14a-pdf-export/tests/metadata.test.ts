/**
 * MET-001 à MET-010 : métadonnées PDF (ORA-013). Dictionnaire Info
 * réécrit (liste autorisée), XMP supprimé, langue du catalogue ;
 * aucune donnée interne du projet. Contrôles directs avec pdf-lib et
 * mutations soumises au validateur.
 */
import { PDFDict, PDFDocument, PDFHexString, PDFName, PDFString } from 'pdf-lib';
import { describe, expect, it } from 'vitest';

import { single, type NativeDocument } from '../fixtures/generators/pdf.ts';
import type { ProfileInput } from '../src/config.ts';
import { codesOf, expectConform, mutateAndValidate, VARIANT_TIMEOUT } from './variants.ts';

const text = (value: unknown): string | undefined =>
  value instanceof PDFString || value instanceof PDFHexString ? value.decodeText() : undefined;

async function info(bytes: Uint8Array): Promise<{
  values: Record<string, string | undefined>;
  keys: string[];
  lang?: string | undefined;
  xmp: boolean;
}> {
  const pdf = await PDFDocument.load(bytes, { updateMetadata: false });
  const dict = infoDict(pdf);
  const keys = dict.keys().map((key) => key.asString().slice(1));
  const values: Record<string, string | undefined> = {};
  for (const key of keys) values[key] = text(dict.get(PDFName.of(key)));
  return {
    values,
    keys,
    lang: text(pdf.catalog.get(PDFName.of('Lang'))),
    xmp: pdf.catalog.has(PDFName.of('Metadata')),
  };
}

/** Dictionnaire Info du PDF (l'accesseur de pdf-lib est privé). */
const infoDict = (pdf: PDFDocument): PDFDict =>
  pdf.context.lookup(pdf.context.trailerInfo.Info, PDFDict);

const doc = (title = 'Roman fictif'): NativeDocument =>
  single('MET', (b) => void b.paragraph(b.text.words(20)), { title });

const CASES: [
  string,
  string,
  ProfileInput,
  NativeDocument,
  (meta: Awaited<ReturnType<typeof info>>, codes: string[]) => void,
][] = [
  [
    'MET-001',
    'titre autorisé',
    { title: 'Titre autorisé fictif' },
    doc(),
    (meta) => expect(meta.values['Title']).toBe('Titre autorisé fictif'),
  ],
  [
    'MET-002',
    'auteur autorisé',
    { author: 'Autrice Fictive', includeAuthor: true },
    doc(),
    (meta) => expect(meta.values['Author']).toBe('Autrice Fictive'),
  ],
  [
    'MET-003',
    'auteur non autorisé',
    { author: 'Autrice Fictive', includeAuthor: false },
    doc(),
    (meta, codes) => {
      expect(meta.keys).not.toContain('Author');
      expect(codes).toContain('AUTHOR_EXCLUDED');
    },
  ],
  ['MET-004', 'langue française', {}, doc(), (meta) => expect(meta.lang).toBe('fr-FR')],
  [
    'MET-005',
    'informations de génération',
    {},
    doc(),
    (meta) => {
      expect(meta.values['Producer']).toMatch(/Chromium.*pdf-lib/u);
      expect(meta.values['Creator']).toMatch(/Roman Studio/u);
      expect(meta.keys).toEqual(expect.arrayContaining(['CreationDate', 'ModDate']));
    },
  ],
  [
    'MET-006',
    'titre avec caractères Unicode',
    { title: 'Œuvre « été » — 𝄞 et שלום' },
    doc(),
    (meta) => expect(meta.values['Title']).toBe('Œuvre « été » — 𝄞 et שלום'),
  ],
  [
    'MET-007',
    'métadonnée vide',
    { title: '   ', author: '', includeAuthor: true },
    doc('Titre de la source'),
    (meta) => {
      // Titre du profil vide : titre de la source ; auteur vide : clé absente.
      expect(meta.values['Title']).toBe('Titre de la source');
      expect(meta.keys).not.toContain('Author');
    },
  ],
  [
    'MET-008',
    'métadonnée excessivement longue (tronquée et déclarée)',
    { title: 'Long '.repeat(100).trim() },
    doc(),
    (meta, codes) => {
      expect(meta.values['Title']?.length).toBe(250);
      expect(meta.values['Title']?.endsWith('…')).toBe(true);
      expect(codes).toContain('METADATA_TRUNCATED');
    },
  ],
];

describe('Métadonnées', () => {
  for (const [rule, label, profile, document, check] of CASES) {
    it(
      `${rule} : ${label}`,
      async () => {
        const result = await expectConform(document, profile);
        const meta = await info(result.bytes);
        expect(meta.xmp).toBe(false);
        check(meta, codesOf(result));
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'MET-009 : aucune métadonnée privée du projet (identifiants, chemins)',
    async () => {
      const document = doc();
      const result = await expectConform(document, { title: 'Titre public' });
      const raw = Buffer.from(result.bytes).toString('latin1');
      for (const secret of [
        document.source.projectId,
        document.source.manuscriptId,
        document.source.revision.id,
        ...document.source.blocks.map((block) => block.id),
      ])
        expect(raw.includes(secret), 'identifiant interne').toBe(false);
      expect(raw).not.toMatch(/rs-poc14a-|\/tmp\/|[A-Z]:\\\\/u);
      const meta = await info(result.bytes);
      expect(meta.keys.sort()).toEqual(['CreationDate', 'Creator', 'ModDate', 'Producer', 'Title']);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'MET-010 : contrôle des métadonnées finales (clé interdite et XMP ajoutés détectés)',
    async () => {
      const validation = await mutateAndValidate(doc(), (pdf) => {
        infoDict(pdf).set(PDFName.of('Keywords'), PDFString.of('projet interne'));
        pdf.catalog.set(
          PDFName.of('Metadata'),
          pdf.context.register(pdf.context.stream('<x:xmpmeta/>')),
        );
      });
      expect(validation.valid).toBe(false);
      expect(validation.findings.map((finding) => finding.code)).toEqual(
        expect.arrayContaining(['MET-FORBIDDEN', 'MET-XMP']),
      );
    },
    VARIANT_TIMEOUT,
  );
});
