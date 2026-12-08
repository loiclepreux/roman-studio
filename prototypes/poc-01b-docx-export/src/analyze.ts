/**
 * Analyse préalable de compatibilité (EXP-DOCX-149 à 162).
 * Classe chaque élément N1 à N4, contrôle les ressources, détecte toute
 * perte de texte obligatoire (bloquante) et produit un rapport versionné
 * où la publication est interdite par défaut.
 */
import { createHash } from 'node:crypto';
import { crc32 } from 'node:zlib';
import { existsSync, readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

import { z } from 'zod';

import { blockPlainText, type BlockNode } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import {
  dimensions,
  sniffFormat,
  svgActiveContent,
  type ResourceFormat,
} from '../../poc-01a-docx-import/src/resources.ts';
import {
  REPORT_SCHEMA_VERSION,
  STANDARD_FONTS,
  type ExportLimits,
  type ExportProfile,
} from './config.ts';
import { ExportError } from './errors.ts';
import { assetIdOf, type ValidatedSource } from './source.ts';

const level = z.enum(['N1', 'N2', 'N3', 'N4']);
const severity = z.enum(['blocking', 'major', 'minor', 'info']);

export const reportSchema = z.strictObject({
  schemaVersion: z.literal(REPORT_SCHEMA_VERSION),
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
  fonts: z.array(z.strictObject({ name: z.string(), available: z.boolean() })),
  blockingReasons: z.array(z.string()),
  /** Jeton liant la confirmation à la source, au profil, au rapport et à la destination. */
  confirmationToken: z.string().length(64),
  exportAllowed: z.boolean(),
  /** Renseigné uniquement après la validation indépendante (§ 14.12). */
  validation: z.null(),
});

export type CompatibilityReport = z.infer<typeof reportSchema>;
export type Limitation = CompatibilityReport['limitations'][number];

export interface PreparedResource {
  id: string;
  format: ResourceFormat;
  bytes: Buffer;
  width: number;
  height: number;
  svgFallback?: boolean;
}

export interface Analysis {
  report: CompatibilityReport;
  resources: Map<string, PreparedResource>;
}

/** Caractères interdits par XML 1.0 : leur export les supprimerait (perte silencieuse). */
export function forbiddenXmlCharacters(text: string): number {
  let count = 0;
  for (let index = 0; index < text.length; index += 1) {
    const code = text.charCodeAt(index);
    if (
      (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) ||
      code === 0xfffe ||
      code === 0xffff
    )
      count += 1;
    else if (code >= 0xd800 && code <= 0xdbff) {
      const next = text.charCodeAt(index + 1);
      if (next >= 0xdc00 && next <= 0xdfff) index += 1;
      else count += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) count += 1;
  }
  return count;
}

const WORD_HIGHLIGHTS = new Set([
  '#FFFF00',
  '#00FF00',
  '#00FFFF',
  '#FF00FF',
  '#0000FF',
  '#FF0000',
  '#000080',
  '#008080',
  '#008000',
  '#800080',
  '#800000',
  '#808000',
  '#808080',
  '#C0C0C0',
  '#000000',
  '#FFFFFF',
]);

const FONT_DIRECTORIES = [
  'C:\\Windows\\Fonts',
  '/usr/share/fonts',
  '/usr/local/share/fonts',
  '/Library/Fonts',
  '/System/Library/Fonts',
];

let systemFonts: Set<string> | undefined;
function installedFonts(): Set<string> {
  if (systemFonts) return systemFonts;
  systemFonts = new Set();
  for (const directory of FONT_DIRECTORIES) {
    if (!existsSync(directory)) continue;
    try {
      for (const entry of readdirSync(directory, { recursive: true }) as string[]) {
        systemFonts.add(
          String(entry)
            .replace(/^.*[\\/]/u, '')
            .replace(/\.[^.]+$/u, '')
            .toLowerCase()
            .replace(/[\s_-]/gu, ''),
        );
      }
    } catch {
      // Répertoire illisible : les polices standard restent connues.
    }
  }
  return systemFonts;
}

export function fontAvailable(name: string): boolean {
  if (STANDARD_FONTS.has(name)) return true;
  const key = name.toLowerCase().replace(/[\s_-]/gu, '');
  return [...installedFonts()].some((font) => font.startsWith(key));
}

const DIRECT_FORMATS = new Set<ResourceFormat>(['png', 'jpeg', 'gif', 'bmp']);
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

function textOf(node: BlockNode): string {
  return blockPlainText(node);
}

function marksOf(node: BlockNode): { type: string; attrs?: { color?: string | null } }[] {
  const out: { type: string; attrs?: { color?: string | null } }[] = [];
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(visit);
    else if (value && typeof value === 'object') {
      const record = value as Record<string, unknown>;
      if (record['type'] === 'text' && Array.isArray(record['marks']))
        out.push(...(record['marks'] as { type: string }[]));
      Object.values(record).forEach(visit);
    }
  };
  visit(node);
  return out;
}

