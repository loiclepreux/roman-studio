/**
 * Outils d'essai POC-01A : bac à sable isolé, écriture des corpus,
 * relecture depuis la base (le contrôle porte sur ce qui est activé).
 */
import { createHash } from 'node:crypto';
import type * as nodeFs from 'node:fs';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import { RevisionService } from '../../poc-03a-sqlite/src/services/revisionService.ts';
import { ProjectService } from '../../poc-03a-sqlite/src/services/projectService.ts';
import { NodeFileSystem, type FileSystem } from '../../poc-05-backup/src/fileSystem.ts';
import { createWorkspace } from '../../poc-05-backup/src/workspace/workspace.ts';
import { buildDocx, type DocSpec } from '../fixtures/generators/docxSpec.ts';
import type { Annex, Variant } from '../src/analyze.ts';
import { confirmImport, type ConfirmOptions } from '../src/activate.ts';
import type { ConvertedBlock } from '../src/convert/rsdoc.ts';
import { prepareImport, type PrepareOptions, type PreparedImport } from '../src/prepare.ts';
import { streamsOf, type Streams } from '../src/streams.ts';
import { openImportDatabase } from '../src/workspace.ts';

export const REPETITIONS = Number(process.env['POC01A_REPETITIONS'] ?? 10);

export interface Sandbox {
  root: string;
  runtime: string;
  workspace: string;
  fs: FileSystem;
  database: DatabaseSync;
  projectId: string;
}

export async function withSandbox<T>(operation: (sandbox: Sandbox) => Promise<T>): Promise<T> {
  const root = mkdtempSync(join(tmpdir(), 'rs-poc01a-'));
  const fs = new NodeFileSystem();
  const workspace = join(root, 'workspace');
  (await createWorkspace(fs, workspace)).close();
  const database = openImportDatabase(workspace);
  const projectId = new ProjectService(database).createProject('Projet fictif').id;
  const sandbox: Sandbox = {
    root,
    runtime: join(root, 'runtime'),
    workspace,
    fs,
    database,
    projectId,
  };
  await fs.mkdir(sandbox.runtime);
  try {
    return await operation(sandbox);
  } finally {
    database.close();
    rmSync(root, { recursive: true, force: true });
  }
}

export function writeDocument(sandbox: Sandbox, name: string, content: DocSpec | Buffer): string {
  const path = join(sandbox.root, name);
  writeFileSync(path, Buffer.isBuffer(content) ? content : buildDocx(content));
  return path;
}

export function prepare(
  sandbox: Sandbox,
  source: string,
  extra: Partial<PrepareOptions> = {},
): Promise<PreparedImport> {
  return prepareImport({
    fs: sandbox.fs,
    source,
    runtime: sandbox.runtime,
    compareMammoth: false,
    ...extra,
  });
}

export function confirm(
  sandbox: Sandbox,
  importId: string,
  extra: Partial<ConfirmOptions> = {},
): ReturnType<typeof confirmImport> {
  return confirmImport({
    fs: sandbox.fs,
    runtime: sandbox.runtime,
    workspace: sandbox.workspace,
    importId,
    projectId: sandbox.projectId,
    confirm: true,
    database: sandbox.database,
    ...extra,
  });
}

export function sha256(data: Buffer | string): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Contenu activé relu depuis SQLite : blocs de la révision + annexe enregistrée. */
export function activated(
  database: DatabaseSync,
  manuscriptId: string,
): {
  variant: Variant;
  streams: Streams;
  chapters: { title: string; scenes: number }[];
  report: Record<string, unknown>;
} {
  const snapshot = new RevisionService(database).readHead(manuscriptId);
  const row = database
    .prepare('SELECT annex, report FROM imports WHERE manuscript_id = ?')
    .get(manuscriptId);
  const annex = JSON.parse(String(row?.['annex'])) as Annex;
  const provenance = new Map(annex.blocks.map((block) => [block.id, block.provenance]));
  const blocks: ConvertedBlock[] = snapshot.chapters.flatMap((chapter) =>
    chapter.scenes.flatMap((scene) =>
      scene.blocks.map((block) => {
        const origin = provenance.get(block.id);
        if (!origin) throw new Error('Bloc sans provenance');
        return { id: block.id, node: block.node, provenance: origin };
      }),
    ),
  );
  const variant = { mode: 'final', blocks, annex } as unknown as Variant;
  return {
    variant,
    streams: streamsOf(variant),
    chapters: snapshot.chapters.map((chapter) => ({
      title: chapter.title,
      scenes: chapter.scenes.length,
    })),
    report: JSON.parse(String(row?.['report'])) as Record<string, unknown>,
  };
}

/** Empreinte de l'état SQLite et des ressources (comparaison avant / après). */
export function databaseState(database: DatabaseSync): string {
  const tables = [
    'projects',
    'manuscripts',
    'revisions',
    'blocks',
    'block_versions',
    'assets',
    'imports',
    'import_assets',
  ];
  return sha256(
    tables
      .map(
        (table) =>
          `${table}:${JSON.stringify(database.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all())}`,
      )
      .join('\n'),
  );
}

export function listTree(
  fs: Pick<typeof nodeFs, 'existsSync' | 'readdirSync'>,
  directory: string,
): string[] {
  if (!fs.existsSync(directory)) return [];
  return fs
    .readdirSync(directory, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort();
}
