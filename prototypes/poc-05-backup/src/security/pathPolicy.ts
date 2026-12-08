/**
 * Politique d'extraction (BKP-069 à BKP-073, CORPUS-011).
 *
 * Les noms d'entrée sont validés comme des chemins relatifs portables,
 * sûrs sous Windows comme sous Unix, avant toute écriture sur disque.
 */
import { dirname, isAbsolute, relative, resolve } from 'node:path';

import type { ExtractionLimits } from '../config.ts';
import { BackupError } from '../errors.ts';
import type { FileSystem } from '../fileSystem.ts';

const RESERVED = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(\..*)?$/iu;
const FORBIDDEN_CHARS = /[<>:"|?*]/u;

/** Caractères de contrôle (U+0000 à U+001F, U+007F) interdits dans les noms. */
function hasControlCharacter(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }
  return false;
}
const ALLOWED_ROOTS = ['database/', 'assets/', 'metadata/'];
const ALLOWED_FILES = new Set(['manifest.json', 'checksums.json']);

/** Raison du rejet d'un nom d'entrée, ou `null` s'il est sûr. */
export function entryNameViolation(name: string, limits: ExtractionLimits): string | null {
  if (name.length === 0) {
    return 'nom vide';
  }

  if (name.startsWith('\\\\') || name.startsWith('//')) {
    return 'chemin réseau UNC';
  }

  if (/^[a-zA-Z]:/u.test(name)) {
    return 'lettre de lecteur';
  }

  if (name.startsWith('/') || name.startsWith('\\')) {
    return 'chemin absolu';
  }

  if (name.includes('\\')) {
    return 'séparateur Windows ou séparateurs mixtes';
  }

  if (name.length > limits.maxPathLength) {
    return 'chemin trop long';
  }

  const segments = name.split('/');

  if (segments.length > limits.maxDepth) {
    return 'profondeur excessive';
  }

  for (const segment of segments) {
    if (segment === '..' || segment === '.') {
      return 'traversée de répertoires';
    }

    if (segment === '') {
      return 'segment vide';
    }

    if (segment.includes(':')) {
      return 'flux de données alternatif NTFS';
    }

    if (FORBIDDEN_CHARS.test(segment) || hasControlCharacter(segment)) {
      return 'caractère interdit';
    }

    if (RESERVED.test(segment)) {
      return 'nom réservé Windows';
    }

    if (/[ .]$/u.test(segment)) {
      return 'espace ou point final';
    }
  }

  if (!ALLOWED_FILES.has(name) && !ALLOWED_ROOTS.some((root) => name.startsWith(root))) {
    return 'emplacement non autorisé dans l’archive';
  }

  // Seule la base principale peut être restaurée dans database/ : un
  // journal WAL ou un fichier annexe pourrait altérer la base (SEC-024).
  if (name.startsWith('database/') && name !== 'database/roman-studio.sqlite') {
    return 'fichier de base de données non autorisé';
  }

  return null;
}

/**
 * Collisions dans un ensemble de noms : doublons exacts, doublons à la
 * casse près (NTFS), fichier portant le nom d'un répertoire.
 */
export function collisionViolation(names: readonly string[]): string | null {
  const exact = new Set<string>();
  const folded = new Set<string>();

  for (const name of names) {
    if (exact.has(name)) {
      return `entrée dupliquée : ${name}`;
    }

    const key = name.toLowerCase();

    if (folded.has(key)) {
      return `collision de casse : ${name}`;
    }

    exact.add(name);
    folded.add(key);
  }

  for (const name of folded) {
    let parent = dirname(name);

    while (parent !== '.' && parent !== '/') {
      if (folded.has(parent)) {
        return `collision fichier / répertoire : ${parent}`;
      }
      parent = dirname(parent);
    }
  }

  return null;
}

/** Vrai si `child` est `parent` ou se trouve à l'intérieur. */
export function isInside(parent: string, child: string): boolean {
  const path = relative(resolve(parent), resolve(child));
  return path === '' || (!path.startsWith('..') && !isAbsolute(path));
}

/**
 * Destination autorisée (BKP-025, BKP-076, SEC-008, SEC-025) :
 * à l'intérieur d'une racine autorisée, une fois tous les liens
 * symboliques et jonctions résolus.
 */
export async function assertAllowedPath(
  fs: FileSystem,
  path: string,
  allowedRoots: readonly string[],
  label: string,
): Promise<string> {
  const absolute = resolve(path);

  if (!allowedRoots.some((root) => isInside(root, absolute))) {
    throw new BackupError('DESTINATION_FORBIDDEN', `${label} hors des emplacements autorisés.`);
  }

  // Résout le plus long préfixe existant : un lien ou une jonction dans le
  // chemin ne doit pas mener hors des racines autorisées.
  let existing = absolute;

  while (!(await fs.exists(existing))) {
    const parent = dirname(existing);
    if (parent === existing) {
      break;
    }
    existing = parent;
  }

  const real = await fs.realpath(existing);
  const realRoots = await Promise.all(
    allowedRoots.map(async (root) => ((await fs.exists(root)) ? fs.realpath(root) : resolve(root))),
  );

  if (!realRoots.some((root) => isInside(root, real))) {
    throw new BackupError(
      'DESTINATION_FORBIDDEN',
      `${label} : lien symbolique ou jonction vers un emplacement non autorisé.`,
    );
  }

  return absolute;
}
