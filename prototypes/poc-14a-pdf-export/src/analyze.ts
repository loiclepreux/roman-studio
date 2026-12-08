/**
 * Analyse préalable de compatibilité (EXP-PDF-107 à 116) : inventaire
 * N1–N4, limitations localisées, ressources contrôlées, couverture des
 * glyphes, jeton de confirmation. Aucune écriture.
 */
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

import { z } from 'zod';

import { blockPlainText, type BlockNode } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import {
  dimensions,
  sniffFormat,
  type ResourceFormat,
} from '../../poc-01a-docx-import/src/resources.ts';
import {
  forbiddenXmlCharacters,
  intact,
  stripImageMetadata,
} from '../../poc-01b-docx-export/src/analyze.ts';
import { assetIdOf, type ValidatedSource } from '../../poc-01b-docx-export/src/source.ts';
import {
  compatibleTextColor,
  PROFILE_ID,
  REPORT_SCHEMA_VERSION,
  type ExportLimits,
  type ExportProfile,
} from './config.ts';
import { ExportError } from './errors.ts';
import { loadFontCatalog, type FontCatalog } from './fonts.ts';
import { buildModel } from './model.ts';

const level = z.enum(['N1', 'N2', 'N3', 'N4']);
const severity = z.enum(['blocking', 'major', 'minor', 'info']);

export const reportSchema = z.strictObject({
  schemaVersion: z.literal(REPORT_SCHEMA_VERSION),
  profile: z.literal(PROFILE_ID),
  exportId: z.string().uuid(),
  createdAt: z.string(),
  source: z.strictObject({
    projectId: z.string(),
    manuscriptId: z.string(),
    revisionId: z.string(),
    revisionSequence: z.number().int(),
    sha256: z.string().length(64),
    blocks: z.number().int().nonnegative(),
    chapters: z.number().int().nonnegative(),
  }),
  profileSha256: z.string().length(64),
  destination: z.strictObject({
    name: z.string(),
    exists: z.boolean(),
    sha256: z.string().nullable(),
  }),
  inventory: z.array(
    z.strictObject({ element: z.string(), count: z.number().int().nonnegative(), level }),
  ),
  limitations: z.array(
    z.strictObject({
      code: z.string(),
      level,
      severity,
      message: z.string(),
      action: z.string(),
      location: z.strictObject({
        blockId: z.string().optional(),
        resourceId: z.string().optional(),
        item: z.string().optional(),
      }),
    }),
  ),
  resources: z.array(
    z.strictObject({
      id: z.string(),
      status: z.enum(['ok', 'adapted', 'omitted']),
      format: z.string(),
      width: z.number().int().nonnegative(),
      height: z.number().int().nonnegative(),
      size: z.number().int().nonnegative(),
    }),
  ),
  /** Points de code (U+XXXX, jamais le texte) sans glyphe Noto Serif (rendus par une police de secours si autorisée). */
  uncoveredCharacters: z.array(z.string()),
  blockingReasons: z.array(z.string()),
  confirmationToken: z.string().length(64),
  exportAllowed: z.boolean(),
});

export type CompatibilityReport = z.infer<typeof reportSchema>;
export type Limitation = CompatibilityReport['limitations'][number];

export interface PreparedImage {
  id: string;
  format: 'png' | 'jpeg';
  bytes: Buffer;
  width: number;
  height: number;
}

export interface Analysis {
  report: CompatibilityReport;
  images: Map<string, PreparedImage>;
  fonts: FontCatalog;
}

export interface AnalyzeInput {
  exportId: string;
  source: ValidatedSource;
  profile: ExportProfile;
  profileSha256: string;
  workspace: string;
  limits: ExportLimits;
  destination: { name: string; exists: boolean; sha256: string | null };
  destinationKey?: string;
  readResource?: (path: string) => Promise<Buffer>;
  /** Dossier des polices Noto Serif (essais FNT-001, FNT-007) ; paquet @fontsource par défaut. */
  fontDirectory?: string;
}

