import { z } from 'zod';

import { AppError } from '@roman-studio/core';

/**
 * Annexe d'importation (L04.01c ; ARB-11, D14, D18).
 *
 * Une importation Word produit une révision de type « import » à laquelle
 * est rattachée une annexe immuable : tout ce que RS-DOC ne représente pas
 * (commentaires, liens, champs, en-têtes, provenance des blocs…), tel que
 * l'a défini POC-01A. Le détail de chaque rubrique sera figé avec
 * l'importateur (L07) ; ici, seule l'enveloppe est fixée et son contenu
 * borné : JSON simple, profondeur, longueur des textes et des listes.
 * Une adresse ou un chemin de l'annexe n'est qu'une donnée : rien n'est
 * jamais ouvert à partir d'elle.
 */

export const ANNEX_SCHEMA = 'rs-annex';
export const ANNEX_VERSION = 1;
export const ANNEX_MAX_BYTES = 16 * 1024 * 1024;

export const ANNEX_SECTIONS = [
  'blocks',
  'tables',
  'images',
  'notes',
  'comments',
  'bookmarks',
  'links',
  'fields',
  'headers',
  'footers',
  'textboxes',
  'equations',
  'toc',
  'sections',
  'ole',
  'shapes',
] as const;

const MAX_DEPTH = 8;
const MAX_STRING = 100_000;
const MAX_ITEMS = 200_000;

/** Contrôle qu'une valeur est du JSON simple et borné. */
function checkJson(value: unknown, depth: number): string | undefined {
  if (depth > MAX_DEPTH) {
    return 'profondeur excessive';
  }

  if (value === null || typeof value === 'boolean') {
    return undefined;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) ? undefined : 'nombre invalide';
  }

  if (typeof value === 'string') {
    return value.length <= MAX_STRING ? undefined : 'texte trop long';
  }

  if (Array.isArray(value)) {
    if (value.length > MAX_ITEMS) {
      return 'liste trop longue';
    }

    for (const item of value) {
      const problem = checkJson(item, depth + 1);

      if (problem !== undefined) {
        return problem;
      }
    }

    return undefined;
  }

  if (typeof value === 'object' && Object.getPrototypeOf(value) === Object.prototype) {
    for (const [key, item] of Object.entries(value)) {
      if (key.length > 100) {
        return 'clé trop longue';
      }

      const problem = checkJson(item, depth + 1);

      if (problem !== undefined) {
        return problem;
      }
    }

    return undefined;
  }

  return 'valeur non JSON';
}

const jsonValue = z.unknown().superRefine((value, context) => {
  const problem = checkJson(value, 0);

  if (problem !== undefined) {
    context.addIssue({ code: 'custom', message: `Annexe invalide : ${problem}.` });
  }
});

export const importAnnexSchema = z.strictObject({
  schema: z.literal(ANNEX_SCHEMA),
  version: z.literal(ANNEX_VERSION),
  source: z.strictObject({
    name: z.string().min(1).max(255),
    sha256: z.string().regex(/^[0-9a-f]{64}$/u),
  }),
  content: z.partialRecord(z.enum(ANNEX_SECTIONS), jsonValue),
});

export type ImportAnnex = z.infer<typeof importAnnexSchema>;

/** Valide une annexe, taille comprise ; INVALID sinon. */
export function parseImportAnnex(value: unknown): ImportAnnex {
  const parsed = importAnnexSchema.safeParse(value);

  if (!parsed.success) {
    throw new AppError('INVALID', 'Annexe d’importation invalide.', { cause: parsed.error });
  }

  if (new TextEncoder().encode(JSON.stringify(parsed.data)).byteLength > ANNEX_MAX_BYTES) {
    throw new AppError('INVALID', 'Annexe d’importation trop volumineuse.');
  }

  return parsed.data;
}
