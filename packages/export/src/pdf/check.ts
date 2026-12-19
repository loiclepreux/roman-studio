// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- déclaration locale d'un module sans types, utile aussi aux projets qui importent ce fichier
/// <reference path="./pdfjs-worker.d.ts" />
/**
 * Validateur indépendant du PDF (L09.02, repris du POC-14A ; REQ-FUN-064.04).
 *
 * Le PDF produit par Chromium est relu par pdf.js, dans un processus
 * isolé (sans réseau ni disque) : aucun code commun avec le moteur de
 * rendu. Sont vérifiés :
 * - le format A4 de chaque page, sans rotation ;
 * - le texte, dans l'ordre, comparé au texte attendu d'après le roman
 *   (espaces et retours à la ligne ignorés : la mise en page les choisit) ;
 * - les numéros de page, continus ;
 * - les polices : toutes incorporées, toutes Noto Serif (aucune police de
 *   secours du système) ;
 * - aucun JavaScript, aucune action automatique, aucune pièce jointe,
 *   aucune annotation (lien, formulaire) ;
 * - les métadonnées : le titre, ni auteur ni chemin.
 *
 * La structure (actions, pièces jointes, formulaires) est relue une
 * seconde fois par pdf-lib, objet par objet, flux d'objets compris.
 *
 * Écarts rendus en codes, jamais avec le texte. Le contrôle par rendu en
 * image du POC n'est pas repris (module natif ; décision L09.02).
 */
import './polyfill.ts';
import * as pdfjsWorker from 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import { getDocument, OPS } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { PDFArray, PDFDict, PDFDocument, PDFName, PDFRawStream } from 'pdf-lib';

import { comparable } from './expected.ts';

