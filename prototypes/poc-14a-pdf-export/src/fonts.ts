/**
 * Polices du profil (§ 14.3, CORPUS-010) : Noto Serif (OFL-1.1, paquet
 * @fontsource/noto-serif 5.3.1), sous-ensembles WOFF2 locaux, quatre
 * variantes (normal, gras, italique, gras italique).
 *
 * Le catalogue sert à la fois au rendu (@font-face en URL de données,
 * aucune ressource distante) et à l'analyse préalable : couverture des
 * glyphes (fontkit), droits d'incorporation (OS/2 fsType).
 */
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import { create, type FontkitFont } from 'fontkit';

import { ExportError } from './errors.ts';

export const FONT_FAMILY = 'Noto Serif';
const EXTRA_FAMILY = 'RS Extra';

export interface FontFace {
  family: string;
  weight: 400 | 700;
  style: 'normal' | 'italic';
  file: string;
  bytes: Buffer;
  unicodeRange: string | null;
  codePoints: Set<number>;
  postscriptName: string;
}

export interface FontCatalog {
  faces: FontFace[];
  /** Variantes Noto Serif absentes (« 700-italic »…) : synthétisées par le moteur, déclarées (FNT-007). */
  missingVariants: string[];
  /** Points de code couverts par la variante normale (toutes plages). */
  covers(codePoint: number, weight?: 400 | 700, style?: 'normal' | 'italic'): boolean;
  css(): string;
}

const VARIANTS: { css: string; weight: 400 | 700; style: 'normal' | 'italic' }[] = [
  { css: '400.css', weight: 400, style: 'normal' },
  { css: '700.css', weight: 700, style: 'normal' },
  { css: '400-italic.css', weight: 400, style: 'italic' },
  { css: '700-italic.css', weight: 700, style: 'italic' },
];

function packageDirectory(): string {
  const require = createRequire(import.meta.url);
  return dirname(require.resolve('@fontsource/noto-serif/400.css'));
}

/** Police ouverte et vérifiée : format, glyphes, droits d'incorporation. */
export function inspectFont(bytes: Buffer, label: string): FontkitFont {
  let font: FontkitFont;
  try {
    font = create(bytes);
  } catch (error) {
    throw new ExportError('FONT_INVALID', `Police illisible (${label}).`, {
      cause: error,
      details: ['FONT_INVALID'],
    });
  }
  if (!Array.isArray(font.characterSet) || font.characterSet.length === 0) {
    throw new ExportError('FONT_INVALID', `Police sans glyphe (${label}).`, {
      details: ['FONT_INVALID'],
    });
  }
  const fsType = font['OS/2']?.fsType;
  if (fsType?.noEmbedding || fsType?.bitmapOnly) {
    throw new ExportError(
      'FONT_INVALID',
      `Incorporation interdite par la licence de la police (${label}).`,
      { details: ['FONT_RESTRICTED'] },
    );
  }
  return font;
}

const cache = new Map<string, { faces: FontFace[]; missing: string[] }>();

/**
 * Faces Noto Serif du dossier `directory` (paquet @fontsource par
 * défaut). La variante normale est obligatoire (FNT-001) ; une autre
 * variante absente est signalée (FNT-007).
 */