function isAnimatedGif(bytes: Buffer): boolean {
  let frames = 0;
  for (let index = 13; index < bytes.length && frames < 2; index += 1)
    if (bytes[index] === 0x2c) frames += 1;
  return frames > 1;
}

/**
 * Intégrité structurelle sans décodage : CRC de chaque bloc PNG et bloc
 * IEND, marqueurs JPEG de début et de fin, terminateur GIF, taille BMP.
 */
export function intact(bytes: Buffer, format: ResourceFormat): boolean {
  switch (format) {
    case 'png': {
      let offset = 8;
      while (offset + 12 <= bytes.length) {
        const length = bytes.readUInt32BE(offset);
        const end = offset + 12 + length;
        if (end > bytes.length) return false;
        const body = bytes.subarray(offset + 4, offset + 8 + length);
        if (crc32(body) >>> 0 !== bytes.readUInt32BE(offset + 8 + length)) return false;
        if (body.subarray(0, 4).toString('latin1') === 'IEND') return true;
        offset = end;
      }
      return false;
    }
    case 'jpeg':
      return (
        bytes.length >= 4 &&
        bytes[0] === 0xff &&
        bytes[1] === 0xd8 &&
        bytes[bytes.length - 2] === 0xff &&
        bytes[bytes.length - 1] === 0xd9
      );
    case 'gif':
      return bytes.length > 13 && bytes[bytes.length - 1] === 0x3b;
    case 'bmp':
      return bytes.length >= 26 && bytes.readUInt32LE(2) === bytes.length;
    default:
      return true;
  }
}

const PNG_PRIVATE = new Set(['tEXt', 'zTXt', 'iTXt', 'eXIf', 'tIME']);

/**
 * Retire les métadonnées privées sans toucher aux pixels : blocs PNG
 * textuels, EXIF et date ; segments JPEG APP1 à APP15 et commentaires.
 * Les autres formats sont renvoyés tels quels.
 */
export function stripImageMetadata(bytes: Buffer, format: ResourceFormat): Buffer {
  if (format === 'png') {
    const kept: Buffer[] = [bytes.subarray(0, 8)];
    let offset = 8;
    while (offset + 12 <= bytes.length) {
      const length = bytes.readUInt32BE(offset);
      const end = offset + 12 + length;
      const type = bytes.subarray(offset + 4, offset + 8).toString('latin1');
      if (!PNG_PRIVATE.has(type)) kept.push(bytes.subarray(offset, end));
      offset = end;
      if (type === 'IEND') break;
    }
    return Buffer.concat(kept);
  }
  if (format === 'jpeg') {
    const kept: Buffer[] = [bytes.subarray(0, 2)];
    let offset = 2;
    while (offset + 4 <= bytes.length && bytes[offset] === 0xff) {
      const marker = bytes[offset + 1] ?? 0;
      if (marker === 0xda || marker === 0xd9) {
        kept.push(bytes.subarray(offset));
        return Buffer.concat(kept);
      }
      const end = offset + 2 + bytes.readUInt16BE(offset + 2);
      const isPrivate = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
      if (!isPrivate) kept.push(bytes.subarray(offset, end));
      offset = end;
    }
    if (offset < bytes.length) kept.push(bytes.subarray(offset));
    return Buffer.concat(kept);
  }
  return bytes;
}

export interface AnalyzeInput {
  exportId: string;
  source: ValidatedSource;
  profile: ExportProfile;
  profileSha256: string;
  workspace: string;
  limits: ExportLimits;
  destination: { name: string; exists: boolean; sha256: string | null };
  /** Empreinte du chemin résolu de destination (liée au jeton, absente du rapport). */
  destinationKey?: string;
  /** Lecture des ressources (adaptateur de fichiers injectable, ERR-002). */
  readResource?: (path: string) => Promise<Buffer>;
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

