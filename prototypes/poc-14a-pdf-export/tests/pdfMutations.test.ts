/**
 * PDF-001 à PDF-020 : le validateur indépendant (ORA-014, ORA-015)
 * refuse tout PDF altéré. Chaque variante part d'un PDF produit et
 * validé, applique une altération ciblée (octets bruts ou objets
 * pdf-lib) et exige le refus avec le code attendu.
 */
import { inflateSync, deflateSync } from 'node:zlib';

import {
  degrees,
  PDFArray,
  PDFDict,
  PDFName,
  PDFNumber,
  PDFRawStream,
  rgb,
  StandardFonts,
  type PDFDocument,
} from 'pdf-lib';
import { describe, expect, it } from 'vitest';

import { prose, single, type NativeDocument } from '../fixtures/generators/pdf.ts';
import {
  damageAndValidate,
  duplicateContent,
  mutateAndValidate,
  VARIANT_TIMEOUT,
} from './variants.ts';

const multipage = (): NativeDocument => single('PDF', (b) => void prose(b, 900, 60));

/** Encadre le contenu de la page 1 par un préfixe d'opérateurs. */
function prefixContent(pdf: PDFDocument, operators: string): void {
  const page = pdf.getPage(0);
  const contents = page.node.get(PDFName.of('Contents'));
  const refs = contents instanceof PDFArray ? contents.asArray() : [contents];
  const open = pdf.context.register(pdf.context.stream(`q ${operators}\n`));
  const close = pdf.context.register(pdf.context.stream('\nQ\n'));
  page.node.set(PDFName.of('Contents'), pdf.context.obj([open, ...refs, close]));
}

function fontDictionaries(pdf: PDFDocument): PDFDict[] {
  const fonts: PDFDict[] = [];
  for (const [, object] of pdf.context.enumerateIndirectObjects())
    if (object instanceof PDFDict && object.get(PDFName.of('Type'))?.toString() === '/Font')
      fonts.push(object);
  return fonts;
}

/** Remplace dans les tables ToUnicode la cible du premier « e » (U+0065) par « f » (U+0066). */
function corruptToUnicode(pdf: PDFDocument): void {
  for (const font of fontDictionaries(pdf)) {
    const reference = font.get(PDFName.of('ToUnicode'));
    const stream = reference ? pdf.context.lookup(reference) : undefined;
    if (!(stream instanceof PDFRawStream)) continue;
    const text = inflateSync(Buffer.from(stream.contents)).toString('latin1');
    const changed = text.replace(/<0065>/giu, '<0066>');
    if (changed === text) continue;
    const replacement = pdf.context.flateStream(Buffer.from(changed, 'latin1'));
    if (reference) pdf.context.assign(reference as never, replacement);
  }
  void deflateSync;
}

