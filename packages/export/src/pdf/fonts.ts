/**
 * Police du PDF (L09.02, repris du POC-14A) : Noto Serif, licence libre
 * OFL 1.1, paquet @fontsource/noto-serif 5.3.1. Quatre variantes (normal,
 * gras, italique, gras italique), découpées par plages de caractères.
 *
 * Les fichiers sont livrés avec l'application et incorporés au document
 * en URL de données : aucune police du système, aucune ressource
 * distante. Le rapport s'appuie sur les caractères réellement dessinés
 * (table des caractères de chaque fichier, lue par fontkit) : les plages
 * annoncées par les feuilles de style en couvrent davantage (« ⁂ », par
 * exemple, n'a pas de dessin). Un caractère sans dessin bloque
 * l'exportation : rien n'est remplacé en silence.
 */
// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- déclaration locale d'un module sans types, utile aussi aux projets qui importent ce fichier
/// <reference path="./fontkit.d.ts" />
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

import { create } from 'fontkit';

export { fontPackageFiles } from './fontFiles.ts';

/** Nom propre au document : jamais confondu avec une police installée. */
export const PDF_FONT_FAMILY = 'RS Noto Serif';

import { FONT_VARIANTS as VARIANTS } from './fontFiles.ts';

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

  // Caractères dessinés par la variante normale (le texte courant) ; lus une fois.
  let drawn: Set<number> | undefined;
  const glyphs = () => {
    drawn ??= new Set(
      faces
        .filter((face) => face.weight === 400 && face.style === 'normal')
        .flatMap((face) => [...create(face.bytes).characterSet]),
    );
    return drawn;
  };

  return {
    faces,
    covers: (codePoint) => glyphs().has(codePoint),
  };
}
