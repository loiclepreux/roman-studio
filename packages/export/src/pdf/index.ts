/**
 * Exportation PDF (L09.02) pour le processus principal : police, document
 * HTML et texte attendu. La relecture par pdf.js (`./pdf-check`) ne tourne
 * que dans le processus isolé.
 */
export { comparable, expectedPdf, type ExpectedPdf } from './expected.ts';
export {
  fontPackageDirectory,
  fontPackageFiles,
  loadPdfFonts,
  PDF_FONT_FAMILY,
  type PdfFontFace,
  type PdfFonts,
} from './fonts.ts';
export { buildPdfHtml, escapeHtml, PDF_MARGIN_MM, type PdfHtmlInput } from './html.ts';
export { ENDNOTES_TITLE, listMarker, NOTES_TITLE, noteNumber } from './layout.ts';