  // Texte obligatoire : caractères qu'aucun DOCX ne peut contenir (EXP-DOCX-161).
  for (const id of source.order) {
    const node = source.nodes.get(id);
    if (node && forbiddenXmlCharacters(textOf(node)) > 0) {
      add({
        code: 'TEXT_FORBIDDEN_CHARACTER',
        level: 'N4',
        severity: 'blocking',
        message: 'Caractère interdit par XML : son exportation le supprimerait.',
        action: 'Corriger le texte source avant exportation.',
        location: { blockId: id },
      });
    }
    if (node) {
      for (const mark of marksOf(node)) {
        if (
          mark.type === 'highlight' &&
          mark.attrs?.color &&
          !WORD_HIGHLIGHTS.has(mark.attrs.color.toUpperCase())
        ) {
          add({
            code: 'HIGHLIGHT_ADAPTED',
            level: 'N2',
            severity: 'minor',
            message: 'Couleur de surlignage remplacée par la couleur Word la plus proche.',
            action: 'Accepter l’adaptation.',
            location: { blockId: id },
          });
          break;
        }
      }
      if (node.type === 'blockquote')
        add({
          code: 'BLOCKQUOTE_ADAPTED',
          level: 'N2',
          severity: 'minor',
          message: 'Citation exportée en paragraphes en retrait.',
          action: 'Accepter l’adaptation.',
          location: { blockId: id },
        });
    }
  }
  // Saut de section juste après un tableau : Word exige un paragraphe porteur.
  {
    const origin = new Map(
      (annex?.blocks ?? []).map((block) => [
        block.id,
        block.provenance as { source: string; kind?: string },
      ]),
    );
    source.order.forEach((id, index) => {
      const previous = source.order[index - 1];
      if (
        source.nodes.get(id)?.type === 'pageBreak' &&
        origin.get(id)?.kind === 'section' &&
        previous !== undefined &&
        origin.get(previous)?.source === 'cell'
      ) {
        add({
          code: 'SECTION_AFTER_TABLE',
          level: 'N2',
          severity: 'minor',
          message: 'Paragraphe vide ajouté après un tableau pour porter le saut de section.',
          action: 'Accepter l’adaptation.',
          location: { blockId: id },
        });
      }
    });
  }
  // Saut de section continu ancré dans un tableau : non représentable.
  {
    const cells = new Set(
      (annex?.blocks ?? [])
        .filter((block) => block.provenance.source === 'cell')
        .map((block) => block.id),
    );
    for (const item of annex?.sections.continuous ?? []) {
      if (item.afterBlockId !== null && cells.has(item.afterBlockId)) {
        add({
          code: 'CONTINUOUS_SECTION_IN_TABLE',
          level: 'N3',
          severity: 'major',
          message: 'Saut de section continu ancré dans un tableau : non exporté.',
          action: 'Placer le saut après un paragraphe ou accepter la limitation.',
          location: { blockId: item.afterBlockId },
        });
      }
    }
  }
  for (const note of annex?.notes ?? []) {
    if (forbiddenXmlCharacters(note.text) > 0)
      add({
        code: 'TEXT_FORBIDDEN_CHARACTER',
        level: 'N4',
        severity: 'blocking',
        message: 'Caractère interdit dans une note.',
        action: 'Corriger la note.',
        location: { item: `${note.kind}:${note.id}` },
      });
  }
  for (const comment of annex?.comments ?? []) {
    if (profile.comments === 'include' && forbiddenXmlCharacters(comment.text + comment.author) > 0)
      add({
        code: 'TEXT_FORBIDDEN_CHARACTER',
        level: 'N4',
        severity: 'blocking',
        message: 'Caractère interdit dans un commentaire.',
        action: 'Corriger le commentaire.',
        location: { item: `comment:${comment.id}` },
      });
  }

  // Ressources : disponibilité, intégrité, format réel, dimensions, limites.
  const resources = new Map<string, PreparedResource>();
  const resourceRows: CompatibilityReport['resources'] = [];
  const byId = new Map(document.resources.map((resource) => [resource.id, resource]));
  const seenIds = new Set<string>();
  for (const resource of document.resources) {
    if (seenIds.has(resource.id))
      add({
        code: 'RESOURCE_DUPLICATED',
        level: 'N3',
        severity: 'major',
        message: 'Identifiant de ressource dupliqué : seule la première occurrence est utilisée.',
        action: 'Corriger la source.',
        location: { resourceId: resource.id },
      });
    seenIds.add(resource.id);
  }
  if (document.resources.length > limits.maxResources)
    throw new ExportError('LIMIT_EXCEEDED', 'Nombre de ressources excessif.', {
      details: ['LIM-RESOURCES'],
    });
  let totalBytes = 0;
  const workspace = resolve(input.workspace);
  const omit = (id: string, code: string, message: string, format = 'unknown'): void => {
    add({
      code,
      level: 'N3',
      severity: 'major',
      message,
      action: 'Exporter sans cette illustration ou corriger la ressource.',
      location: { resourceId: id },
    });
    resourceRows.push({ id, status: 'omitted', format, width: 0, height: 0, size: 0 });
  };