// Traitement dans ce processus, sans thread ni fichier séparé.
(globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = pdfjsWorker;

/** A4 en points, tolérance d'un point. */
const A4 = { width: 595.28, height: 841.89, tolerance: 1 };
/** Marge basse (25 mm) en points : en dessous, le pied de page. */
const BOTTOM_MARGIN_PT = (25 / 25.4) * 72;

export interface PdfExpectation {
  readonly title: string;
  readonly texts: readonly string[];
  readonly pageNumbers: boolean;
}

export interface PdfCheck {
  readonly problems: string[];
  readonly pages: number;
}

const PATH_LIKE = /[A-Za-z]:\\|\\\\|\/(?:home|Users|tmp|var)\//u;

function strings(value: unknown, out: string[] = []): string[] {
  if (typeof value === 'string') out.push(value);
  else if (Array.isArray(value)) for (const item of value) strings(item, out);
  else if (value !== null && typeof value === 'object') {
    for (const item of Object.values(value)) strings(item, out);
  }
  return out;
}

/** Actions qui exécutent, ouvrent ou envoient quelque chose. */
const ACTIVE_ACTIONS = new Set([
  'JavaScript',
  'Launch',
  'URI',
  'SubmitForm',
  'ImportData',
  'GoToR',
  'GoToE',
  'RichMediaExecute',
  'Rendition',
  'Sound',
  'Movie',
]);

/** Seconde lecture de la structure, objet par objet (pdf-lib). */
export async function structureProblems(bytes: Uint8Array): Promise<string[]> {
  let document: PDFDocument;

  try {
    document = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch {
    return ['PDF_UNREADABLE'];
  }

  const problems = new Set<string>();
  const catalog = document.catalog;

  for (const key of ['OpenAction', 'AA', 'AcroForm', 'URI']) {
    if (catalog.has(PDFName.of(key))) problems.add('ACTIVE_CONTENT');
  }

  const names = catalog.lookupMaybe(PDFName.of('Names'), PDFDict);

  if (names?.has(PDFName.of('JavaScript')) === true) problems.add('ACTIVE_CONTENT');
  if (names?.has(PDFName.of('EmbeddedFiles')) === true) problems.add('ATTACHMENT');

  for (const page of document.getPages()) {
    if (page.node.has(PDFName.of('AA'))) problems.add('ACTIVE_CONTENT');
    const annotations = page.node.lookupMaybe(PDFName.of('Annots'), PDFArray);
    if (annotations !== undefined && annotations.size() > 0) problems.add('ANNOTATION');
  }

  for (const [, object] of document.context.enumerateIndirectObjects()) {
    const dict =
      object instanceof PDFDict ? object : object instanceof PDFRawStream ? object.dict : undefined;
    if (dict === undefined) continue;

    const action = dict.lookupMaybe(PDFName.of('S'), PDFName)?.decodeText();
    const type = dict.lookupMaybe(PDFName.of('Type'), PDFName)?.decodeText();

    if ((action !== undefined && ACTIVE_ACTIONS.has(action)) || dict.has(PDFName.of('JS'))) {
      problems.add('ACTIVE_CONTENT');
    }
    if (type === 'EmbeddedFile' || type === 'Filespec') problems.add('ATTACHMENT');
  }

  return [...problems];
}

export async function checkPdf(bytes: Uint8Array, expected: PdfExpectation): Promise<PdfCheck> {
  const problems = new Set<string>();
  let document;

  try {
    document = await getDocument({
      data: new Uint8Array(bytes),
      isEvalSupported: false,
      disableFontFace: true,
      useSystemFonts: false,
      stopAtErrors: true,
      verbosity: 0,
    }).promise;
  } catch {
    return { problems: ['PDF_UNREADABLE'], pages: 0 };
  }

  for (const problem of await structureProblems(bytes)) problems.add(problem);

  try {
    if (document.numPages < 1) problems.add('NO_PAGE');

    // Contenu actif et pièces jointes.
    if ((await document.getJSActions()) !== null) problems.add('ACTIVE_CONTENT');
    if ((await document.getOpenAction()) !== null) problems.add('ACTIVE_CONTENT');
    if ((await document.getAttachments()) !== null) problems.add('ATTACHMENT');
    if (document.isPureXfa) problems.add('ACTIVE_CONTENT');

    // Métadonnées : le titre, ni auteur ni chemin.
    const metadata = await document.getMetadata();
    const info = metadata.info as Record<string, unknown>;

    if (info['Title'] !== expected.title) problems.add('TITLE_MISMATCH');
    if (typeof info['Author'] === 'string' && info['Author'] !== '') {
      problems.add('PRIVATE_METADATA');
    }
    if (
      strings(info).some((value) => PATH_LIKE.test(value)) ||
      PATH_LIKE.test(metadata.metadata?.getRaw?.() ?? '') ||
      /<dc:creator>\s*<rdf:Seq>\s*<rdf:li[^>]*>[^<]/u.test(metadata.metadata?.getRaw?.() ?? '')
    ) {
      problems.add('PRIVATE_METADATA');
    }

    let body = '';

    for (let number = 1; number <= document.numPages; number += 1) {
      const page = await document.getPage(number);
      const [x0, y0, x1, y1] = page.view as [number, number, number, number];

      if (
        Math.abs(x1 - x0 - A4.width) > A4.tolerance ||
        Math.abs(y1 - y0 - A4.height) > A4.tolerance ||
        page.rotate !== 0
      ) {
        problems.add('PAGE_FORMAT');
      }

      if ((await page.getAnnotations()).length > 0) problems.add('ANNOTATION');

      const content = await page.getTextContent({ disableNormalization: true });
      let footer = '';

      for (const item of content.items) {
        if (!('str' in item)) continue;
        const y = (item.transform as number[])[5] ?? 0;

        if (y < BOTTOM_MARGIN_PT) footer += item.str;
        else body += item.str;
      }

      const expectedFooter = expected.pageNumbers ? String(number) : '';
      if (comparable(footer) !== expectedFooter) problems.add('PAGE_NUMBERS');

      // Polices : toutes incorporées, toutes Noto Serif.
      const operators = await page.getOperatorList();

      for (let index = 0; index < operators.fnArray.length; index += 1) {
        if (operators.fnArray[index] !== OPS.setFont) continue;

        const reference = (operators.argsArray[index] as unknown[])[0];
        const font = page.commonObjs.has(String(reference))
          ? (page.commonObjs.get(String(reference)) as { name?: string; missingFile?: boolean })
          : undefined;

        if (font === undefined || font.missingFile === true) problems.add('FONT_NOT_EMBEDDED');
        else if (!/NotoSerif/u.test(font.name ?? '')) problems.add('FONT_SUBSTITUTED');
      }

      page.cleanup();
    }

    const expectedBody = comparable(expected.texts.join(''));
    const actualBody = comparable(body);

    if (expectedBody !== actualBody) {
      let index = 0;
      while (index < expectedBody.length && expectedBody[index] === actualBody[index]) index += 1;
      problems.add(`TEXT_MISMATCH:${String(index)}`);
    }

    return { problems: [...problems], pages: document.numPages };
  } finally {
    await document.destroy();
  }
}
