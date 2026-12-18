/**
 * Mise en page des exportations (L09 ; choix de l'auteur du 2026-12-18 :
 * manuscrit A4). Les styles deviendront réglables par roman en L09.03
 * (REQ-FUN-056.01) ; ce sont ici les valeurs par défaut.
 */

export interface ExportStyle {
  /** Police du texte et des titres. */
  readonly font: string;
  /** Taille du texte, en points. */
  readonly size: number;
  /** Interligne (1 = simple). */
  readonly lineSpacing: number;
  /** Chaque chapitre commence sur une nouvelle page. */
  readonly chapterOnNewPage: boolean;
  /** Numéros de page en bas, centrés. */
  readonly pageNumbers: boolean;
  /** Séparateur entre deux scènes sans titre. */
  readonly sceneSeparator: string;
}

export const DEFAULT_STYLE: ExportStyle = {
  font: 'Noto Serif',
  size: 12,
  lineSpacing: 1.5,
  chapterOnNewPage: true,
  pageNumbers: true,
  sceneSeparator: '* * *',
};

/** Page A4 en vingtièmes de point (twips), marges de 25 mm. */
export const PAGE = {
  width: 11_906,
  height: 16_838,
  margin: 1_417,
} as const;

/** Largeur du texte en pixels à 96 ppp (pour les images). */
export const TEXT_WIDTH_PX = Math.floor((PAGE.width - 2 * PAGE.margin) / 15);

/** Titre de chapitre de remplacement : un chapitre doit avoir un titre dans Word. */
export const UNTITLED_CHAPTER = 'Sans titre';

/** Limites d'une exportation (taille du document produit). */
export const EXPORT_MAX_BYTES = 512 * 1024 * 1024;
