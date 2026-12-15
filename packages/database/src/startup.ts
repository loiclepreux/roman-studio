import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { openDatabase } from './connection.ts';
import { currentSchemaVersion, migrateDatabase, type Migration } from './migrations.ts';
import { isDiskFull, sqlitePrimaryCode } from './sqliteErrors.ts';

/**
 * Ouverture protégée de la base de l'auteur (L04.02b ; RM-077, A18).
 *
 * 1. Contrôle d'intégrité rapide (quick_check) à chaque ouverture, en
 *    lecture seule : une base abîmée n'est jamais modifiée ; l'erreur
 *    indique la dernière copie disponible. Aucune restauration automatique
 *    (elle demandera l'accord de l'auteur, avec les sauvegardes).
 * 2. Avant toute migration d'une base existante : copie complète (VACUUM
 *    INTO) dans un fichier « .partial », vérifiée (integrity_check, même
 *    version), puis renommée. Seules les 3 dernières copies sont gardées.
 *    Si la copie échoue, la migration n'a pas lieu.
 * 3. Les migrations s'appliquent en une seule transaction : interrompues,
 *    la base reste entièrement dans l'ancienne version, et la migration
 *    reprend au démarrage suivant.
 */

export const MIGRATION_BACKUPS_KEPT = 3;

const BACKUP_SUFFIX = '.db';
const PARTIAL_SUFFIX = '.partial';
/** Horodatage en tête : l'ordre alphabétique est l'ordre chronologique. */
const BACKUP_NAME = /^\d{4}-\d{2}-\d{2}T\d{2}-\d{2}-\d{2}-\d{3}Z_v\d+-vers-v\d+\.db$/u;

export type StartupFailureReason =
  'CORRUPTED' | 'BACKUP_FAILED' | 'DISK_FULL' | 'TOO_RECENT' | 'MIGRATION_FAILED' | 'OPEN_FAILED';

export class WorkspaceStartupError extends Error {
  override readonly name = 'WorkspaceStartupError';

  readonly reason: StartupFailureReason;

  /** Chemin de la dernière copie avant migration, s'il y en a une. */
  readonly latestBackup: string | undefined;

  constructor(
    reason: StartupFailureReason,
    latestBackup: string | undefined,
    options: { cause?: unknown } = {},
  ) {
    super(`Ouverture de la base refusée (${reason}).`, options);
    this.reason = reason;
    this.latestBackup = latestBackup;
  }
}

export interface OpenWorkspaceOptions {
  /** Dossier des copies avant migration. */
  readonly backupDirectory: string;
  readonly keep?: number;
  readonly now?: () => Date;
}

export interface OpenWorkspaceResult {
  readonly database: DatabaseSync;
  readonly schemaVersion: number;
  /** Versions appliquées pendant cette ouverture. */
  readonly applied: readonly number[];
  /** Copie faite avant la migration, s'il y en a eu une. */
  readonly backup: string | undefined;
}

/** Copies avant migration, de la plus ancienne à la plus récente. */
export function listMigrationBackups(directory: string): string[] {
  let names: string[];

  try {
    names = readdirSync(directory);
  } catch {
    return [];
  }

  return names
    .filter((name) => BACKUP_NAME.test(name))
    .sort()
    .map((name) => join(directory, name));
}

const latest = (directory: string) => listMigrationBackups(directory).at(-1);

const CORRUPTION_CODES = new Set([11 /* SQLITE_CORRUPT */, 26 /* SQLITE_NOTADB */]);

/** Contrôle rapide en lecture seule ; true si la base est saine. */
function quickCheck(path: string): boolean {
  let database: DatabaseSync | undefined;

  try {
    database = new DatabaseSync(path, { readOnly: true, allowExtension: false });
    const rows = database.prepare('PRAGMA quick_check').all();
    return rows.length === 1 && rows[0]?.['quick_check'] === 'ok';
  } catch (error) {
    if (CORRUPTION_CODES.has(sqlitePrimaryCode(error) ?? -1)) {
      return false;
    }

    throw error;
  } finally {
    database?.close();
  }
}

