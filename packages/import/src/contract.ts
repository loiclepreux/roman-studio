import { z } from 'zod';

import { DEFAULT_LIMITS, type ImportLimits } from './config.ts';

/**
 * Contrat de l'analyse Word (L07.02) : schéma du rapport et limites,
 * utilisés par le processus principal pour vérifier la réponse du worker.
 * Aucune dépendance de lecture (zip, XML, Mammoth) : le processus
 * principal n'analyse jamais un document lui-même.
 */

export const ANALYSIS_VERSION = 1;

/** Limites de l'application : document de 64 Mo, image de 25 Mo (comme L04.03). */
export const APP_LIMITS: ImportLimits = {
  ...DEFAULT_LIMITS,
  maxDocxBytes: 64 * 1024 * 1024,
  maxResourceBytes: 25 * 1024 * 1024,
};

const lossSchema = z.strictObject({
  code: z.string(),
  label: z.string(),
  count: z.number().int().positive(),
});

const excludedSchema = z.strictObject({
  kind: z.enum([
    'macros',
    'ole',
    'external',
    'comments',
    'headers-footers',
    'textboxes',
    'equations',
    'fields',
    'links',
    'bookmarks',
    'shapes',
    'toc',
  ]),
  label: z.string(),
  count: z.number().int().positive(),
  names: z.array(z.string()).max(50),
});

const inventorySchema = z.strictObject({
  chapters: z.number().int(),
  scenes: z.number().int(),
  paragraphs: z.number().int(),
  headings: z.number().int(),
  lists: z.number().int(),
  tables: z.number().int(),
  images: z.number().int(),
  footnotes: z.number().int(),
  endnotes: z.number().int(),
  sceneBreaks: z.number().int(),
  sections: z.number().int(),
  comments: z.number().int(),
  trackedChanges: z.number().int(),
  characters: z.number().int(),
});

export const importReportSchema = z.strictObject({
  version: z.literal(ANALYSIS_VERSION),
  source: z.strictObject({
    sha256: z.string(),
    size: z.number().int(),
    title: z.string().optional(),
  }),
  inventory: inventorySchema,
  losses: z.array(lossSchema),
  excluded: z.array(excludedSchema),
  trackedChanges: z.strictObject({
    insertions: z.number().int(),
    deletions: z.number().int(),
    moves: z.number().int(),
    formatting: z.number().int(),
    authors: z.array(z.string()),
  }),
  noChapter: z.boolean(),
  textChecks: z.array(
    z.strictObject({
      part: z.string(),
      equal: z.boolean(),
      missing: z.number(),
      extra: z.number(),
    }),
  ),
  mammoth: z.strictObject({ available: z.boolean(), missing: z.number(), extra: z.number() }),
  /** Anomalies regroupées par code (le rapport reste petit, même pour un long roman). */
  anomalies: z
    .array(
      z.strictObject({
        code: z.string(),
        severity: z.enum(['blocking', 'major', 'minor', 'info']),
        message: z.string(),
        count: z.number().int().positive(),
      }),
    )
    .max(200),
  /** Faux tant qu'une anomalie bloquante (texte divergent…) existe. */
  activationAllowed: z.boolean(),
});

export type ImportReport = z.infer<typeof importReportSchema>;