const MIME_OF: Partial<Record<ResourceFormat, string>> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  bmp: 'image/bmp',
  svg: 'image/svg+xml',
  tiff: 'image/tiff',
  webp: 'image/webp',
  emf: 'image/x-emf',
  wmf: 'image/x-wmf',
};
const EXTENSIONS: Partial<Record<ResourceFormat, string[]>> = {
  png: ['png'],
  jpeg: ['jpg', 'jpeg'],
  gif: ['gif'],
  bmp: ['bmp'],
  svg: ['svg'],
  tiff: ['tif', 'tiff'],
  webp: ['webp'],
  emf: ['emf'],
  wmf: ['wmf'],
};

type RsMark = { type: string; attrs?: { color?: string | null } };

function inlineTexts(node: BlockNode): { text: string; marks: RsMark[] }[] {
  const out: { text: string; marks: RsMark[] }[] = [];
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') {
      const record = value as Record<string, unknown>;
      if (record['type'] === 'text' && typeof record['text'] === 'string')
        out.push({ text: record['text'], marks: (record['marks'] as RsMark[] | undefined) ?? [] });
      else Object.values(record).forEach(visit);
    }
  };
  visit(node);
  return out;
}

/** Caractères de contrôle C0 (hors tabulation, retours) et C1 : jamais rendus. */
function hasControlCharacter(text: string): boolean {
  for (const character of text) {
    const code = character.codePointAt(0) ?? 0;
    if (
      (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) ||
      (code >= 0x7f && code <= 0x9f)
    )
      return true;
  }
  return false;
}

/** PNG : données décompressées de taille exacte ; JPEG : trame et balayage présents. */
export function decodable(bytes: Buffer, format: 'png' | 'jpeg'): boolean {
  if (format === 'png') {
    if (bytes.length < 33) return false;
    const width = bytes.readUInt32BE(16);
    const height = bytes.readUInt32BE(20);
    const depth = bytes[24] ?? 0;
    const color = bytes[25] ?? 0;
    const interlace = bytes[28] ?? 0;
    const channels = ({ 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 } as Record<number, number>)[color];
    if (!channels || ![1, 2, 4, 8, 16].includes(depth)) return false;
    const chunks: Buffer[] = [];
    let offset = 8;
    while (offset + 12 <= bytes.length) {
      const length = bytes.readUInt32BE(offset);
      const type = bytes.subarray(offset + 4, offset + 8).toString('latin1');
      if (type === 'IDAT') chunks.push(bytes.subarray(offset + 8, offset + 8 + length));
      offset += 12 + length;
      if (type === 'IEND') break;
    }
    const row = (w: number): number => 1 + Math.ceil((w * channels * depth) / 8);
    let expected = height * row(width);
    if (interlace === 1) {
      expected = 0;
      for (const [x0, y0, dx, dy] of [
        [0, 0, 8, 8],
        [4, 0, 8, 8],
        [0, 4, 4, 8],
        [2, 0, 4, 4],
        [0, 2, 2, 4],
        [1, 0, 2, 2],
        [0, 1, 1, 2],
      ] as const) {
        const w = Math.ceil((width - x0) / dx);
        const h = Math.ceil((height - y0) / dy);
        if (w > 0 && h > 0) expected += h * row(w);
      }
    }
    try {
      return (
        inflateSync(Buffer.concat(chunks), { maxOutputLength: expected + 1 }).length === expected
      );
    } catch {
      return false;
    }
  }
  let offset = 2;
  let frame = false;
  while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
    const marker = bytes[offset + 1] ?? 0;
    const length = bytes.readUInt16BE(offset + 2);
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) frame = true;
    if (marker === 0xda) return frame && bytes.length - (offset + 2 + length) > 2;
    offset += 2 + length;
  }
  return false;
}