  const usedIds = [...new Set((annex?.images ?? []).flatMap((image) => assetIdOf(image) ?? []))];
  for (const image of annex?.images ?? []) {
    if (!assetIdOf(image) && image.status !== 'extracted' && image.status !== 'preserved') {
      add({
        code: 'IMAGE_NOT_EXPORTABLE',
        level: 'N3',
        severity: 'minor',
        message: `Illustration sans ressource locale (${image.status}).`,
        action: 'Accepter la limitation.',
        location: { blockId: image.position?.blockId } as Limitation['location'],
      });
    }
  }
  for (const id of usedIds) {
    const resource = byId.get(id);
    if (!resource) {
      omit(id, 'RESOURCE_REFERENCE_MISSING', 'Référence de ressource inexistante.');
      continue;
    }
    if (resource.size > limits.maxResourceBytes)
      throw new ExportError('LIMIT_EXCEEDED', 'Ressource trop volumineuse.', {
        details: ['LIM-RESOURCE'],
      });
    totalBytes += resource.size;
    if (totalBytes > limits.maxResourcesBytes)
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
    if (!DIRECT_FORMATS.has(format) && format !== 'svg') {
      omit(
        id,
        'RESOURCE_CONVERSION_UNAVAILABLE',
        `Format ${format} : conversion locale non qualifiée, illustration non exportée.`,
        format,
      );
      continue;
    }
    if (!intact(bytes, format)) {
      omit(id, 'RESOURCE_CORRUPTED', 'Image corrompue (structure interne invalide).', format);
      continue;
    }
    const size = dimensions(bytes, format);
    if (!size) {
      omit(
        id,
        format === 'svg' ? 'RESOURCE_METADATA_INVALID' : 'RESOURCE_CORRUPTED',
        format === 'svg' ? 'Métadonnées SVG absentes ou invalides.' : 'En-tête d’image illisible.',
        format,
      );
      continue;
    }
    if (
      size.width <= 0 ||
      size.height <= 0 ||
      !Number.isFinite(size.width) ||
      !Number.isFinite(size.height)
    ) {
      omit(id, 'RESOURCE_DIMENSIONS_INVALID', 'Dimensions d’image invalides.', format);
      continue;
    }
    if (size.width * size.height > limits.maxImagePixels)
      throw new ExportError('LIMIT_EXCEEDED', 'Image de dimensions excessives.', {
        details: ['LIM-PIXELS'],
      });
    if (format === 'svg') {
      const active = svgActiveContent(bytes);
      if (active) {
        add({
          code: 'SVG_ACTIVE_CONTENT',
          level: 'N4',
          severity: 'major',
          message: `SVG actif refusé (${active}).`,
          action: 'Exporter sans cette illustration.',
          location: { resourceId: id },
        });
        resourceRows.push({
          id,
          status: 'omitted',
          format,
          width: size.width,
          height: size.height,
          size: bytes.length,
        });
        continue;
      }
      add({
        code: 'SVG_FALLBACK',
        level: 'N2',
        severity: 'minor',
        message: 'SVG exporté avec image de repli neutre (versions anciennes de Word).',
        action: 'Accepter l’adaptation.',
        location: { resourceId: id },
      });
      resources.set(id, {
        id,
        format,
        bytes,
        width: size.width,
        height: size.height,
        svgFallback: true,
      });
      resourceRows.push({
        id,
        status: 'adapted',
        format,
        width: size.width,
        height: size.height,
        size: bytes.length,
      });
      continue;
    }
    if (format === 'gif' && isAnimatedGif(bytes)) {
      add({
        code: 'GIF_ANIMATED',
        level: 'N2',
        severity: 'minor',
        message: 'GIF animé : l’animation dépend du lecteur.',
        action: 'Accepter l’adaptation.',
        location: { resourceId: id },
      });
    }
    // Métadonnées graphiques privées (CONF-011) : retirées, pixels inchangés.
    const cleaned = stripImageMetadata(bytes, format);
    if (cleaned.length !== bytes.length) {
      add({
        code: 'IMAGE_METADATA_REMOVED',
        level: 'N1',
        severity: 'info',
        message:
          'Métadonnées d’image (EXIF, XMP, textes, commentaires) retirées ; pixels inchangés.',
        action: 'Aucune.',
        location: { resourceId: id },
      });
    }
    resources.set(id, { id, format, bytes: cleaned, width: size.width, height: size.height });
    resourceRows.push({
      id,
      status: cleaned.length !== bytes.length ? 'adapted' : 'ok',
      format,
      width: size.width,
      height: size.height,
      size: bytes.length,
    });
  }

