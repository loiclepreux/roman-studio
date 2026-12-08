import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import yauzl from 'yauzl';

import { generateWorkspace, type ProfileName } from '../fixtures/generators/workspaceCorpus.ts';
import { createBackup, type BackupResult } from '../src/backupService.ts';
import type { ExtractionLimits } from '../src/config.ts';
import { NodeFileSystem, type FileSystem } from '../src/fileSystem.ts';
import { buildZip, type RawEntry } from './zipBuilder.ts';

/** Profil de limites réduit pour les essais (profil « réduit » du protocole). */
export const TEST_LIMITS: ExtractionLimits = {
  maxEntries: 2000,
  maxEntryBytes: 256 * 1024 * 1024,
  maxTotalBytes: 256 * 1024 * 1024,
  maxCompressionRatio: 100,
  ratioCheckMinBytes: 64 * 1024,
  maxPathLength: 200,
  maxDepth: 16,
};

export interface Sandbox {
  root: string;
  workspace: string;
  backups: string;
  runtime: string;
  fs: FileSystem;
}

export async function withSandbox<T>(operation: (sandbox: Sandbox) => Promise<T>): Promise<T> {
  const root = mkdtempSync(join(tmpdir(), 'rs-poc05-'));
  const fs = new NodeFileSystem();
  const sandbox: Sandbox = {
    root,
    workspace: join(root, 'active'),
    backups: join(root, 'backups'),
    runtime: join(root, 'runtime'),
    fs,
  };

  await fs.mkdir(sandbox.backups);
  await fs.mkdir(sandbox.runtime);

  try {
    return await operation(sandbox);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

export async function seed(
  sandbox: Sandbox,
  profile: ProfileName = 'minimal',
  assetScale = 0.05,
  structureScale = 1,
  seedValue = 20261208,
): Promise<void> {
  await generateWorkspace(sandbox.fs, sandbox.workspace, profile, {
    assetScale,
    structureScale,
    seed: seedValue,
  });
}

export function backupOf(
  sandbox: Sandbox,
  extra: Partial<Parameters<typeof createBackup>[0]> = {},
): Promise<BackupResult> {
  return createBackup({
    fs: sandbox.fs,
    workspace: sandbox.workspace,
    destination: sandbox.backups,
    runtime: sandbox.runtime,
    allowedRoots: [sandbox.root],
    limits: TEST_LIMITS,
    ...extra,
  });
}

// -----------------------------------------------------------------------------
// Oracle indépendant (§ 19) : ne réutilise aucun code du service testé.

function sha256(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

function walk(directory: string): string[] {
  const files: string[] = [];

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(path));
    } else {
      files.push(path);
    }
  }

  return files;
}

export interface WorkspaceFingerprint {
  tables: Record<string, string>;
  files: Record<string, string>;
  integrity: string;
  foreignKeyViolations: number;
}

/**
 * Empreinte logique d'un espace : contenu de chaque table (lignes triées),
 * empreinte binaire de chaque ressource et métadonnée.
 */
export function fingerprint(workspace: string): WorkspaceFingerprint {
  const database = new DatabaseSync(join(workspace, 'database', 'roman-studio.sqlite'), {
    readOnly: true,
  });

  try {
    const tables: Record<string, string> = {};
    const names = database
      .prepare(
        `SELECT name FROM sqlite_schema WHERE type = 'table'
         AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'search_index_%' ORDER BY name`,
      )
      .all()
      .map((row) => String(row['name']));

    for (const name of names) {
      const rows = database
        .prepare(
          name === 'search_index' ? 'SELECT rowid, * FROM search_index' : `SELECT * FROM ${name}`,
        )
        .all()
        .map((row) => JSON.stringify(row))
        .sort();
      tables[name] = sha256(Buffer.from(rows.join('\n')));
    }

    const files: Record<string, string> = {};

    for (const path of walk(workspace)) {
      const name = relative(workspace, path).split(sep).join('/');

      if (name.startsWith('database/') || name === '.capture.lock') {
        continue;
      }

      files[name] = sha256(readFileSync(path));
    }

    return {
      tables,
      files,
      integrity: String(database.prepare('PRAGMA integrity_check').get()?.['integrity_check']),
      foreignKeyViolations: database.prepare('PRAGMA foreign_key_check').all().length,
    };
  } finally {
    database.close();
  }
}

export function listFiles(directory: string): string[] {
  try {
    return walk(directory)
      .map((path) => relative(directory, path).split(sep).join('/'))
      .sort();
  } catch {
    return [];
  }
}

export function fileSize(path: string): number {
  return statSync(path).size;
}

// -----------------------------------------------------------------------------
// Manipulation d'archives (construction de variantes)

export async function readZip(path: string): Promise<Map<string, Buffer>> {
  const zip = await yauzl.openPromise(path, { lazyEntries: true, autoClose: false });
  const entries = new Map<string, Buffer>();

  for await (const entry of zip.eachEntry()) {
    const chunks: Buffer[] = [];
    for await (const chunk of await zip.openReadStreamPromise(entry)) {
      chunks.push(chunk as Buffer);
    }
    entries.set(entry.fileName, Buffer.concat(chunks));
  }

  zip.close();
  return entries;
}

/** Recalcule checksums.json (et la taille du manifeste) après modification. */
export function resign(
  entries: Map<string, Buffer>,
  options: { manifest?: boolean } = {},
): Map<string, Buffer> {
  const result = new Map(entries);

  if (options.manifest !== false && result.has('manifest.json')) {
    try {
      const manifest = JSON.parse(
        (result.get('manifest.json') ?? Buffer.alloc(0)).toString('utf8'),
      ) as {
        files?: { path: string; size: number }[];
      };
      if (Array.isArray(manifest.files)) {
        for (const file of manifest.files) {
          const data = result.get(file.path);
          if (data) {
            file.size = data.length;
          }
        }
        result.set('manifest.json', Buffer.from(JSON.stringify(manifest, null, 2)));
      }
    } catch {
      // Manifeste volontairement invalide : laissé tel quel.
    }
  }

  const files = [...result.entries()]
    .filter(([name]) => name !== 'checksums.json')
    .map(([path, data]) => ({ path, size: data.length, sha256: sha256(data) }));
  result.set(
    'checksums.json',
    Buffer.from(JSON.stringify({ algorithm: 'sha256', files }, null, 2)),
  );
  return result;
}

export function toZip(
  entries: Map<string, Buffer>,
  overrides: Partial<RawEntry> & { only?: string } = {},
): Buffer {
  return buildZip(
    [...entries.entries()].map(([name, data]) => ({
      name,
      data,
      ...(overrides.only === undefined || overrides.only === name ? overrides : {}),
    })),
  );
}

export function cleanupDirectory(path: string): void {
  rmSync(path, { recursive: true, force: true });
}