export async function analyzeCompatibility(input: AnalyzeInput): Promise<Analysis> {
  const { source, profile, limits } = input;
  const document = source.document;
  const annex = source.annex;
  const limitations: Limitation[] = [];
  const blocking: string[] = [];
  const add = (item: Limitation): void => {
    limitations.push(item);
    if (item.severity === 'blocking' && !blocking.includes(item.code)) blocking.push(item.code);
  };

  // Polices (CORPUS-010) : police complémentaire contrôlée, glyphes couverts.
  let fonts: FontCatalog;
  const fontOptions = input.fontDirectory ? { directory: input.fontDirectory } : {};
  try {
    fonts = loadFontCatalog(profile.extraFont, fontOptions);
  } catch (error) {
    const code =
      error instanceof ExportError ? (error.details[0] ?? 'FONT_INVALID') : 'FONT_INVALID';
    try {
      fonts = loadFontCatalog(null, fontOptions);
      add({
        code,
        level: 'N4',
        severity: 'blocking',
        message: 'Police complémentaire refusée (illisible, absente ou incorporation interdite).',
        action: 'Retirer ou remplacer la police complémentaire.',
        location: { item: 'extraFont' },
      });
    } catch {
      // Police principale indisponible (FNT-001) : exportation impossible.
      add({
        code: 'FONT_MISSING',
        level: 'N4',
        severity: 'blocking',
        message: 'Police principale Noto Serif indisponible ou incomplète.',
        action: 'Réinstaller l’application.',
        location: { item: 'police principale' },
      });
      fonts = {
        faces: [],
        missingVariants: [],
        covers: () => false,
        css: () => '',
      };
    }
  }
  for (const variant of fonts.missingVariants)
    add({
      code: 'FONT_VARIANT_MISSING',
      level: 'N3',
      severity: 'minor',
      message: `Variante de police ${variant} absente : graisse ou italique synthétisés.`,
      action: 'Accepter le rendu synthétisé ou réinstaller la police.',
      location: { item: variant },
    });

  // Texte : caractères interdits, glyphes, styles.
  const uncovered = new Set<string>();
  const exportableTexts: { id: string; text: string; marks: RsMark[] }[] = [];
  for (const id of source.order) {
    const node = source.nodes.get(id);
    if (!node) continue;
    for (const run of inlineTexts(node)) exportableTexts.push({ id, ...run });
    if (node.type === 'blockquote')
      add({
        code: 'BLOCKQUOTE_INDENTED',
        level: 'N2',
        severity: 'minor',
        message: 'Citation exportée en paragraphes en retrait.',
        action: 'Accepter l’adaptation.',
        location: { blockId: id },
      });
  }
  for (const chapter of document.chapters)
    exportableTexts.push({ id: chapter.id, text: chapter.title, marks: [{ type: 'bold' }] });
  if (profile.sceneSeparator)
    exportableTexts.push({ id: 'profil', text: profile.sceneSeparator, marks: [] });
  for (const item of exportableTexts) {
    if (forbiddenXmlCharacters(item.text) > 0 || hasControlCharacter(item.text)) {
      add({
        code: 'TEXT_FORBIDDEN_CHARACTER',
        level: 'N4',
        severity: 'blocking',
        message: 'Caractère de contrôle ou séquence Unicode invalide : son export le perdrait.',
        action: 'Corriger le texte source.',
        location: { blockId: item.id },
      });
      continue;
    }
    const bold = item.marks.some((mark) => mark.type === 'bold');
    const italic = item.marks.some((mark) => mark.type === 'italic');
    for (const character of item.text) {
      const code = character.codePointAt(0) ?? 0;
      if (
        /\s/u.test(character) ||
        (code >= 0x300 && code <= 0x36f) ||
        code === 0x200d ||
        (code >= 0xfe00 && code <= 0xfe0f)
      )
        continue;
      if (
        !fonts.covers(code, bold ? 700 : 400, italic ? 'italic' : 'normal') &&
        !fonts.covers(code)
      )
        uncovered.add(character);
    }
    if (
      item.marks.some(
        (mark) =>
          mark.type === 'highlight' &&
          mark.attrs?.color &&
          !/^#[0-9a-fA-F]{6}$/u.test(mark.attrs.color),
      )
    ) {
      add({
        code: 'STYLE_INCOMPATIBLE',
        level: 'N2',
        severity: 'minor',
        message: 'Couleur de surlignage non reconnue : surlignage ignoré.',
        action: 'Accepter l’adaptation.',
        location: { blockId: item.id },
      });
    }
  }
  if (uncovered.size > 0) {
    if (profile.allowFallbackFonts) {
      add({
        code: 'GLYPH_FALLBACK',
        level: 'N2',
        severity: 'minor',
        message: `${String(uncovered.size)} caractère(s) sans glyphe Noto Serif : police de secours locale autorisée ; selon le système, le texte de ces caractères (émojis composés) peut ne pas être copiable depuis le PDF.`,
        action: 'Vérifier le rendu de ces caractères.',
        location: { item: 'glyphes' },
      });
    } else {
      add({
        code: 'GLYPH_MISSING',
        level: 'N4',
        severity: 'blocking',
        message: `${String(uncovered.size)} caractère(s) sans glyphe et substitution interdite par le profil.`,
        action: 'Autoriser une police de secours ou fournir une police complémentaire.',
        location: { item: 'glyphes' },
      });
    }
  }
  if (!compatibleTextColor(profile.textColor)) {
    add({
      code: 'STYLE_INCOMPATIBLE',
      level: 'N2',
      severity: 'minor',
      message: 'Couleur de texte trop peu contrastée : texte noir utilisé.',
      action: 'Accepter l’adaptation.',
      location: { item: 'textColor' },
    });
  }
  if (
    !exportableTexts.some((item) => item.text.trim() !== '' && item.id !== 'profil') &&
    source.order.length === 0
  ) {
    add({
      code: 'EMPTY_DOCUMENT',
      level: 'N4',
      severity: 'blocking',
      message: 'Aucun contenu exportable : aucun PDF ne sera produit.',
      action: 'Ajouter du contenu au manuscrit.',
      location: {},
    });
  }
  const title = (profile.title ?? '').trim() || document.title;
  if (title.length > 250)
    add({
      code: 'METADATA_TRUNCATED',
      level: 'N2',
      severity: 'minor',
      message:
        'Titre des métadonnées tronqué à 250 caractères (le texte du document est inchangé).',
      action: 'Accepter l’adaptation.',
      location: { item: 'title' },
    });
  if (profile.author && !profile.includeAuthor)
    add({
      code: 'AUTHOR_EXCLUDED',
      level: 'N1',
      severity: 'info',
      message: 'Auteur non autorisé par le profil : absent des métadonnées.',
      action: 'Aucune.',
      location: { item: 'author' },
    });

  // Ressources : seules PNG et JPEG sont exportées (TECH-019).
  const images = new Map<string, PreparedImage>();
  const rows: CompatibilityReport['resources'] = [];
  if (document.resources.length > limits.maxResources)
    throw new ExportError('LIMIT_EXCEEDED', 'Nombre de ressources excessif.', {
      details: ['LIM-RESOURCES'],
    });
  const byId = new Map<string, (typeof document.resources)[number]>();
  for (const resource of document.resources) {
    if (byId.has(resource.id))
      add({
        code: 'RESOURCE_DUPLICATED',
        level: 'N3',
        severity: 'major',
        message: 'Identifiant de ressource dupliqué : première occurrence utilisée.',
        action: 'Corriger la source.',
        location: { resourceId: resource.id },
      });
    else byId.set(resource.id, resource);
  }
  const omit = (id: string, code: string, message: string, format = 'unknown'): void => {
    add({
      code,
      level: 'N3',
      severity: 'major',
      message,
      action: 'Exporter sans cette illustration ou corriger la ressource.',
      location: { resourceId: id },
    });
    rows.push({ id, status: 'omitted', format, width: 0, height: 0, size: 0 });
  };
  const workspace = resolve(input.workspace);
  let total = 0;
  const used = [...new Set((annex?.images ?? []).flatMap((image) => assetIdOf(image) ?? []))];
  for (const image of annex?.images ?? []) {
    if (!assetIdOf(image))
      add({
        code: 'IMAGE_NOT_EXPORTABLE',
        level: 'N3',
        severity: 'minor',
        message: `Illustration sans ressource locale (${image.status}).`,
        action: 'Accepter la limitation.',
        location: image.position ? { blockId: image.position.blockId } : {},
      });
    else if (!image.position)
      add({
        code: 'IMAGE_POSITION_UNKNOWN',
        level: 'N3',
        severity: 'minor',
        message: 'Illustration sans position dans le texte : non exportée.',
        action: 'Accepter la limitation.',
        location: { resourceId: assetIdOf(image) ?? '' },
      });
  }
  for (const id of used) {
    const resource = byId.get(id);
    if (!resource) {
      omit(id, 'RESOURCE_REFERENCE_MISSING', 'Référence de ressource inexistante.');
      continue;
    }
    if (resource.size > limits.maxResourceBytes)
      throw new ExportError('LIMIT_EXCEEDED', 'Ressource trop volumineuse.', {
        details: ['LIM-RESOURCE'],
      });
    total += resource.size;
    if (total > limits.maxResourcesBytes)
      throw new ExportError('LIMIT_EXCEEDED', 'Volume cumulé des ressources excessif.', {
        details: ['LIM-RESOURCES-BYTES'],
      });
    const path = resolve(workspace, resource.path);
    if (!path.startsWith(workspace + sep)) {
      omit(id, 'RESOURCE_OUTSIDE_WORKSPACE', 'Ressource hors de l’espace de travail : jamais lue.');
      continue;
    }
    let bytes: Buffer;
    try {
      bytes = await (input.readResource ?? readFile)(path);
    } catch (error) {
      const code = (error as { code?: string }).code;
      omit(
        id,
        code === 'ENOENT' ? 'RESOURCE_MISSING' : 'RESOURCE_UNREADABLE',
        code === 'ENOENT' ? 'Ressource absente.' : 'Ressource inaccessible.',
      );
      continue;
    }
    if (bytes.length === 0) {
      omit(id, 'RESOURCE_EMPTY', 'Ressource vide.');
      continue;
    }
    if (bytes.length < resource.size) {
      omit(id, 'RESOURCE_TRUNCATED', 'Ressource tronquée.');
      continue;
    }
    if (createHash('sha256').update(bytes).digest('hex') !== resource.sha256) {
      omit(id, 'RESOURCE_HASH_MISMATCH', 'Empreinte de ressource incorrecte.');
      continue;
    }
    const format = sniffFormat(bytes);
    const extension = resource.path.split('.').pop()?.toLowerCase() ?? '';
    if (format === 'unknown') {
      omit(id, 'RESOURCE_FORMAT_UNKNOWN', 'Format de ressource inconnu.');
      continue;
    }
    if (!(EXTENSIONS[format] ?? []).includes(extension)) {
      omit(id, 'RESOURCE_EXTENSION_MISLEADING', 'Extension trompeuse.', format);
      continue;
    }
    if (MIME_OF[format] !== resource.mime) {
      omit(id, 'RESOURCE_MIME_MISMATCH', 'Type MIME incohérent avec le contenu.', format);
      continue;
    }
    if (format !== 'png' && format !== 'jpeg') {
      omit(
        id,
        'RESOURCE_FORMAT_NOT_EXPORTED',
        `Format ${format} : non exporté par le profil PDF simple (PNG et JPEG seulement).`,
        format,
      );
      continue;
    }
    if (!intact(bytes, format)) {
      omit(id, 'RESOURCE_CORRUPTED', 'Image corrompue (structure interne invalide).', format);
      continue;
    }
    // Dimensions lues dans l'en-tête et bornées avant tout décodage (LIM-019 à LIM-021).
    const size = dimensions(bytes, format);
    if (!size) {
      omit(id, 'RESOURCE_CORRUPTED', 'En-tête d’image illisible.', format);
      continue;
    }
    if (size.width <= 0 || size.height <= 0) {
      omit(id, 'RESOURCE_DIMENSIONS_INVALID', 'Dimensions d’image invalides.', format);
      continue;
    }
    if (size.width * size.height > limits.maxImagePixels)
      throw new ExportError('LIMIT_EXCEEDED', 'Image de dimensions excessives.', {
        details: ['LIM-PIXELS'],
      });
    // Décodage structurel (JavaScript pur, borné) : une image indécodable
    // ferait afficher son texte alternatif. Aucun décodeur natif : un
    // décodeur natif peut arrêter le processus sur une image hostile.
    if (!decodable(bytes, format)) {
      omit(id, 'RESOURCE_CORRUPTED', 'Image indécodable.', format);
      continue;
    }
    const cleaned = stripImageMetadata(bytes, format);
    if (cleaned.length !== bytes.length)
      add({
        code: 'IMAGE_METADATA_REMOVED',
        level: 'N1',
        severity: 'info',
        message: 'Métadonnées d’image retirées ; pixels inchangés.',
        action: 'Aucune.',
        location: { resourceId: id },
      });
    images.set(id, { id, format, bytes: cleaned, width: size.width, height: size.height });
    rows.push({
      id,
      status: cleaned.length !== bytes.length ? 'adapted' : 'ok',
      format,
      width: size.width,
      height: size.height,
      size: cleaned.length,
    });
  }
  for (const image of annex?.images ?? []) {
    const id = assetIdOf(image);
    const block = image.position?.blockId;
    const node = block ? source.nodes.get(block) : undefined;
    if (
      id &&
      images.has(id) &&
      node &&
      image.position &&
      image.position.offset > 0 &&
      image.position.offset < blockPlainText(node).length
    ) {
      add({
        code: 'IMAGE_AS_FIGURE',
        level: 'N2',
        severity: 'minor',
        message: 'Illustration en ligne placée en figure après son paragraphe.',
        action: 'Accepter l’adaptation.',
        location: { resourceId: id },
      });
    }
  }

  // Annexe : éléments convertis, dégradés ou exclus.
  const count = (items: readonly unknown[] | undefined): number => items?.length ?? 0;
  if (annex) {
    if (count(annex.notes) > 0)
      add({
        code: 'NOTES_NOT_EXPORTED',
        level: 'N3',
        severity: 'major',
        message: `${String(annex.notes.length)} note(s) non exportée(s) par le profil PDF simple.`,
        action: 'Exporter en DOCX pour conserver les notes, ou accepter.',
        location: { item: 'notes' },
      });
    if (count(annex.comments) > 0)
      add({
        code: 'COMMENTS_EXCLUDED',
        level: 'N1',
        severity: 'info',
        message: 'Annotations privées exclues (confidentialité).',
        action: 'Aucune.',
        location: { item: 'comments' },
      });
    if (count(annex.links) > 0)
      add({
        code: 'LINKS_AS_TEXT',
        level: 'N2',
        severity: 'minor',
        message: 'Liens exportés en texte simple (aucune action PDF).',
        action: 'Accepter l’adaptation.',
        location: { item: 'links' },
      });
    if (annex.toc.length > 0)
      add({
        code: 'TOC_NOT_EXPORTED',
        level: 'N3',
        severity: 'minor',
        message: 'Table des matières non exportée.',
        action: 'Accepter la limitation.',
        location: { item: 'toc' },
      });
    if (count(annex.textboxes) > 0)
      add({
        code: 'TEXTBOX_NOT_EXPORTED',
        level: 'N3',
        severity: 'major',
        message: 'Zones de texte non exportées.',
        action: 'Accepter la limitation.',
        location: { item: 'textboxes' },
      });
    if (count(annex.equations) > 0)
      add({
        code: 'EQUATION_NOT_EXPORTED',
        level: 'N3',
        severity: 'major',
        message: 'Équations non exportées.',
        action: 'Accepter la limitation.',
        location: { item: 'equations' },
      });
    if (annex.shapes > 0)
      add({
        code: 'SHAPE_NOT_EXPORTED',
        level: 'N3',
        severity: 'minor',
        message: 'Formes graphiques non exportées.',
        action: 'Accepter la limitation.',
        location: { item: 'shapes' },
      });
    if (count(annex.ole) > 0)
      add({
        code: 'OLE_EXCLUDED',
        level: 'N4',
        severity: 'minor',
        message: 'Objets incorporés exclus (contenu actif).',
        action: 'Aucune.',
        location: { item: 'ole' },
      });
    if (count(annex.headers) + count(annex.footers) > 0)
      add({
        code: 'HEADERS_FROM_PROFILE',
        level: 'N2',
        severity: 'minor',
        message: 'En-têtes et pieds de page produits par le profil.',
        action: 'Accepter l’adaptation.',
        location: { item: 'headers' },
      });
    if (annex.tables.some((table) => table.parent))
      add({
        code: 'TABLE_NESTED_FLATTENED',
        level: 'N3',
        severity: 'major',
        message: 'Tableau imbriqué aplati dans sa cellule (texte conservé, grille perdue).',
        action: 'Accepter la limitation.',
        location: { item: 'tables' },
      });
    if (
      annex.tables.some((table) =>
        table.rows.some((row) => row.cells.some((cell) => cell.gridSpan > 1 || cell.vMerge)),
      )
    )
      add({
        code: 'TABLE_MERGED_CELLS',
        level: 'N2',
        severity: 'minor',
        message: 'Cellules fusionnées converties (colspan, rowspan).',
        action: 'Accepter l’adaptation.',
        location: { item: 'tables' },
      });
    if (annex.tables.some((table) => !table.parent && table.grid > 6))
      add({
        code: 'TABLE_COMPRESSED',
        level: 'N2',
        severity: 'minor',
        message: 'Tableau de plus de 6 colonnes : colonnes resserrées, mots coupés si nécessaire.',
        action: 'Accepter l’adaptation.',
        location: { item: 'tables' },
      });
    const sections = annex.blocks.filter(
      (block) => (block.provenance as { kind?: string }).kind === 'section',
    );
    if (sections.length > 0)
      add({
        code: 'SECTION_AS_PAGE_BREAK',
        level: 'N2',
        severity: 'minor',
        message: 'Sauts de section convertis en sauts de page.',
        action: 'Accepter l’adaptation.',
        location: { item: 'sections' },
      });
    if (annex.sections.continuous.length > 0)
      add({
        code: 'CONTINUOUS_SECTIONS_IGNORED',
        level: 'N2',
        severity: 'minor',
        message: 'Sections continues sans effet en PDF simple.',
        action: 'Accepter l’adaptation.',
        location: { item: 'sections' },
      });
  }

  // Tableaux dont une ligne dépasse une page : linéarisés (TBL-014).
  if (annex && annex.tables.length > 0) {
    const linear = buildModel({ source, profile, images }).filter(
      (unit) => unit.kind === 'linearTable',
    ).length;
    if (linear > 0)
      add({
        code: 'TABLE_LINEARIZED',
        level: 'N3',
        severity: 'major',
        message: `${String(linear)} tableau(x) dont une ligne dépasse une page : cellules exportées les unes sous les autres.`,
        action: 'Accepter la limitation ou raccourcir les cellules.',
        location: { item: 'tables' },
      });
  }

  const inventory = [
    { element: 'blocks', count: source.order.length, level: 'N1' as const },
    { element: 'chapters', count: document.chapters.length, level: 'N1' as const },
    { element: 'images', count: images.size, level: 'N1' as const },
    { element: 'tables', count: count(annex?.tables), level: 'N2' as const },
    { element: 'notes', count: count(annex?.notes), level: 'N3' as const },
    { element: 'comments', count: count(annex?.comments), level: 'N1' as const },
    { element: 'links', count: count(annex?.links), level: 'N2' as const },
  ];
  const core = {
    exportId: input.exportId,
    destinationKey: input.destinationKey ?? null,
    source: document.revision.id,
    sha: source.sha256,
    profile: input.profileSha256,
    destination: input.destination,
    limitations: limitations.map((item) => [item.code, item.location]),
  };
  const report: CompatibilityReport = {
    schemaVersion: REPORT_SCHEMA_VERSION,
    profile: PROFILE_ID,
    exportId: input.exportId,
    createdAt: new Date().toISOString(),
    source: {
      projectId: document.projectId,
      manuscriptId: document.manuscriptId,
      revisionId: document.revision.id,
      revisionSequence: document.revision.sequence,
      sha256: source.sha256,
      blocks: document.blocks.length,
      chapters: document.chapters.length,
    },
    profileSha256: input.profileSha256,
    destination: input.destination,
    inventory,
    limitations,
    resources: rows,
    uncoveredCharacters: [...uncovered]
      .map(
        (character) =>
          `U+${(character.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}`,
      )
      .sort(),
    blockingReasons: blocking,
    confirmationToken: createHash('sha256').update(JSON.stringify(core)).digest('hex'),
    exportAllowed: blocking.length === 0,
  };
  return { report: reportSchema.parse(report), images, fonts };
}