  // Polices (CMP-002, EXP-DOCX-076).
  const fonts = [...new Set([profile.bodyFont, profile.headingFont])].map((name) => ({
    name,
    available: fontAvailable(name),
  }));
  for (const font of fonts) {
    if (!font.available)
      add({
        code: 'FONT_UNAVAILABLE',
        level: 'N2',
        severity: 'minor',
        message: 'Police indisponible localement : Word la remplacera.',
        action: 'Choisir une police installée ou accepter la substitution.',
        location: { item: `font:${font.name}` },
      });
  }

  // Éléments de l'annexe (D14).
  const count = <T>(items: readonly T[] | undefined): number => items?.length ?? 0;
  if (annex) {
    if (annex.toc.length > 0)
      add({
        code: 'TOC_NOT_EXPORTED',
        level: 'N3',
        severity: 'minor',
        message: 'Table des matières dynamique non régénérée.',
        action: 'L’insérer dans Word si nécessaire.',
        location: {},
      });
    if (count(annex.textboxes) > 0)
      add({
        code: 'TEXTBOX_NOT_EXPORTED',
        level: 'N3',
        severity: 'major',
        message: 'Zones de texte non exportées (texte hors flux).',
        action: 'Intégrer leur texte au manuscrit si nécessaire.',
        location: {},
      });
    if (count(annex.equations) > 0)
      add({
        code: 'EQUATION_NOT_EXPORTED',
        level: 'N3',
        severity: 'major',
        message: 'Équations non exportées.',
        action: 'Accepter la limitation.',
        location: {},
      });
    if (annex.shapes > 0)
      add({
        code: 'SHAPE_NOT_EXPORTED',
        level: 'N3',
        severity: 'minor',
        message: 'Formes graphiques non exportées.',
        action: 'Accepter la limitation.',
        location: {},
      });
    if (count(annex.ole) > 0)
      add({
        code: 'OLE_EXCLUDED',
        level: 'N4',
        severity: 'minor',
        message: 'Objets OLE exclus (jamais générés).',
        action: 'Aucune.',
        location: {},
      });
    if (count(annex.fields) > 0)
      add({
        code: 'FIELDS_AS_TEXT',
        level: 'N2',
        severity: 'minor',
        message: 'Champs exportés sous forme de texte figé (résultat conservé).',
        action: 'Accepter l’adaptation.',
        location: {},
      });
    if (count(annex.headers) + count(annex.footers) > 0)
      add({
        code: 'HEADERS_FROM_PROFILE',
        level: 'N2',
        severity: 'minor',
        message: 'En-têtes et pieds d’origine remplacés par ceux du profil.',
        action: 'Accepter l’adaptation.',
        location: {},
      });
    if (annex.tables.some((table) => table.parent))
      add({
        code: 'NESTED_TABLES',
        level: 'N2',
        severity: 'minor',
        message: 'Tableaux imbriqués exportés ; position dans la cellule reconstituée.',
        action: 'Vérifier la mise en page.',
        location: {},
      });
    if (
      annex.tables.some((table) =>
        table.rows.some((row) => row.cells.some((cell) => cell.gridSpan > 1 || cell.vMerge)),
      )
    )
      add({
        code: 'MERGED_CELLS',
        level: 'N2',
        severity: 'minor',
        message: 'Cellules fusionnées exportées ; largeurs réparties uniformément.',
        action: 'Vérifier la mise en page.',
        location: {},
      });
    if (annex.sections.continuous.length > 0)
      add({
        code: 'CONTINUOUS_SECTIONS',
        level: 'N2',
        severity: 'minor',
        message: 'Sections continues reproduites sans mise en page propre.',
        action: 'Accepter l’adaptation.',
        location: {},
      });
    const bookmarks = new Set((annex.bookmarks ?? []).map((bookmark) => bookmark.name));
    for (const link of annex.links ?? []) {
      if (!link.safe)
        add({
          code: 'LINK_UNSAFE',
          level: 'N4',
          severity: 'minor',
          message: 'Lien à schéma interdit : texte conservé, lien supprimé.',
          action: 'Aucune.',
          location: link.position ? { blockId: link.position.blockId } : {},
        });
      else if (link.anchor !== undefined && !bookmarks.has(link.anchor))
        add({
          code: 'REFERENCE_UNRESOLVED',
          level: 'N2',
          severity: 'minor',
          message: 'Référence interne non résolue : texte conservé sans lien.',
          action: 'Accepter l’adaptation.',
          location: link.position ? { blockId: link.position.blockId } : {},
        });
    }
    if (profile.comments === 'exclude' && annex.comments.length > 0)
      add({
        code: 'COMMENTS_EXCLUDED',
        level: 'N3',
        severity: 'info',
        message: 'Commentaires exclus par le profil.',
        action: 'Aucune.',
        location: {},
      });
    if (profile.comments === 'include' && profile.commentAuthors) {
      const allowed = new Set(profile.commentAuthors);
      if (annex.comments.some((comment) => !allowed.has(comment.author)))
        add({
          code: 'COMMENT_AUTHOR_REPLACED',
          level: 'N2',
          severity: 'info',
          message: 'Auteurs de commentaires non autorisés remplacés par « Relecteur ».',
          action: 'Aucune.',
          location: {},
        });
    }
    for (const image of annex.images) {
      if (image.position === undefined && (image as { assetId?: string }).assetId)
        add({
          code: 'IMAGE_POSITION_UNKNOWN',
          level: 'N2',
          severity: 'minor',
          message: 'Illustration sans position : placée en fin de document.',
          action: 'Vérifier la position.',
          location: {},
        });
    }
  }

