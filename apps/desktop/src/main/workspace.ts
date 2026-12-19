import { isAbsolute, join } from 'node:path';

/**
 * Espace de travail de l'auteur (L04.01b ; D24, REQ-FUN-014.01) : la base
 * des romans est dans Documents\Roman Studio ; réglages et journaux restent
 * dans le dossier de l'application (%APPDATA%\Roman Studio).
 *
 * L'option de ligne de commande --rs-workspace=<chemin absolu> remplace
 * cet emplacement : elle sert aux essais et aux vérifications, qui ne
 * doivent jamais écrire dans les vrais Documents. Un emplacement choisi
 * dans l'assistant initial (L09.04 ; REQ-FUN-076.03, workspaceLocation.ts)
 * l'emporte sur les deux.
 */

export const WORKSPACE_FOLDER = 'Roman Studio';
export const WORKSPACE_DATABASE = 'roman-studio.db';
export const WORKSPACE_SWITCH = 'rs-workspace';
/** Copies faites avant chaque migration (L04.02b, RM-077). */
export const MIGRATION_BACKUP_FOLDER = 'sauvegardes-migration';
/** Sauvegardes complètes .rsbackup (L08.03 ; REQ-FUN-073.01). */
export const BACKUP_FOLDER = 'Sauvegardes';

export function workspaceDirectory(documents: string, override: string): string {
  return override !== '' && isAbsolute(override) ? override : join(documents, WORKSPACE_FOLDER);
}

export function workspaceDatabasePath(documents: string, override: string): string {
  return join(workspaceDirectory(documents, override), WORKSPACE_DATABASE);
}

export function workspaceMigrationBackupDirectory(documents: string, override: string): string {
  return join(workspaceDirectory(documents, override), MIGRATION_BACKUP_FOLDER);
}

export function workspaceBackupDirectory(documents: string, override: string): string {
  return join(workspaceDirectory(documents, override), BACKUP_FOLDER);
}
