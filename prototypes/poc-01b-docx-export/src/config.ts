/**
 * Limites expérimentales (§ 17.11, LIM-001 à 030) et profil d'exportation.
 * Règle des limites : égal au seuil accepté, au-dessus refusé.
 */
import { z } from 'zod';

const MIB = 1024 * 1024;

export interface ExportLimits {
  maxSourceBytes: number;
  maxResourcesBytes: number;
  maxResourceBytes: number;
  maxResources: number;
  maxBlocks: number;
  maxDepth: number;
  maxImagePixels: number;
  maxXmlBytes: number;
  maxDocxBytes: number;
  maxUncompressedBytes: number;
}

export const DEFAULT_LIMITS: ExportLimits = {
  maxSourceBytes: 128 * MIB,
  maxResourcesBytes: 512 * MIB,
  maxResourceBytes: 64 * MIB,
  maxResources: 1000,
  maxBlocks: 100_000,
  maxDepth: 128,
  maxImagePixels: 50_000_000,
  maxXmlBytes: 128 * MIB,
  maxDocxBytes: 256 * MIB,
  maxUncompressedBytes: 1024 * MIB,
};

export const REPORT_SCHEMA_VERSION = 1;

/** Formats de papier (twips) : A4, A5, Letter. */
export const PAPER: Record<'A4' | 'A5' | 'Letter', { width: number; height: number }> = {
  A4: { width: 11906, height: 16838 },
  A5: { width: 8391, height: 11906 },
  Letter: { width: 12240, height: 15840 },
};

/** Conversions explicites (§ 14.8) ; arrondi unique sur la propriété cible. */
export const UNITS = {
  mmToTwips: (mm: number): number => Math.round(mm * 56.692913386),
  ptToHalfPoints: (pt: number): number => Math.round(pt * 2),
  ptToTwips: (pt: number): number => Math.round(pt * 20),
  pxToEmu: (px: number): number => Math.round(px * 9525),
  emuToPx: (emu: number): number => Math.round(emu / 9525),
} as const;

const mm = z.number().min(0).max(100);

export const profileSchema = z.strictObject({
  paper: z.enum(['A4', 'A5', 'Letter']).default('A5'),
  orientation: z.enum(['portrait', 'landscape']).default('portrait'),
  margins: z
    .strictObject({ top: mm, right: mm, bottom: mm, left: mm })
    .default({ top: 20, right: 18, bottom: 20, left: 18 }),
  bodyFont: z.string().min(1).max(64).default('Garamond'),
  headingFont: z.string().min(1).max(64).default('Garamond'),
  bodySize: z.number().min(6).max(36).default(11),
  lineSpacing: z.number().min(1).max(3).default(1.15),
  language: z
    .string()
    .regex(/^[a-z]{2,3}(-[A-Z]{2})?$/u)
    .default('fr-FR'),
  title: z.string().max(200).optional(),
  author: z.string().max(120).optional(),
  includeAuthor: z.boolean().default(false),
  /** Intitulé de chapitre ajouté si le chapitre ne commence pas déjà par ce titre. */
  chapterHeadings: z.boolean().default(true),
  /** Séparateur ajouté entre deux scènes sans séparateur explicite (null : aucun). */
  sceneSeparator: z.string().max(20).nullable().default('* * *'),
  header: z.string().max(200).nullable().default(null),
  footerPageNumbers: z.boolean().default(true),
  comments: z.enum(['exclude', 'include']).default('include'),
  /** Auteurs de commentaires autorisés ; les autres deviennent « Relecteur ». */
  commentAuthors: z.array(z.string().max(120)).nullable().default(null),
  links: z.enum(['keep', 'text-only']).default('keep'),
});

export type ExportProfile = z.infer<typeof profileSchema>;
export type ProfileInput = z.input<typeof profileSchema>;

/** Polices réputées présentes avec Microsoft Word (installation par défaut). */
export const STANDARD_FONTS = new Set([
  'Arial',
  'Calibri',
  'Cambria',
  'Candara',
  'Consolas',
  'Constantia',
  'Corbel',
  'Courier New',
  'Garamond',
  'Georgia',
  'Palatino Linotype',
  'Segoe UI',
  'Tahoma',
  'Times New Roman',
  'Trebuchet MS',
  'Verdana',
  'Book Antiqua',
  'Century Schoolbook',
]);
