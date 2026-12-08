/**
 * Politique de destination POC-14A (PATH-001 à PATH-020, § 17.5.12).
 *
 * Une destination = un dossier absolu dans un espace autorisé + un nom
 * de fichier .pdf sûr sous Windows (règles appliquées sur toutes les
 * plateformes). Aucune écriture tant que la destination n'est pas
 * acceptée ; elle est revérifiée avant la publication (PATH-020).
 */
import { constants } from 'node:fs';
import { access } from 'node:fs/promises';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';

import type { FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { ExportError } from './errors.ts';

export interface Destination {
  directory: string;
  name: string;
}

export interface ResolvedDestination {
  directory: string;
  name: string;
  path: string;
}

/** Chemin complet maximal (MAX_PATH Windows, sans préfixe étendu). */
export const MAX_PATH = 259;

const RESERVED = /^(con|prn|aux|nul|com[0-9¹²³]|lpt[0-9¹²³])$/iu;
const WINDOWS_FORBIDDEN = /[<>:"|?*]/u;

function forbidden(
  rule: string,
  message: string,
  code:
    'DESTINATION_FORBIDDEN' | 'DESTINATION_UNAVAILABLE' | 'PERMISSION' = 'DESTINATION_FORBIDDEN',
): ExportError {
  return new ExportError(code, `Destination refusée (${rule}) : ${message}.`, { details: [rule] });
}

function hasControl(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if (code < 0x20 || code === 0x7f) return true;
  }
  return false;
}

/** Contrôle lexical du nom de fichier (aucun accès disque). */
export function checkFileName(name: string): void {
  if (name.trim() === '' || /^\.pdf$/iu.test(name.trim()))
    throw forbidden('PATH-004', 'nom de fichier vide');
  if (/[\\/]/u.test(name)) throw forbidden('PATH-009', 'séparateur ou traversée dans le nom');
  if (/^[^:]+:[^:]*/u.test(name) && name.includes(':'))
    throw forbidden('PATH-019', 'flux de données alternatif');
  if (WINDOWS_FORBIDDEN.test(name) || hasControl(name) || name.endsWith('.') || name.endsWith(' '))
    throw forbidden('PATH-006', 'caractère interdit par Windows');
  if (RESERVED.test((name.split('.')[0] ?? '').trim()))
    throw forbidden('PATH-005', 'nom réservé Windows');
  if (!/\.pdf$/iu.test(name)) throw forbidden('PATH-007', 'extension autre que .pdf');
}

function inside(root: string, path: string): boolean {
  const rel = relative(root, path);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

export async function resolveDestination(
  fs: FileSystem,
  destination: Destination,
  allowedRoots: readonly string[],
): Promise<ResolvedDestination> {
  const directory = destination.directory;
  if (directory.includes('\0') || destination.name.includes('\0'))
    throw forbidden('PATH-006', 'caractère nul');
  checkFileName(destination.name);
  if (/^(\\\\|\/\/)/u.test(directory) || /^\\\\\?\\UNC\\/iu.test(directory))
    throw forbidden('PATH-018', 'chemin réseau');
  if (directory.trim() === '' || !isAbsolute(directory))
    throw forbidden('PATH-008', 'chemin relatif');
  if (/(^|[\\/])\.\.([\\/]|$)/u.test(directory))
    throw forbidden('PATH-009', 'traversée de répertoire');
  const resolved = resolve(directory);
  const path = join(resolved, destination.name);
  if (path.length > MAX_PATH) throw forbidden('PATH-017', 'chemin excessivement long');
  const root = allowedRoots.map((item) => resolve(item)).find((item) => inside(item, resolved));
  if (root === undefined) throw forbidden('PATH-010', 'chemin absolu hors périmètre');

  // Liens symboliques et jonctions : chaque composant sous la racine autorisée.
  let current = root;
  for (const component of relative(root, resolved).split(sep).filter(Boolean)) {
    current = join(current, component);
    let stats;
    try {
      stats = await fs.lstat(current);
    } catch (error) {
      throw new ExportError(
        'DESTINATION_UNAVAILABLE',
        'Destination refusée (PATH-014) : répertoire inexistant.',
        { cause: error, details: ['PATH-014'] },
      );
    }
    if (stats.isSymbolicLink())
      throw forbidden(
        current === resolved
          ? process.platform === 'win32'
            ? 'PATH-012'
            : 'PATH-011'
          : 'PATH-013',
        'lien symbolique ou jonction dans le chemin',
      );
  }
  let stats;
  try {
    stats = await fs.stat(resolved);
  } catch (error) {
    throw new ExportError(
      'DESTINATION_UNAVAILABLE',
      'Destination refusée (PATH-014) : répertoire inexistant.',
      { cause: error, details: ['PATH-014'] },
    );
  }
  if (!stats.isDirectory())
    throw new ExportError(
      'DESTINATION_UNAVAILABLE',
      'Destination refusée (PATH-014) : ce n’est pas un répertoire.',
      { details: ['PATH-014'] },
    );
  try {
    fs.check('access', resolved);
    await access(resolved, constants.W_OK);
  } catch (error) {
    throw new ExportError(
      'PERMISSION',
      'Destination refusée (PATH-015) : répertoire sans permission d’écriture.',
      { cause: error, details: ['PATH-015'] },
    );
  }
  try {
    const target = await fs.lstat(path);
    if (target.isSymbolicLink())
      throw forbidden('PATH-011', 'le fichier de destination est un lien');
    if (!target.isFile()) throw forbidden('PATH-007', 'la destination n’est pas un fichier');
    try {
      fs.check('access', path);
      await access(path, constants.W_OK);
    } catch (error) {
      throw new ExportError(
        'PERMISSION',
        'Destination refusée (PATH-016) : fichier en lecture seule.',
        { cause: error, details: ['PATH-016'] },
      );
    }
  } catch (error) {
    if (error instanceof ExportError) throw error;
  }
  if (basename(path) !== destination.name || !path.startsWith(resolved + sep))
    throw forbidden('PATH-009', 'nom ambigu');
  return { directory: resolved, name: destination.name, path };
}

/** Fichier propriétaire d'un logiciel ouvert (« ~$… ») : destination verrouillée. */
export function lockNames(name: string): string[] {
  return [...new Set([`~$${name}`, `~$${name.slice(1)}`, `~$${name.slice(2)}`])];
}
