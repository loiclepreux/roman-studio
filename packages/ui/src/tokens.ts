/**
 * Jetons du design system Royal Midnight (L05.01 ; REQ-FUN-017.01,
 * 018.01, 024.02). Source unique : les styles des composants n'utilisent
 * que ces variables CSS ; changer un jeton met à jour tous les composants
 * qui s'y rattachent.
 *
 * Palette du cahier des charges V5.0 (annexe « Royal Midnight »).
 */

export const colors = {
  background: '#101622',
  surface: '#1B2636',
  slate: '#26364C',
  accent: '#C9A66B',
  text: '#E9D6AD',
  paper: '#F4EFE5',
  success: '#70C89B',
  warning: '#E0B55E',
  error: '#E17D85',
} as const;

export type ColorToken = keyof typeof colors;

/** Espacements proposés par le cahier : 4/8/12/16/24/32 px. */
export const spacing = { 1: '4px', 2: '8px', 3: '12px', 4: '16px', 5: '24px', 6: '32px' } as const;

export const radius = '6px';

/**
 * Polices : interface en sans-serif du système, manuscrit indépendant
 * (REQ-FUN-017.03). Aucune police téléchargée : tout fonctionne hors ligne.
 */
export const fonts = {
  interface: '"Segoe UI", system-ui, -apple-system, "Helvetica Neue", Arial, sans-serif',
  manuscript: 'Georgia, "Times New Roman", serif',
} as const;

/** Nom de la variable CSS d'un jeton de couleur. */
export const colorVariable = (token: ColorToken) => `--rs-color-${token}`;

/** Toutes les variables CSS du thème. */
export function themeVariables(palette: Readonly<Record<ColorToken, string>> = colors) {
  return {
    ...Object.fromEntries(
      (Object.keys(palette) as ColorToken[]).map((token) => [colorVariable(token), palette[token]]),
    ),
    ...Object.fromEntries(
      Object.entries(spacing).map(([step, value]) => [`--rs-space-${step}`, value]),
    ),
    '--rs-radius': radius,
    '--rs-font-interface': fonts.interface,
    '--rs-font-manuscript': fonts.manuscript,
  } as Record<string, string>;
}

/**
 * Applique le thème à un élément (la racine du document). Les variables
 * sont posées par le modèle objet des styles, autorisé par la politique
 * de sécurité du contenu (aucune feuille de style en ligne).
 */
export function applyTheme(
  element: HTMLElement,
  palette: Readonly<Record<ColorToken, string>> = colors,
): void {
  for (const [name, value] of Object.entries(themeVariables(palette))) {
    element.style.setProperty(name, value);
  }
}

/**
 * Combinaisons texte / fond réellement utilisées par les composants. Le
 * test de contraste les vérifie toutes (au moins 4,5:1, REQ-FUN-024.02).
 *
 * Règle : le rouge d'erreur ne se pose jamais sur le fond ardoise
 * (4,36:1) ; seulement sur le fond nuit ou la surface.
 */
export const USED_PAIRS: readonly (readonly [ColorToken, ColorToken])[] = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'slate'],
  ['paper', 'background'],
  ['paper', 'surface'],
  ['accent', 'background'],
  ['accent', 'surface'],
  ['background', 'accent'],
  ['background', 'paper'],
  ['success', 'background'],
  ['success', 'surface'],
  ['warning', 'background'],
  ['warning', 'surface'],
  ['error', 'background'],
  ['error', 'surface'],
];

export const MIN_TEXT_CONTRAST = 4.5;

function luminance(hex: string): number {
  const value = hex.replace('#', '');
  const channels = [0, 2, 4].map(
    (offset) => Number.parseInt(value.slice(offset, offset + 2), 16) / 255,
  );
  const [red = 0, green = 0, blue = 0] = channels.map((channel) =>
    channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** Rapport de contraste WCAG 2 entre deux couleurs #RRGGBB. */
export function contrastRatio(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return ((light ?? 0) + 0.05) / ((dark ?? 0) + 0.05);
}
