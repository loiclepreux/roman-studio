/**
 * Styles d'exportation (L09.03 ; REQ-FUN-056.01, choix de l'auteur du
 * 2026-12-18 : styles globaux, manuscrit A4 par défaut). Styles
 * sémantiques : changer « titre de chapitre » change tous les chapitres,
 * en Word comme en PDF. Les mêmes réglages servent au rapport, à la
 * génération et à la vérification d'une exportation.
 */
import { z } from 'zod';

/** Police unique : Noto Serif (licence OFL vérifiée, L09.02). */
export const EXPORT_FONT = 'Noto Serif';

/** Interlignes proposés (1 = simple). */
export const LINE_SPACINGS = [1, 1.15, 1.5, 2] as const;

/** Séparateurs de scène proposés, tous dessinés par Noto Serif. */
export const SCENE_SEPARATORS = ['* * *', '#', '• • •'] as const;

export const exportStyleSchema = z.strictObject({
  /** Police du texte et des titres. */
  font: z.literal(EXPORT_FONT),
  /** Taille du texte, en points. */
  size: z.number().int().min(10).max(14),
  /** Interligne. */
  lineSpacing: z.union(LINE_SPACINGS.map((value) => z.literal(value))),
  /** Taille des titres de chapitre, en points. */
  chapterTitleSize: z.number().int().min(16).max(28),
  /** Taille des titres de scène, en points. */
  sceneTitleSize: z.number().int().min(12).max(20),
  /** Chaque chapitre commence sur une nouvelle page. */
  chapterOnNewPage: z.boolean(),
  /** Numéros de page en bas, centrés. */
  pageNumbers: z.boolean(),
  /** Séparateur entre deux scènes sans titre. */
  sceneSeparator: z.enum(SCENE_SEPARATORS),
});

export type ExportStyle = z.infer<typeof exportStyleSchema>;

export const DEFAULT_STYLE: ExportStyle = {
  font: EXPORT_FONT,
  size: 12,
  lineSpacing: 1.5,
  chapterTitleSize: 20,
  sceneTitleSize: 16,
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
