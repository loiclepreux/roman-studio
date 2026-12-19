/**
 * Police du PDF (L09.02, repris du POC-14A) : Noto Serif, licence libre
 * OFL 1.1, paquet @fontsource/noto-serif 5.3.1. Quatre variantes (normal,
 * gras, italique, gras italique), découpées par plages de caractères.
 *
 * Les fichiers sont livrés avec l'application et incorporés au document
 * en URL de données : aucune police du système, aucune ressource
 * distante. Les plages servent aussi au rapport : un caractère qu'aucune
 * plage ne couvre bloque l'exportation (rien n'est remplacé en silence).
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

/** Nom propre au document : jamais confondu avec une police installée. */
export const PDF_FONT_FAMILY = 'RS Noto Serif';

const VARIANTS = [
  { css: '400.css', weight: 400, style: 'normal' },
  { css: '700.css', weight: 700, style: 'normal' },
  { css: '400-italic.css', weight: 400, style: 'italic' },
  { css: '700-italic.css', weight: 700, style: 'italic' },
] as const;

export interface PdfFontFace {
  readonly weight: 400 | 700;
  readonly style: 'normal' | 'italic';
  /** Plages couvertes, bornes comprises. */
  readonly ranges: readonly (readonly [number, number])[];
  readonly bytes: Buffer;
}

export interface PdfFonts {
  readonly faces: readonly PdfFontFace[];
  /** Le caractère est couvert par la variante normale. */
  covers(codePoint: number): boolean;
}

/** Dossier du paquet de la police (essais et construction de l'application). */
export function fontPackageDirectory(): string {
  return dirname(createRequire(import.meta.url).resolve('@fontsource/noto-serif/400.css'));
}

/** Fichiers à livrer avec l'application : feuilles de style et WOFF2 cités. */
export function fontPackageFiles(directory = fontPackageDirectory()): string[] {
  const files = new Set<string>(VARIANTS.map((variant) => variant.css));

  for (const variant of VARIANTS) {
    for (const block of readFileSync(join(directory, variant.css), 'utf8').split('@font-face')) {
      const file = /url\(\.\/(files\/[a-z0-9-]+\.woff2)\)/u.exec(block)?.[1];
      if (file !== undefined) files.add(file);
    }
  }

  return [...files].sort();
}

function parseRanges(value: string): [number, number][] {
  return value.split(',').map((part) => {
    const [start, end] = part.trim().replace(/^U\+/iu, '').split('-');
    const low = Number.parseInt(start ?? '', 16);
    const high = end === undefined ? low : Number.parseInt(end, 16);

    if (!Number.isInteger(low) || !Number.isInteger(high) || high < low) {
      throw new Error('plage de caractères illisible');
    }

    return [low, high];
  });
}

/** Lit la police depuis un dossier au format du paquet (feuilles + files/). */
export function loadPdfFonts(directory = fontPackageDirectory()): PdfFonts {
  const faces: PdfFontFace[] = [];

  for (const variant of VARIANTS) {
    for (const block of readFileSync(join(directory, variant.css), 'utf8').split('@font-face')) {
      const file = /url\(\.\/(files\/[a-z0-9-]+\.woff2)\)/u.exec(block)?.[1];
      const range = /unicode-range:\s*([^;]+);/u.exec(block)?.[1];

      if (file === undefined || range === undefined) continue;

      faces.push({
        weight: variant.weight,
        style: variant.style,
        ranges: parseRanges(range),
        bytes: readFileSync(join(directory, file)),
      });
    }
  }

  if (faces.length === 0) throw new Error('police du PDF introuvable');

  const normal = faces.filter((face) => face.weight === 400 && face.style === 'normal');

  return {
    faces,
    covers: (codePoint) =>
      normal.some((face) =>
        face.ranges.some(([low, high]) => codePoint >= low && codePoint <= high),
      ),
  };
}
