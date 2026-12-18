/**
 * Noms admis dans une archive (repris du POC-05, BKP-069 à BKP-073).
 *
 * Les noms d'entrée sont validés avant toute écriture sur disque. Au-delà
 * des règles générales du prototype (chemins relatifs portables, sûrs sous
 * Windows comme sous Unix), seule la forme exacte des fichiers d'un espace
 * Roman Studio est admise.
 */
import { dirname, isAbsolute, relative, resolve } from 'node:path';

import {
  ASSETS_ENTRY,
  CHECKSUMS_ENTRY,
  DATABASE_ENTRY,
  MANIFEST_ENTRY,
  SOURCES_ENTRY,
  type ExtractionLimits,
} from './config.ts';

const RESERVED = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])(\..*)?$/iu;
const FORBIDDEN_CHARS = /[<>:"|?*]/u;
const ASSET_NAME = new RegExp(`^${ASSETS_ENTRY}/([0-9a-f]{2})/([0-9a-f]{64})$`, 'u');
const SOURCE_NAME = new RegExp(`^${SOURCES_ENTRY}/([0-9a-f]{64})\\.docx$`, 'u');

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

/** Empreinte d'une image d'après son nom d'entrée, sinon undefined. */
export function assetOfEntry(name: string): string | undefined {
  const match = ASSET_NAME.exec(name);
  return match?.[2] !== undefined && match[2].startsWith(match[1] ?? '') ? match[2] : undefined;
}

/** Empreinte d'un document importé d'après son nom d'entrée, sinon undefined. */
export function sourceOfEntry(name: string): string | undefined {
  return SOURCE_NAME.exec(name)?.[1];
}

export function assetEntry(sha256: string): string {
  return `${ASSETS_ENTRY}/${sha256.slice(0, 2)}/${sha256}`;
}

export function sourceEntry(sha256: string): string {
  return `${SOURCES_ENTRY}/${sha256}.docx`;
}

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
    return 'séparateur Windows';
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

  if (
    name !== MANIFEST_ENTRY &&
    name !== CHECKSUMS_ENTRY &&
    name !== DATABASE_ENTRY &&
    assetOfEntry(name) === undefined &&
    sourceOfEntry(name) === undefined
  ) {
    return 'fichier non autorisé dans l’archive';
  }

  return null;
}

/**
 * Collisions dans un ensemble de noms : doublons exacts, doublons à la
 * casse près (NTFS), fichier portant le nom d'un répertoire.
 */
export function collisionViolation(names: readonly string[]): string | null {
  const folded = new Set<string>();

  for (const name of names) {
    const key = name.toLowerCase();

    if (folded.has(key)) {
      return 'entrée dupliquée';
    }

    folded.add(key);
  }

  for (const name of folded) {
    let parent = dirname(name);

    while (parent !== '.' && parent !== '/') {
      if (folded.has(parent)) {
        return 'collision fichier / répertoire';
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
