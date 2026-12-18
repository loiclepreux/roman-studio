import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { migrations, openDatabase, SqliteManuscriptStore } from '@roman-studio/database';

import { createBackup, type BackupOptions } from '../src/backup.ts';
import { NodeFileSystem } from '../src/fileSystem.ts';
import { validateArchive } from '../src/validator.ts';
import { MANUSCRIPT, textOf, type FictiveWorkspace } from './fixtures/workspace.ts';

export const sha256 = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

/** Sauvegarde de l'espace fictif ; options modifiables. */
export function backupOf(workspace: FictiveWorkspace, options: Partial<BackupOptions> = {}) {
  return createBackup({
    workspace: workspace.layout,
    destination: workspace.destination,
    createDestination: true,
    runtime: workspace.runtime,
    migrations,
    trigger: 'manual',
    appVersion: '0.1.0',
    ...options,
  });
}

/** Contenu du dossier (trié), ou [] s'il n'existe pas. */
export function list(directory: string): string[] {
  return existsSync(directory) ? readdirSync(directory).sort() : [];
}

/** Archives publiées (avec leur empreinte) dans le dossier des sauvegardes. */
export function published(directory: string): string[] {
  const names = list(directory);
  return names.filter((name) => name.endsWith('.rsbackup') && names.includes(`${name}.sha256`));
}

/** L'archive correspond à son empreinte .sha256. */
export function matchesChecksum(directory: string, name: string): boolean {
  const expected = readFileSync(join(directory, `${name}.sha256`), 'utf8').split(/\s+/u)[0];
  return sha256(readFileSync(join(directory, name))) === expected;
}

/**
 * Restauration d'essai dans un dossier temporaire : archive relue et
 * extraite en entier, puis texte du roman lu dans la base restaurée.
 */
export async function trialRestore(archive: string) {
  const target = mkdtempSync(join(tmpdir(), 'rs-poc-l08-restauration-'));
  const result = await validateArchive(new NodeFileSystem(), archive, {
    migrations,
    scratch: join(target, 'verification'),
    extractTo: join(target, 'espace'),
  });
  const database = openDatabase(join(target, 'espace', 'database', 'roman-studio.db'), {
    readOnly: true,
  });

  try {
    const text = textOf((await new SqliteManuscriptStore(database).head(MANUSCRIPT)).state);
    return { target, root: join(target, 'espace'), text, manifest: result.manifest };
  } finally {
    database.close();
  }
}
