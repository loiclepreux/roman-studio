/**
 * Manifeste versionné et fichier d'empreintes (repris du POC-05).
 *
 * Pas de référence circulaire : `checksums.json` contient l'empreinte de
 * chaque fichier de l'archive, y compris `manifest.json` ; le manifeste ne
 * contient aucune empreinte. L'empreinte de l'archive entière est gardée à
 * côté, dans `<archive>.sha256`. Ni titre, ni texte : des nombres seulement.
 */
import { z } from 'zod';

import {
  ASSETS_ENTRY,
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  CHECKSUMS_ENTRY,
  DATABASE_ENTRY,
  MANIFEST_ENTRY,
  SOURCES_ENTRY,
} from './config.ts';
import { BackupError } from './errors.ts';

const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u);

const isoUtc = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u)
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Date invalide');

const count = z.number().int().nonnegative();

export const FILE_ROLES = ['database', 'asset', 'source'] as const;
export type FileRole = (typeof FILE_ROLES)[number];

/** « restore » : sauvegarde de l'état actuel juste avant une restauration (L08.05). */
export const BACKUP_TRIGGERS = ['close', 'daily', 'manual', 'restore'] as const;
export type BackupTrigger = (typeof BACKUP_TRIGGERS)[number];

/** Rôle attendu d'une entrée, d'après son emplacement dans l'archive. */
export function roleOf(path: string): FileRole | undefined {
  if (path === DATABASE_ENTRY) {
    return 'database';
  }

  if (path.startsWith(`${ASSETS_ENTRY}/`)) {
    return 'asset';
  }

  if (path.startsWith(`${SOURCES_ENTRY}/`)) {
    return 'source';
  }

  return undefined;
}

export const manifestSchema = z
  .strictObject({
    format: z.literal(BACKUP_FORMAT),
    formatVersion: z.literal(BACKUP_FORMAT_VERSION),
    backupId: uuid,
    createdAt: isoUtc,
    trigger: z.enum(BACKUP_TRIGGERS),
    application: z.strictObject({ name: z.literal('Roman Studio'), version: z.string().min(1) }),
    database: z.strictObject({
      path: z.literal(DATABASE_ENTRY),
      engine: z.literal('sqlite'),
      engineVersion: z.string().min(1),
      schemaVersion: z.number().int().positive(),
    }),
    compression: z.strictObject({
      method: z.literal('deflate'),
      level: z.number().int().min(0).max(9),
    }),
    integrity: z.strictObject({
      algorithm: z.literal('sha256'),
      checksumsFile: z.literal(CHECKSUMS_ENTRY),
    }),
    files: z
      .array(
        z.strictObject({
          path: z.string().min(1).max(200),
          size: count,
          role: z.enum(FILE_ROLES),
        }),
      )
      .min(1),
    statistics: z.strictObject({
      projects: count,
      manuscripts: count,
      revisions: count,
      snapshots: count,
      assets: count,
      sources: count,
    }),
  })
  .superRefine((manifest, context) => {
    const seen = new Set<string>();

    for (const file of manifest.files) {
      if (seen.has(file.path)) {
        context.addIssue({ code: 'custom', message: 'Fichier déclaré deux fois.' });
      }
      seen.add(file.path);

      if (roleOf(file.path) !== file.role) {
        context.addIssue({ code: 'custom', message: 'Rôle de fichier incohérent.' });
      }
    }

    if (!seen.has(DATABASE_ENTRY)) {
      context.addIssue({ code: 'custom', message: 'Base de données non déclarée.' });
    }
  });

export const checksumsSchema = z.strictObject({
  algorithm: z.literal('sha256'),
  files: z
    .array(
      z.strictObject({
        path: z.string().min(1).max(200),
        size: count,
        sha256: z.string().regex(/^[0-9a-f]{64}$/u),
      }),
    )
    .min(2),
});

export type Manifest = z.infer<typeof manifestSchema>;
export type Checksums = z.infer<typeof checksumsSchema>;

function parseJson(bytes: Buffer, label: string): unknown {
  try {
    return JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    throw new BackupError('INVALID_MANIFEST', `${label} : JSON invalide.`, { cause: error });
  }
}

export function parseManifest(bytes: Buffer): Manifest {
  const value = parseJson(bytes, 'Manifeste');

  // Version de format : message dédié.
  if (
    typeof value === 'object' &&
    value !== null &&
    'formatVersion' in value &&
    typeof value.formatVersion === 'number' &&
    value.formatVersion !== BACKUP_FORMAT_VERSION
  ) {
    throw new BackupError('INCOMPATIBLE', 'Version du format de sauvegarde non prise en charge.');
  }

  const result = manifestSchema.safeParse(value);

  if (!result.success) {
    throw new BackupError('INVALID_MANIFEST', 'Manifeste invalide.', { cause: result.error });
  }

  return result.data;
}

export function parseChecksums(bytes: Buffer): Checksums {
  const result = checksumsSchema.safeParse(parseJson(bytes, 'Empreintes'));

  if (!result.success) {
    throw new BackupError('INVALID_MANIFEST', 'Fichier d’empreintes invalide.', {
      cause: result.error,
    });
  }

  const seen = new Set<string>();

  for (const file of result.data.files) {
    if (seen.has(file.path)) {
      throw new BackupError('INVALID_MANIFEST', 'Empreinte déclarée deux fois.');
    }
    seen.add(file.path);
  }

  if (!seen.has(MANIFEST_ENTRY)) {
    throw new BackupError('INVALID_MANIFEST', 'Empreinte du manifeste absente.');
  }

  return result.data;
}
