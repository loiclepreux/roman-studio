import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';

import { z } from 'zod';

import { WORKSPACE_DATABASE } from './workspace.ts';

/**
 * Emplacement des romans choisi au premier lancement (L09.04 ;
 * REQ-FUN-076.03, D24).
 *
 * - Fichier `emplacement.json` des réglages de l'application (%APPDATA%),
 *   écrit en deux temps. Absent : Documents\Roman Studio, comme avant.
 * - Le choix n'est permis que tant que l'espace actuel ne contient aucun
 *   roman : il s'applique au redémarrage, rien n'est déplacé.
 * - Un dossier choisi doit être local (pas de chemin réseau), hors du
 *   dossier d'installation et des réglages de l'application, et vide ou
 *   déjà un espace Roman Studio.
 * - Au démarrage, un dossier choisi introuvable (disque débranché) n'est
 *   jamais recréé vide : l'application s'arrête avec un message.
 */

export const LOCATION_FILE = 'emplacement.json';

const locationSchema = z.strictObject({
  version: z.literal(1),
  workspace: z.string().min(1),
  /** Ancien espace vide, créé par cette installation : retiré au démarrage suivant. */
  cleanup: z.string().min(1).optional(),
  /** Premier démarrage après le choix : l'assistant reprend à l'étape suivante. */
  moved: z.boolean().optional(),
});

export type StoredLocation = z.infer<typeof locationSchema>;

export async function readLocation(userData: string): Promise<StoredLocation | undefined> {
  try {
    const parsed = locationSchema.safeParse(
      JSON.parse(await readFile(join(userData, LOCATION_FILE), 'utf8')),
    );
    return parsed.success && isAbsolute(parsed.data.workspace) ? parsed.data : undefined;
  } catch {
    return undefined;
  }
}

export async function writeLocation(userData: string, location: StoredLocation): Promise<void> {
  const target = join(userData, LOCATION_FILE);
  const temporary = `${target}.${randomUUID().slice(0, 8)}.tmp`;

  await mkdir(userData, { recursive: true });

  try {
    await writeFile(temporary, `${JSON.stringify(locationSchema.parse(location), null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
    });

    // Sous Windows, un antivirus peut garder le fichier un instant.
    for (let attempt = 1; ; attempt += 1) {
      try {
        await rename(temporary, target);
        return;
      } catch (error) {
        const code = (error as NodeJS.ErrnoException).code;
        if (attempt >= 5 || (code !== 'EPERM' && code !== 'EBUSY' && code !== 'EACCES')) {
          throw error;
        }
        await new Promise((done) => setTimeout(done, 100 * attempt));
      }
    }
  } finally {
    await rm(temporary, { force: true });
  }
}

export type LocationProblem =
  | 'NOT_ABSOLUTE'
  | 'NETWORK'
  | 'INSIDE_APPLICATION'
  | 'INSIDE_CURRENT'
  | 'NOT_EMPTY'
  | 'NOT_WRITABLE';

const MESSAGES: Record<LocationProblem, string> = {
  NOT_ABSOLUTE: 'Ce dossier ne peut pas être utilisé.',
  NETWORK:
    'Choisissez un dossier de cet ordinateur : un dossier réseau peut disparaître en cours d’écriture.',
  INSIDE_APPLICATION:
    'Choisissez un dossier hors du programme Roman Studio et de ses réglages (une mise à jour pourrait l’effacer).',
  INSIDE_CURRENT: 'Choisissez un dossier hors de l’espace actuel de Roman Studio.',
  NOT_EMPTY:
    'Ce dossier contient déjà des fichiers. Choisissez un dossier vide, ou un dossier Roman Studio existant.',
  NOT_WRITABLE: 'Roman Studio ne peut pas écrire dans ce dossier.',
};

export function locationMessage(problem: LocationProblem): string {
  return MESSAGES[problem];
}

const isWindows = process.platform === 'win32';
const comparable = (path: string) => {
  const absolute = resolve(path);
  return isWindows ? absolute.toLowerCase() : absolute;
};

/** `path` est `folder` ou un de ses sous-dossiers. */
export function isInside(folder: string, path: string): boolean {
  const rel = relative(comparable(folder), comparable(path));
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

export interface LocationContext {
  /** Espace actuel. */
  readonly current: string;
  /** Dossiers interdits : programme installé, réglages de l'application. */
  readonly forbidden: readonly string[];
}

/** Contrôle d'un dossier proposé ; undefined s'il convient. */
export async function checkLocation(
  path: string,
  context: LocationContext,
): Promise<LocationProblem | undefined> {
  if (/^(?:\\\\|\/\/)/u.test(path)) return 'NETWORK';
  if (!isAbsolute(path)) return 'NOT_ABSOLUTE';
  if (context.forbidden.some((folder) => isInside(folder, path))) return 'INSIDE_APPLICATION';
  if (isInside(context.current, path) || isInside(path, context.current)) {
    return comparable(path) === comparable(context.current) ? undefined : 'INSIDE_CURRENT';
  }

  try {
    const entries = await readdir(path);

    if (entries.length > 0 && !entries.includes(WORKSPACE_DATABASE)) return 'NOT_EMPTY';
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') return 'NOT_WRITABLE';
  }

  // Écriture d'essai : le dossier doit accepter des fichiers.
  const probe = join(path, `.roman-studio-essai-${randomUUID().slice(0, 8)}`);

  try {
    await mkdir(path, { recursive: true });
    await writeFile(probe, '', { flag: 'wx' });
    await rm(probe, { force: true });
  } catch {
    await rm(probe, { force: true }).catch(() => undefined);
    return 'NOT_WRITABLE';
  }

  return undefined;
}

/**
 * Au démarrage : retire l'ancien espace vide créé par cette installation
 * (choix d'un autre dossier au premier lancement). Seulement s'il n'a
 * jamais contenu de roman : on n'y trouve que les fichiers d'un espace neuf.
 */
const FRESH_ENTRIES = new Set([
  WORKSPACE_DATABASE,
  `${WORKSPACE_DATABASE}-wal`,
  `${WORKSPACE_DATABASE}-shm`,
  `${WORKSPACE_DATABASE}-journal`,
  'ressources',
  'sources',
  'Sauvegardes',
  'sauvegardes-migration',
]);

export async function removeFreshWorkspace(folder: string): Promise<boolean> {
  try {
    const entries = await readdir(folder);

    if (entries.some((entry) => !FRESH_ENTRIES.has(entry))) return false;

    for (const entry of ['ressources', 'sources']) {
      const inner = join(folder, entry);
      if (
        existsSync(inner) &&
        (await stat(inner)).isDirectory() &&
        (await readdir(inner)).length > 0
      ) {
        return false;
      }
    }

    await rm(folder, { recursive: true, force: true, maxRetries: 3 });
    return true;
  } catch {
    return false;
  }
}

/** Nom affiché d'un dossier (jamais le chemin complet, D46). */
export function folderName(path: string): string {
  return basename(path) || dirname(path);
}
