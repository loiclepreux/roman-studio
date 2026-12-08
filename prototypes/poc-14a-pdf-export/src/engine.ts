/**
 * Chaîne de génération (§ 14.2, étapes 3, 6 et 7) : modèle intermédiaire,
 * HTML et CSS, rendu Chromium isolé, puis réécriture des métadonnées
 * (liste blanche : titre, auteur autorisé, langue, informations de
 * génération). Aucune ressource n'est lue ici : les images viennent de
 * l'analyse.
 */
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

import { PDFDocument, PDFName } from 'pdf-lib';

import type { ValidatedSource } from '../../poc-01b-docx-export/src/source.ts';
import type { PreparedImage } from './analyze.ts';
import type { ExportLimits, ExportProfile } from './config.ts';
import { ExportError } from './errors.ts';
import type { FontCatalog } from './fonts.ts';
import { buildHtml, type HtmlImage } from './html.ts';
import { buildModel } from './model.ts';
import { renderPdf, type RenderReport } from './render.ts';

export const GENERATOR = {
  creator: 'Roman Studio — POC-14A (profil PDF-A5-SIMPLE-V1)',
  producer: 'Chromium (Electron 45.6.1) ; pdf-lib 1.17.1',
} as const;

export function metadataTitle(source: ValidatedSource, profile: ExportProfile): string {
  const title = (profile.title ?? '').trim() || source.document.title;
  return title.length > 250 ? `${title.slice(0, 249)}…` : title;
}

export interface GenerateInput {
  source: ValidatedSource;
  profile: ExportProfile;
  images: ReadonlyMap<string, PreparedImage>;
  fonts: FontCatalog;
  limits: ExportLimits;
  /** Dossier de travail privé de l'exportation (HTML, tâche, PDF brut). */
  workDirectory: string;
  signal?: AbortSignal | undefined;
  onPhase?: (phase: 'html' | 'render' | 'metadata') => void;
  fault?: 'html' | 'render-crash' | 'pdf-corrupt' | undefined;
}

export interface Generated {
  bytes: Buffer;
  render: RenderReport;
  htmlBytes: number;
  pages: number;
}

export async function generatePdf(input: GenerateInput): Promise<Generated> {
  const { source, profile } = input;
  input.onPhase?.('html');
  if (input.fault === 'html')
    throw new ExportError('HTML_FAILED', 'Construction HTML impossible (panne simulée).');
  const units = buildModel({
    source,
    profile,
    images: new Map(
      [...input.images].map(([id, image]) => [id, { width: image.width, height: image.height }]),
    ),
  });
  const htmlImages = new Map<string, HtmlImage>(
    [...input.images].map(([id, image]) => [
      id,
      { mime: image.format === 'png' ? 'image/png' : 'image/jpeg', bytes: image.bytes },
    ]),
  );
  const title = metadataTitle(source, profile);
  const html = buildHtml({ units, profile, title, fonts: input.fonts, images: htmlImages });
  const htmlBytes = Buffer.byteLength(html, 'utf8');
  if (htmlBytes > input.limits.maxHtmlBytes)
    throw new ExportError('LIMIT_EXCEEDED', 'Document HTML intermédiaire trop volumineux.', {
      details: ['LIM-HTML'],
    });
  const htmlPath = join(input.workDirectory, 'document.html');
  const rawPath = join(input.workDirectory, 'rendu.pdf');
  await writeFile(htmlPath, html, 'utf8');

  input.onPhase?.('render');
  const render = await renderPdf({
    html: htmlPath,
    output: rawPath,
    jobFile: join(input.workDirectory, 'tache.json'),
    signal: input.signal,
    fault: input.fault === 'render-crash' ? 'crash' : undefined,
  });
  const rendered = await readFile(rawPath);
  // ERR-006 : PDF brut illisible (panne simulée : fichier tronqué).
  const raw =
    input.fault === 'pdf-corrupt'
      ? rendered.subarray(0, Math.floor(rendered.length / 3))
      : rendered;
  if (raw.length > input.limits.maxPdfBytes)
    throw new ExportError('LIMIT_EXCEEDED', 'PDF trop volumineux.', { details: ['LIM-PDF'] });

  input.onPhase?.('metadata');
  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(raw, { updateMetadata: false, throwOnInvalidObject: true });
  } catch (error) {
    throw new ExportError('GENERATION_FAILED', 'PDF produit illisible.', {
      cause: error,
      details: ['ERR-006'],
    });
  }
  if (pdf.getPageCount() > input.limits.maxPages)
    throw new ExportError('LIMIT_EXCEEDED', 'Nombre de pages excessif.', {
      details: ['LIM-PAGES'],
    });
  // Liste blanche : toute entrée d'information existante est remplacée.
  const info = pdf.context.lookup(pdf.context.trailerInfo.Info);
  if (info && 'keys' in info && typeof info.keys === 'function')
    for (const key of (info as { keys(): PDFName[] }).keys())
      (info as unknown as { delete(key: PDFName): void }).delete(key);
  pdf.setTitle(title, { showInWindowTitleBar: true });
  if (profile.includeAuthor && profile.author && profile.author.trim() !== '')
    pdf.setAuthor(profile.author.trim().slice(0, 250));
  pdf.setLanguage(profile.language);
  pdf.setCreator(GENERATOR.creator);
  pdf.setProducer(GENERATOR.producer);
  const now = new Date();
  pdf.setCreationDate(now);
  pdf.setModificationDate(now);
  pdf.catalog.delete(PDFName.of('Metadata'));
  const bytes = Buffer.from(
    await pdf.save({
      useObjectStreams: false,
      addDefaultPage: false,
      updateFieldAppearances: false,
    }),
  );
  if (bytes.length > input.limits.maxPdfBytes)
    throw new ExportError('LIMIT_EXCEEDED', 'PDF trop volumineux.', { details: ['LIM-PDF'] });
  return { bytes, render, htmlBytes, pages: pdf.getPageCount() };
}