  const blocks = [...source.nodes.values()];
  const ofType = (type: string): number => blocks.filter((node) => node.type === type).length;
  const inventory: CompatibilityReport['inventory'] = [
    { element: 'paragraphs', count: ofType('paragraph'), level: 'N1' },
    { element: 'headings', count: ofType('heading'), level: 'N1' },
    { element: 'lists', count: ofType('bulletList') + ofType('orderedList'), level: 'N1' },
    { element: 'sceneBreaks', count: ofType('sceneBreak'), level: 'N1' },
    { element: 'pageBreaks', count: ofType('pageBreak'), level: 'N1' },
    { element: 'blockquotes', count: ofType('blockquote'), level: 'N2' },
    {
      element: 'tables',
      count: count(annex?.tables),
      level: annex?.tables.some((table) => table.parent) ? 'N2' : 'N1',
    },
    {
      element: 'images',
      count: resourceRows.length,
      level: resourceRows.some((row) => row.status !== 'ok') ? 'N2' : 'N1',
    },
    {
      element: 'footnotes',
      count: count(annex?.notes.filter((note) => note.kind === 'footnote')),
      level: 'N1',
    },
    {
      element: 'endnotes',
      count: count(annex?.notes.filter((note) => note.kind === 'endnote')),
      level: 'N1',
    },
    {
      element: 'comments',
      count: count(annex?.comments),
      level: profile.comments === 'include' ? 'N1' : 'N3',
    },
    { element: 'bookmarks', count: count(annex?.bookmarks), level: 'N1' },
    { element: 'links', count: count(annex?.links), level: 'N1' },
    { element: 'fields', count: count(annex?.fields), level: 'N2' },
    { element: 'tableOfContents', count: annex?.toc.length ? 1 : 0, level: 'N3' },
    { element: 'textBoxes', count: count(annex?.textboxes), level: 'N3' },
    { element: 'equations', count: count(annex?.equations), level: 'N3' },
    { element: 'shapes', count: annex?.shapes ?? 0, level: 'N3' },
    { element: 'oleObjects', count: count(annex?.ole), level: 'N4' },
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
  const confirmationToken = createHash('sha256').update(JSON.stringify(core)).digest('hex');

  const report: CompatibilityReport = {
    schemaVersion: REPORT_SCHEMA_VERSION,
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
    resources: resourceRows,
    fonts,
    blockingReasons: blocking,
    confirmationToken,
    exportAllowed: blocking.length === 0,
    validation: null,
  };
  return { report: reportSchema.parse(report), resources };
}
