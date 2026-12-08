/**
 * Manifeste versionné et fichier d'empreintes (BKP-008, BKP-011, BKP-015).
 *
 * Pas de référence circulaire : `checksums.json` contient l'empreinte de
 * chaque fichier de l'archive, y compris `manifest.json` ; le manifeste ne
 * contient aucune empreinte. L'empreinte de l'archive complète est
 * conservée à côté, dans `<archive>.sha256` (§ 19 du protocole).
 */
import { z } from 'zod';

import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  CHECKSUMS_ENTRY,
  DATABASE_ENTRY,
  MANIFEST_ENTRY,
  WORKSPACE_SCHEMA_VERSION,
} from './config.ts';
import { BackupError } from './errors.ts';

const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u);

const isoUtc = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/u)
  .refine((value) => !Number.isNaN(Date.parse(value)), 'Date invalide');

const relativePath = z.string().min(1).max(400);

export const FILE_ROLES = ['database', 'asset', 'metadata'] as const;

export const manifestSchema = z
  .strictObject({
    format: z.literal(BACKUP_FORMAT),
    formatVersion: z.literal(BACKUP_FORMAT_VERSION),
    backupId: uuid,
    createdAt: isoUtc,
    type: z.literal('full'),
    scope: z.literal('workspace'),
    application: z.strictObject({ name: z.literal('Roman Studio'), version: z.string().min(1) }),
    database: z.strictObject({
      path: z.literal(DATABASE_ENTRY),
      engine: z.literal('sqlite'),
      engineVersion: z.string().min(1),
      schemaVersion: z.literal(WORKSPACE_SCHEMA_VERSION),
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
          path: relativePath,
          size: z.number().int().nonnegative(),
          role: z.enum(FILE_ROLES),
        }),
      )
      .min(1),
    statistics: z.strictObject({
      projects: z.number().int().nonnegative(),
      manuscripts: z.number().int().nonnegative(),
      revisions: z.number().int().nonnegative(),
      snapshots: z.number().int().nonnegative(),
      blocks: z.number().int().nonnegative(),
      assets: z.number().int().nonnegative(),
    }),
  })
  .superRefine((manifest, context) => {
    const seen = new Set<string>();

    for (const file of manifest.files) {
      if (seen.has(file.path)) {
        context.addIssue({ code: 'custom', message: `Fichier déclaré deux fois : ${file.path}` });
      }
      seen.add(file.path);
    }

    if (!manifest.files.some((file) => file.path === DATABASE_ENTRY && file.role === 'database')) {
      context.addIssue({ code: 'custom', message: 'Base de données non déclarée.' });
    }
  });

export const checksumsSchema = z.strictObject({
  algorithm: z.literal('sha256'),
  files: z
    .array(
      z.strictObject({
        path: relativePath,
        size: z.number().int().nonnegative(),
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

  // Version de format : message dédié (BKP-021).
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
    const issue = result.error.issues[0];
    throw new BackupError(
      'INVALID_MANIFEST',
      `Manifeste invalide — ${issue ? `${issue.path.join('.') || '(racine)'} : ${issue.message}` : ''}`,
      { cause: result.error },
    );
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