function stamp(date: Date): string {
  return date.toISOString().replace(/[:.]/gu, '-');
}

/** Copie vérifiée de la base ; renvoie son chemin. Rien n'est gardé en cas d'échec. */
function backupBeforeMigration(
  database: DatabaseSync,
  directory: string,
  from: number,
  to: number,
  now: Date,
  keep: number,
): string {
  mkdirSync(directory, { recursive: true });

  // Restes d'une copie interrompue : jamais pris pour une copie valide.
  for (const name of readdirSync(directory)) {
    if (name.endsWith(PARTIAL_SUFFIX)) {
      rmSync(join(directory, name), { force: true });
    }
  }

  const name = `${stamp(now)}_v${String(from)}-vers-v${String(to)}${BACKUP_SUFFIX}`;
  const target = join(directory, name);
  const partial = `${target}${PARTIAL_SUFFIX}`;

  try {
    database.exec(`VACUUM INTO '${partial.replaceAll("'", "''")}'`);

    const copy = new DatabaseSync(partial, { readOnly: true, allowExtension: false });

    try {
      const check = copy.prepare('PRAGMA integrity_check').all();

      if (check.length !== 1 || check[0]?.['integrity_check'] !== 'ok') {
        throw new Error('Copie avant migration invalide.');
      }

      if (currentSchemaVersion(copy) !== from) {
        throw new Error('Copie avant migration incomplète.');
      }
    } finally {
      copy.close();
    }

    renameSync(partial, target);
  } catch (error) {
    rmSync(partial, { force: true });
    throw error;
  }

  // Rotation : seules les copies les plus récentes sont gardées.
  const backups = listMigrationBackups(directory);

  for (const old of backups.slice(0, Math.max(0, backups.length - keep))) {
    rmSync(old, { force: true });
  }

  return target;
}

export function openWorkspaceDatabase(
  path: string,
  registry: readonly Migration[],
  options: OpenWorkspaceOptions,
): OpenWorkspaceResult {
  const directory = options.backupDirectory;
  const keep = Math.max(1, options.keep ?? MIGRATION_BACKUPS_KEPT);
  const existed = existsSync(path);

  if (existed) {
    let healthy: boolean;

    try {
      healthy = quickCheck(path);
    } catch (error) {
      throw new WorkspaceStartupError('OPEN_FAILED', latest(directory), { cause: error });
    }

    if (!healthy) {
      throw new WorkspaceStartupError('CORRUPTED', latest(directory));
    }
  }

  let database: DatabaseSync;

  try {
    database = openDatabase(path);
  } catch (error) {
    throw new WorkspaceStartupError(isDiskFull(error) ? 'DISK_FULL' : 'OPEN_FAILED', undefined, {
      cause: error,
    });
  }

  try {
    const from = currentSchemaVersion(database);
    const to = registry.length;

    if (from > to) {
      throw new WorkspaceStartupError('TOO_RECENT', latest(directory));
    }

    let backup: string | undefined;

    if (existed && from > 0 && from < to) {
      try {
        backup = backupBeforeMigration(
          database,
          directory,
          from,
          to,
          (options.now ?? (() => new Date()))(),
          keep,
        );
      } catch (error) {
        throw new WorkspaceStartupError(
          isDiskFull(error) ? 'DISK_FULL' : 'BACKUP_FAILED',
          latest(directory),
          { cause: error },
        );
      }
    }

    let applied: number[];

    try {
      applied = migrateDatabase(database, registry);
    } catch (error) {
      throw new WorkspaceStartupError(
        isDiskFull(error) ? 'DISK_FULL' : 'MIGRATION_FAILED',
        latest(directory),
        { cause: error },
      );
    }

    return { database, schemaVersion: currentSchemaVersion(database), applied, backup };
  } catch (error) {
    database.close();
    throw error;
  }
}
