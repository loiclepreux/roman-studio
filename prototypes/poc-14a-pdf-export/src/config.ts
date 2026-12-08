/**
 * Limites MAX-001 à MAX-010 (§ 19.9), tolérances TOL-001 à TOL-008
 * (§ 19.12) et profil PDF-A5-SIMPLE-V1 (§ 14.3).
 * Règle des limites : égal au seuil accepté, au-dessus refusé.
 */
import { z } from 'zod';

const MIB = 1024 * 1024;

export interface ExportLimits {
  /** MAX-001 */ maxSourceBytes: number;
  /** MAX-002 */ maxBlocks: number;
  /** MAX-003 */ maxDepth: number;
  /** MAX-004 */ maxResources: number;
  /** MAX-005 */ maxResourceBytes: number;
  /** MAX-006 */ maxResourcesBytes: number;
  /** MAX-007 */ maxImagePixels: number;
  /** MAX-008 */ maxHtmlBytes: number;
  /** MAX-009 */ maxPdfBytes: number;
  /** MAX-010 */ maxPages: number;
}

export const DEFAULT_LIMITS: ExportLimits = {
  maxSourceBytes: 128 * MIB,
  maxBlocks: 100_000,
  maxDepth: 128,
  maxResources: 1000,
  maxResourceBytes: 64 * MIB,
  maxResourcesBytes: 512 * MIB,
  maxImagePixels: 50_000_000,
  maxHtmlBytes: 256 * MIB,
  maxPdfBytes: 512 * MIB,
  maxPages: 10_000,
};

/** Tolérances (§ 19.12). */
export const TOLERANCES = {
  /** TOL-001, TOL-002 : dimensions de page (mm). */
  pageMm: 0.5,
  /** TOL-003 : mesure géométrique (mm). */
  geometryMm: 0.25,
} as const;

export const REPORT_SCHEMA_VERSION = 1;
export const PROFILE_ID = 'PDF-A5-SIMPLE-V1';

/** Géométrie fixe du profil (§ 14.3, § 19.11), en millimètres. */
export const PAGE = {
  widthMm: 148,
  heightMm: 210,
  margins: { top: 18, bottom: 20, left: 15, right: 15 },
} as const;

export const MM_PER_PT = 25.4 / 72;
export const mmToPt = (mm: number): number => mm / MM_PER_PT;
export const ptToMm = (pt: number): number => pt * MM_PER_PT;

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/u);

/**
 * Paramètres réglables du profil. Format, orientation et marges sont
 * fixes (EXP-PDF-047 à 049) ; seuls les réglages typographiques
 * compatibles sont ouverts.
 */
export const profileSchema = z.strictObject({
  title: z.string().max(500).optional(),
  author: z.string().max(500).optional(),
  includeAuthor: z.boolean().default(false),
  language: z
    .string()
    .regex(/^[a-z]{2,3}(-[A-Z]{2})?$/u)
    .default('fr-FR'),
  bodySize: z.number().min(9).max(14).default(11),
  headingSize: z.number().min(12).max(24).default(18),
  lineSpacing: z.number().min(1).max(2).default(1.4),
  firstLineIndentMm: z.number().min(0).max(15).default(5),
  paragraphSpacingPt: z.number().min(0).max(12).default(0),
  textColor: color.default('#000000'),
  header: z.string().max(120).nullable().default(null),
  footerPageNumbers: z.boolean().default(true),
  chapterHeadings: z.boolean().default(true),
  /** Début de chapitre sur une nouvelle page (EXP-PDF-058). */
  chapterNewPage: z.boolean().default(true),
  sceneSeparator: z.string().max(20).nullable().default('* * *'),
  /** Polices de substitution autorisées pour les glyphes absents de Noto Serif (FNT-008/009). */
  allowFallbackFonts: z.boolean().default(true),
  /** Police complémentaire fournie par l'auteur (FNT-010 à 013). */
  extraFont: z.string().max(1000).nullable().default(null),
});

export type ExportProfile = z.infer<typeof profileSchema>;
export type ProfileInput = z.input<typeof profileSchema>;

/** Couleurs de texte compatibles (contraste suffisant sur fond blanc, STY-012). */
export function compatibleTextColor(hex: string): boolean {
  const value = Number.parseInt(hex.slice(1), 16);
  const channel = (shift: number): number => {
    const c = ((value >> shift) & 0xff) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(16) + 0.7152 * channel(8) + 0.0722 * channel(0);
  return 1.05 / (luminance + 0.05) >= 4.5;
}
