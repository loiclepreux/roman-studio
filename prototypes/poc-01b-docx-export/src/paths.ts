/**
 * Politique de destination (PATH-001 à PATH-020).
 *
 * Une destination = un dossier autorisé + un nom de fichier .docx sûr.
 * Les règles Windows s'appliquent sur toutes les plateformes : un fichier
 * produit sous Linux doit rester ouvrable et déplaçable sous Windows.
 * Aucune écriture n'a lieu avant que la destination soit acceptée.
 */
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

const RESERVED: Record<string, string> = {
  CON: 'PATH-006',
  PRN: 'PATH-007',
  AUX: 'PATH-008',
  NUL: 'PATH-009',
};
const WINDOWS_FORBIDDEN = /[<>:"|?*]/u;

function forbidden(rule: string, message: string): ExportError {
  return new ExportError('DESTINATION_FORBIDDEN', `Destination refusée (${rule}) : ${message}.`, {
    details: [rule],
  });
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
  if (name.trim() === '' || /^\.docx$/iu.test(name))
    throw forbidden('PATH-002', 'nom de fichier vide');
  if (name.includes('\0')) throw forbidden('PATH-004', 'caractère nul');
  if (/[\\/]/u.test(name)) {
    if (name.includes('..')) {
      throw forbidden(
        name.includes('/') && name.includes('\\') ? 'PATH-015' : 'PATH-014',
        'traversée de chemin',
      );
    }
    throw forbidden('PATH-014', 'séparateur dans le nom de fichier');
  }
  if (/^[^:]+\.docx:[^:]*/iu.test(name) || /:[^:]*\$DATA$/iu.test(name))
    throw forbidden('PATH-019', 'flux de données alternatif');
  if (WINDOWS_FORBIDDEN.test(name) || hasControl(name))
    throw forbidden('PATH-005', 'caractère interdit par Windows');
  if (name.endsWith('.')) throw forbidden('PATH-012', 'point final');
  if (name.endsWith(' ')) throw forbidden('PATH-013', 'espace final');
  const stem = (name.split('.')[0] ?? '').trim().toUpperCase();
  const reserved = RESERVED[stem];
  if (reserved) throw forbidden(reserved, 'nom réservé Windows');
  if (/^COM[0-9¹²³]$/u.test(stem)) throw forbidden('PATH-010', 'nom réservé Windows');
  if (/^LPT[0-9¹²³]$/u.test(stem)) throw forbidden('PATH-011', 'nom réservé Windows');
  if (!/\.docx$/iu.test(name) || /\.docm$/iu.test(name))
    throw forbidden('PATH-003', 'extension autre que .docx');
  if (Buffer.byteLength(name, 'utf8') > 240)
    throw forbidden('PATH-002', 'nom de fichier trop long');
}

function isNetworkPath(path: string): boolean {
  return /^(\\\\|\/\/)/u.test(path) || /^\\\\\?\\UNC\\/iu.test(path);
}

function inside(root: string, path: string): boolean {
  const rel = relative(root, path);
  return rel === '' || (!rel.startsWith('..') && !isAbsolute(rel));
}

/**
 * Contrôle complet : nom, dossier absolu dans un espace autorisé,
 * absence de lien symbolique ou de jonction sur le chemin réel.
 */
export async function resolveDestination(
  fs: FileSystem,
  destination: Destination,
  allowedRoots: readonly string[],
): Promise<ResolvedDestination> {
  const directory = destination.directory;
  if (directory.trim() === '') throw forbidden('PATH-001', 'dossier de destination vide');
  if (directory.includes('\0')) throw forbidden('PATH-004', 'caractère nul');
  checkFileName(destination.name);
  if (isNetworkPath(directory)) throw forbidden('PATH-020', 'destination réseau');
  if (!isAbsolute(directory)) throw forbidden('PATH-016', 'dossier non absolu');
  if (/(^|[\\/])\.\.([\\/]|$)/u.test(directory)) {
    throw forbidden(
      directory.includes('/') && directory.includes('\\') ? 'PATH-015' : 'PATH-014',
      'traversée de chemin',
    );
  }
  const resolved = resolve(directory);
  const roots = await Promise.all(
    allowedRoots.map(async (root) => {
      try {
        return await fs.realpath(resolve(root));
      } catch {
        return resolve(root);
      }
    }),
  );
  if (!roots.some((root) => inside(root, resolved) || inside(resolve(root), resolved))) {
    throw forbidden('PATH-016', 'dossier hors des espaces autorisés');
  }

  let real: string;
  try {
    real = await fs.realpath(resolved);
  } catch (error) {
    throw new ExportError('DESTINATION_UNAVAILABLE', 'Dossier de destination introuvable.', {
      cause: error,
    });
  }
  if (real !== resolved) {
    // Un composant du chemin est un lien symbolique ou une jonction.
    let rule = 'PATH-017';
    let current = resolved;
    while (current !== resolve(current, '..')) {
      try {
        const stats = await fs.lstat(current);
        if (stats.isSymbolicLink()) {
          rule = process.platform === 'win32' ? 'PATH-018' : 'PATH-017';
          break;
        }
      } catch {
        break;
      }
      current = resolve(current, '..');
    }
    if (!roots.some((root) => inside(root, real)))
      throw forbidden(rule, 'lien vers un emplacement non autorisé');
    // Lien interne aux espaces autorisés : refusé quand même (chemin ambigu).
    throw forbidden(rule, 'lien symbolique ou jonction dans le chemin');
  }
  const stats = await fs.stat(real);
  if (!stats.isDirectory())
    throw new ExportError('DESTINATION_UNAVAILABLE', 'La destination n’est pas un dossier.');

  const path = join(real, destination.name);
  try {
    const target = await fs.lstat(path);
    if (target.isSymbolicLink())
      throw forbidden('PATH-017', 'le fichier de destination est un lien');
    if (!target.isFile()) throw forbidden('PATH-003', 'la destination n’est pas un fichier');
  } catch (error) {
    if (error instanceof ExportError) throw error;
  }
  if (basename(path) !== destination.name || !path.startsWith(real + sep))
    throw forbidden('PATH-014', 'nom ambigu');
  return { directory: real, name: destination.name, path };
}

/**
 * Noms possibles du fichier propriétaire de Word (« ~$… ») : Word remplace
 * 0, 1 ou 2 caractères du début selon la longueur du nom.
 */
export function wordLockNames(name: string): string[] {
  return [...new Set([`~$${name}`, `~$${name.slice(1)}`, `~$${name.slice(2)}`])];
}
