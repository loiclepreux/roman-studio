/**
 * Fichiers de la police du PDF (L09.02) à livrer avec l'application.
 * Module sans dépendance (lu aussi par la construction de l'application,
 * electron.vite.config.ts) : seulement les feuilles de style du paquet
 * @fontsource/noto-serif et les fichiers WOFF2 qu'elles citent.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export const FONT_VARIANTS = [
  { css: '400.css', weight: 400, style: 'normal' },
  { css: '700.css', weight: 700, style: 'normal' },
  { css: '400-italic.css', weight: 400, style: 'italic' },
  { css: '700-italic.css', weight: 700, style: 'italic' },
] as const;

/** Fichiers à livrer avec l'application : feuilles de style et WOFF2 cités. */
export function fontPackageFiles(directory: string): string[] {
  const files = new Set<string>(FONT_VARIANTS.map((variant) => variant.css));

  for (const variant of FONT_VARIANTS) {
    for (const block of readFileSync(join(directory, variant.css), 'utf8').split('@font-face')) {
      const file = /url\(\.\/(files\/[a-z0-9-]+\.woff2)\)/u.exec(block)?.[1];
      if (file !== undefined) files.add(file);
    }
  }

  return [...files].sort();
}
