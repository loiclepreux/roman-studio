/**
 * Espace de travail de l'auteur, tel que l'application le range (L04, L07) :
 *
 *     Documents\Roman Studio\
 *     ├── roman-studio.db (+ -wal, -shm)
 *     ├── ressources\<2 car.>\<empreinte>      images (L04.03)
 *     │   └── .retires\<empreinte>             image en cours d'effacement
 *     └── sources\<empreinte>.docx             documents Word importés (L07.02)
 *
 * Règle de cohérence (L04.03, L07.02) : un fichier est écrit sur disque
 * AVANT que la base le cite, et il ne change jamais. Toute photographie
 * cohérente de la base ne cite donc que des fichiers présents et
 * identiques. Une image effacée par l'auteur pendant la sauvegarde est
 * d'abord mise de côté (.retires) : elle y est encore lue.
 */
import { join } from 'node:path';
import { backup as sqliteBackup, DatabaseSync } from 'node:sqlite';

import { currentSchemaVersion } from '@roman-studio/database';

import { toBackupError } from './errors.ts';
import type { FileSystem } from './fileSystem.ts';
import type { Manifest } from './manifest.ts';

export interface WorkspaceLayout {
  /** Base de l'auteur (roman-studio.db). */
  readonly database: string;
  /** Dossier des images (ressources). */
  readonly assets: string;
  /** Dossier des documents importés (sources). */
  readonly sources: string;
}

const RETIRED_FOLDER = '.retires';
/** Plus grand entier admis : toutes les pages en une étape. */
const ALL_PAGES = 2_147_483_647;

/** Emplacements possibles d'une image : rangée, ou mise de côté pendant son effacement. */
export function assetCandidates(layout: WorkspaceLayout, sha256: string): string[] {
  return [
    join(layout.assets, sha256.slice(0, 2), sha256),
    join(layout.assets, RETIRED_FOLDER, sha256),
  ];
}

export function sourceFile(layout: WorkspaceLayout, sha256: string): string {
  return join(layout.sources, `${sha256}.docx`);
}

export interface CapturedFile {
  readonly sha256: string;
  readonly size: number;
}

export interface Capture {
  readonly assets: readonly CapturedFile[];
  readonly sources: readonly CapturedFile[];
  readonly statistics: Manifest['statistics'];
  readonly sqliteVersion: string;
  readonly schemaVersion: number;
}

/**
 * Copie cohérente de la base par l'API de sauvegarde de SQLite : les
 * transactions validées sont comprises, celles en cours exclues, et
 * l'écriture de l'auteur n'est jamais bloquée. La copie est rendue
 * autonome (un seul fichier, sans journal WAL).
 */
export async function copyDatabase(fs: FileSystem, source: string, target: string): Promise<void> {
  fs.check('sqlite', source);
  const database = new DatabaseSync(source, { readOnly: true, allowExtension: false });

  try {
    // Une seule étape (toutes les pages d'un coup) : copie sous une même
    // lecture, sans redémarrage si l'application écrit pendant la copie.
    // Le nombre de pages doit être un entier positif (Node 24 d'Electron).
    await sqliteBackup(database, target, { rate: ALL_PAGES });
  } catch (error) {
    throw toBackupError(error, 'IO_ERROR', 'Copie de la base impossible.');
  } finally {
    database.close();
  }

  const copy = new DatabaseSync(target, { allowExtension: false });

  try {
    copy.exec('PRAGMA journal_mode = DELETE');
  } finally {
    copy.close();
  }
}

/** Fichiers cités et décomptes, lus dans la COPIE de la base. */
export function readCapture(path: string): Capture {
  const database = new DatabaseSync(path, { readOnly: true, allowExtension: false });

  try {
    const count = (table: string): number =>
      Number(database.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get()?.['total']);
    const files = (sql: string): CapturedFile[] =>
      database
        .prepare(sql)
        .all()
        .map((row) => ({ sha256: String(row['sha256']), size: Number(row['size']) }));

    const assets = files('SELECT sha256, size FROM assets ORDER BY sha256');
    const sources = files(
      `SELECT source_sha256 AS sha256, MIN(source_size) AS size FROM imports
       GROUP BY source_sha256 ORDER BY source_sha256`,
    );

    return {
      assets,
      sources,
      statistics: {
        projects: count('projects'),
        manuscripts: count('manuscripts'),
        revisions: count('revisions'),
        snapshots: count('snapshots'),
        assets: assets.length,
        sources: sources.length,
      },
      sqliteVersion: String(database.prepare('SELECT sqlite_version() AS v').get()?.['v']),
      schemaVersion: currentSchemaVersion(database),
    };
  } finally {
    database.close();
  }
}