function notoFaces(directory: string): { faces: FontFace[]; missing: string[] } {
  const known = cache.get(directory);
  if (known) return known;
  const faces: FontFace[] = [];
  const missing: string[] = [];
  for (const variant of VARIANTS) {
    const key = `${String(variant.weight)}-${variant.style}`;
    const cssPath = join(directory, variant.css);
    if (!existsSync(cssPath)) {
      if (key === '400-normal')
        throw new ExportError('FONT_INVALID', 'Police principale Noto Serif indisponible.', {
          details: ['FONT_MISSING'],
        });
      missing.push(key);
      continue;
    }
    const css = readFileSync(cssPath, 'utf8');
    for (const block of css.split('@font-face').slice(1)) {
      const file = /url\(\.\/files\/([^)]+\.woff2)\)/u.exec(block)?.[1];
      if (!file) continue;
      const range = /unicode-range:\s*([^;]+);/u.exec(block)?.[1]?.trim() ?? null;
      const path = join(directory, 'files', file);
      if (!existsSync(path))
        throw new ExportError('FONT_INVALID', `Fichier de police absent (${file}).`, {
          details: ['FONT_MISSING'],
        });
      const bytes = readFileSync(path);
      const font = inspectFont(bytes, file);
      faces.push({
        family: FONT_FAMILY,
        weight: variant.weight,
        style: variant.style,
        file,
        bytes,
        unicodeRange: range,
        codePoints: new Set(font.characterSet),
        postscriptName: font.postscriptName ?? file,
      });
    }
  }
  const result = { faces, missing };
  cache.set(directory, result);
  return result;
}

function inRange(range: string | null, codePoint: number): boolean {
  if (range === null) return true;
  return range.split(',').some((part) => {
    const [start, end] = part.trim().replace(/^U\+/iu, '').split('-');
    const low = Number.parseInt(start ?? '', 16);
    const high = end === undefined ? low : Number.parseInt(end, 16);
    return codePoint >= low && codePoint <= high;
  });
}

export function loadFontCatalog(
  extraFont: string | null = null,
  options: { directory?: string } = {},
): FontCatalog {
  const noto = notoFaces(options.directory ?? packageDirectory());
  const faces = [...noto.faces];
  if (extraFont !== null) {
    if (!existsSync(extraFont))
      throw new ExportError('FONT_INVALID', 'Police complémentaire introuvable.', {
        details: ['FONT_MISSING'],
      });
    const bytes = readFileSync(extraFont);
    const font = inspectFont(bytes, 'police complémentaire');
    for (const weight of [400, 700] as const) {
      for (const style of ['normal', 'italic'] as const) {
        faces.push({
          family: EXTRA_FAMILY,
          weight,
          style,
          file: 'extra',
          bytes,
          unicodeRange: null,
          codePoints: new Set(font.characterSet),
          postscriptName: font.postscriptName ?? 'extra',
        });
      }
    }
  }
  // Couverture précalculée par variante (plages unicode-range appliquées).
  const coverage = new Map<string, Set<number>>();
  for (const face of faces) {
    const key = `${String(face.weight)}-${face.style}`;
    const set = coverage.get(key) ?? new Set<number>();
    for (const codePoint of face.codePoints)
      if (inRange(face.unicodeRange, codePoint)) set.add(codePoint);
    coverage.set(key, set);
  }
  return {
    faces,
    missingVariants: [...noto.missing],
    covers(codePoint, weight = 400, style = 'normal') {
      return coverage.get(`${String(weight)}-${style}`)?.has(codePoint) ?? false;
    },
    css() {
      return faces
        .map((face) => {
          const format = face.file.endsWith('.woff2') ? 'woff2' : 'truetype';
          const mime = format === 'woff2' ? 'font/woff2' : 'font/ttf';
          return `@font-face{font-family:'${face.family}';font-style:${face.style};font-weight:${String(face.weight)};font-display:block;src:url(data:${mime};base64,${face.bytes.toString('base64')}) format('${format}');${face.unicodeRange ? `unicode-range:${face.unicodeRange};` : ''}}`;
        })
        .join('\n');
    },
  };
}

/** Familles CSS du profil : Noto Serif, police complémentaire éventuelle. */
export function fontStack(catalog: FontCatalog, allowFallback: boolean): string {
  const families = [`'${FONT_FAMILY}'`];
  if (catalog.faces.some((face) => face.family === EXTRA_FAMILY))
    families.push(`'${EXTRA_FAMILY}'`);
  if (allowFallback) families.push('serif');
  return families.join(',');
}