const CASES: [
  string,
  string,
  () => NativeDocument,
  ((bytes: Buffer) => Buffer) | null,
  ((pdf: PDFDocument) => void | Promise<void>) | null,
  string[],
][] = [
  [
    'PDF-001',
    'PDF tronqué',
    multipage,
    (bytes) => bytes.subarray(0, Math.floor(bytes.length * 0.7)),
    null,
    ['PDF-001'],
  ],
  [
    'PDF-002',
    'texte masqué (blanc sur blanc)',
    multipage,
    null,
    async (pdf) => {
      const font = await pdf.embedFont(StandardFonts.Helvetica);
      pdf
        .getPage(0)
        .drawText('Texte cache', { x: 80, y: 300, size: 11, font, color: rgb(1, 1, 1) });
    },
    ['PDF-002'],
  ],
  [
    'PDF-003',
    'signature PDF absente',
    multipage,
    (bytes) => Buffer.concat([Buffer.from('%XYZ-'), bytes.subarray(5)]),
    null,
    ['PDF-003'],
  ],
  ['PDF-004', 'fichier vide', multipage, () => Buffer.alloc(0), null, ['PDF-004']],
  [
    'PDF-005',
    'fichier non PDF',
    multipage,
    () => Buffer.from('Ceci est un texte fictif, pas un PDF.\n'),
    null,
    ['PDF-005'],
  ],
  [
    'PDF-006',
    'table de références invalide',
    multipage,
    (bytes) => {
      const text = bytes.toString('latin1');
      const at = text.lastIndexOf('startxref');
      return Buffer.from(
        text.slice(0, at) + text.slice(at).replace(/startxref\s+\d+/u, 'startxref\n999999999'),
        'latin1',
      );
    },
    null,
    ['PDF-006'],
  ],
  [
    'PDF-007',
    'objet PDF invalide',
    multipage,
    (bytes) => {
      const text = bytes.toString('latin1');
      const at = text.indexOf(' 0 obj', Math.floor(text.length / 3));
      return Buffer.from(`${text.slice(0, at)} 0 obx${text.slice(at + 6)}`, 'latin1');
    },
    null,
    ['PDF-007'],
  ],
  [
    'PDF-008',
    'flux PDF corrompu',
    multipage,
    (bytes) => {
      const copy = Buffer.from(bytes);
      const text = copy.toString('latin1');
      let at = text.indexOf('stream\n');
      // Premier flux de contenu de page : on altère ses octets compressés.
      while (at >= 0 && !text.slice(Math.max(0, at - 200), at).includes('/Filter /FlateDecode'))
        at = text.indexOf('stream\n', at + 7);
      for (let index = at + 12; index < at + 60 && index < copy.length; index += 1)
        copy[index] = 0x00;
      return copy;
    },
    null,
    ['PDF-008'],
  ],
  [
    'PDF-009',
    'arbre de pages incohérent',
    multipage,
    null,
    (pdf) => void pdf.catalog.Pages().set(PDFName.of('Count'), PDFNumber.of(17)),
    ['PDF-009'],
  ],
  [
    'PDF-010',
    'PDF sans page',
    multipage,
    null,
    (pdf) => {
      while (pdf.getPageCount() > 0) pdf.removePage(0);
    },
    ['PDF-010'],
  ],
  [
    'PDF-011',
    'dimensions de page incorrectes (A4)',
    multipage,
    null,
    (pdf) => void pdf.getPage(0).setSize(595.28, 841.89),
    ['PDF-011'],
  ],
  [
    'PDF-012',
    'orientation incorrecte (rotation de 90°)',
    multipage,
    null,
    (pdf) => void pdf.getPage(0).setRotation(degrees(90)),
    ['PDF-012'],
  ],
  [
    'PDF-013',
    'texte obligatoire manquant (contenu d’une page vidé)',
    multipage,
    null,
    (pdf) =>
      void pdf
        .getPage(1)
        .node.set(PDFName.of('Contents'), pdf.context.register(pdf.context.stream(''))),
    ['PDF-013'],
  ],
  [
    'PDF-014',
    'texte obligatoire dupliqué (page recopiée)',
    multipage,
    null,
    async (pdf) => {
      const [copy] = await pdf.copyPages(pdf, [0]);
      if (copy) pdf.insertPage(1, copy);
    },
    ['PDF-014'],
  ],
  [
    'PDF-015',
    'ordre documentaire incorrect (pages permutées)',
    multipage,
    null,
    async (pdf) => {
      const [copy] = await pdf.copyPages(pdf, [0]);
      pdf.removePage(0);
      if (copy) pdf.insertPage(1, copy);
    },
    ['PDF-015'],
  ],
  [
    'PDF-016',
    'correspondance Unicode incorrecte (ToUnicode altérée)',
    multipage,
    null,
    corruptToUnicode,
    ['PDF-016'],
  ],
  [
    'PDF-017',
    'police obligatoire non incorporée',
    multipage,
    null,
    (pdf) => {
      for (const [, object] of pdf.context.enumerateIndirectObjects())
        if (
          object instanceof PDFDict &&
          object.get(PDFName.of('Type'))?.toString() === '/FontDescriptor'
        )
          for (const key of ['FontFile', 'FontFile2', 'FontFile3']) object.delete(PDFName.of(key));
    },
    ['PDF-017'],
  ],
  [
    'PDF-018',
    'contenu visible tronqué (découpe)',
    multipage,
    null,
    (pdf) => prefixContent(pdf, '0 0 200 300 re W n'),
    ['PDF-018'],
  ],
  [
    'PDF-019',
    'contenu hors zone autorisée (décalé de 150 pt)',
    multipage,
    null,
    (pdf) => prefixContent(pdf, '1 0 0 1 0 -150 cm'),
    ['PDF-019'],
  ],
  [
    'PDF-020',
    'PDF nécessitant une réparation (décalages de la table de références faussés)',
    multipage,
    (bytes) => {
      const text = bytes.toString('latin1');
      const header = text.indexOf('\n') + 1;
      return Buffer.from(
        `${text.slice(0, header)}%${' '.repeat(40)}\n${text.slice(header)}`,
        'latin1',
      );
    },
    null,
    ['PDF-020'],
  ],
];

describe('Validation indépendante du PDF', () => {
  for (const [rule, label, make, raw, mutate, codes] of CASES) {
    it(
      `${rule} : ${label}`,
      async () => {
        const validation = raw
          ? await damageAndValidate(make(), raw)
          : await mutateAndValidate(make(), mutate ?? (() => undefined));
        expect(validation.valid).toBe(false);
        expect(
          validation.findings.map((finding) => finding.code),
          JSON.stringify(validation.findings.slice(0, 4)),
        ).toEqual(expect.arrayContaining(codes));
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'témoin : contenu dupliqué superposé exactement (même position) détecté',
    async () => {
      const validation = await mutateAndValidate(multipage(), (pdf) =>
        duplicateContent(pdf, 0, 0, 0),
      );
      expect(validation.valid).toBe(false);
    },
    VARIANT_TIMEOUT,
  );
});
