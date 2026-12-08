/**
 * Source d'exportation : instantané immuable d'une révision déterminée
 * (EXP-DOCX-001 à 010). Lu depuis SQLite (POC-03A, empreintes de blocs
 * vérifiées) ou depuis un fichier JSON, puis entièrement validé :
 * schéma, identifiants, blocs RS-DOC, empreintes, manifeste, structure,
 * références de l'annexe (D14) et des ressources.
 */
import { readFile } from 'node:fs/promises';
import type { DatabaseSync } from 'node:sqlite';

import { z } from 'zod';

import {
  canonicalJson,
  parseRsBlock,
  RS_BLOCK_SCHEMA,
  RS_BLOCK_VERSION,
  sha256,
  type BlockNode,
} from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import { RevisionService } from '../../poc-03a-sqlite/src/services/revisionService.ts';
import type { Annex } from '../../poc-01a-docx-import/src/analyze.ts';
import type { ExportLimits } from './config.ts';
import { ExportError } from './errors.ts';

const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u);
const hex64 = z.string().regex(/^[0-9a-f]{64}$/u);

export const SOURCE_SCHEMA = 'rs-doc-source';
export const SOURCE_VERSION = 1;

const annexSchema = z
  .object({
    blocks: z.array(
      z.object({ id: z.string(), provenance: z.object({ source: z.string() }).loose() }),
    ),
    tables: z.array(
      z
        .object({
          rows: z.array(
            z.object({ cells: z.array(z.object({ blockIds: z.array(z.string()) }).loose()) }),
          ),
        })
        .loose(),
    ),
    images: z.array(z.object({ status: z.string() }).loose()),
    notes: z.array(
      z.object({ kind: z.enum(['footnote', 'endnote']), id: z.string(), text: z.string() }).loose(),
    ),
    comments: z.array(z.object({ id: z.string(), author: z.string(), text: z.string() }).loose()),
  })
  .loose();

export const sourceSchema = z.strictObject({
  schema: z.literal(SOURCE_SCHEMA),
  version: z.literal(SOURCE_VERSION),
  projectId: uuid,
  manuscriptId: uuid,
  revision: z.strictObject({ id: uuid, manuscriptId: uuid, sequence: z.number().int().positive() }),
  title: z.string().min(1).max(200),
  chapters: z.array(
    z.strictObject({
      id: uuid,
      title: z.string().max(200),
      scenes: z.array(
        z.strictObject({ id: uuid, title: z.string().max(200), blockIds: z.array(uuid) }),
      ),
    }),
  ),
  blocks: z.array(
    z.strictObject({ id: uuid, manuscriptId: uuid, hash: hex64, block: z.unknown() }),
  ),
  manifest: z.strictObject({ blockCount: z.number().int().nonnegative(), sha256: hex64 }),
  annex: annexSchema.nullable(),
  resources: z.array(
    z.strictObject({
      id: uuid,
      projectId: uuid,
      path: z.string().min(1),
      size: z.number().int().nonnegative(),
      sha256: hex64,
      mime: z.string(),
    }),
  ),
});

export type SourceDocument = z.infer<typeof sourceSchema>;
export type SourceResource = SourceDocument['resources'][number];

export interface ValidatedSource {
  document: SourceDocument;
  /** Blocs validés par identifiant (nœud RS-DOC). */
  nodes: Map<string, BlockNode>;
  /** Ordre documentaire : identifiants dans l'ordre chapitres → scènes → blocs. */
  order: string[];
  annex: Annex | null;
  /** Empreinte canonique de la source (liée à la confirmation). */
  sha256: string;
  depth: number;
}

function invalid(rule: string, message: string): ExportError {
  return new ExportError('SOURCE_INVALID', `Source invalide (${rule}) : ${message}.`, {
    details: [rule],
  });
}

export function manifestDigest(blocks: readonly { id: string; hash: string }[]): string {
  return sha256(blocks.map((block) => `${block.id}:${block.hash}`).join('\n'));
}

/** Profondeur structurelle : imbrication des tableaux (annexe) + listes. */
function structuralDepth(annex: Annex | null): number {
  if (!annex) return 1;
  let max = 1;
  annex.tables.forEach((_table, index) => {
    let depth = 1;
    let current = annex.tables[index]?.parent?.table;
    const seen = new Set<number>([index]);
    while (current !== undefined) {
      if (seen.has(current)) throw invalid('RSD-014', 'cycle structurel dans les tableaux');
      seen.add(current);
      depth += 1;
      current = annex.tables[current]?.parent?.table;
    }
    max = Math.max(max, depth + 1);
  });
  return max;
}

export function validateSource(raw: unknown, limits: ExportLimits): ValidatedSource {
  const serialized = JSON.stringify(raw ?? null);
  if (Buffer.byteLength(serialized) > limits.maxSourceBytes) {
    throw new ExportError('LIMIT_EXCEEDED', 'Source RS-DOC trop volumineuse.', {
      details: ['LIM-SOURCE'],
    });
  }

  const parsed = sourceSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const path = issue?.path.join('.') ?? '';
    const rule =
      path === 'version' || path === 'schema'
        ? 'RSD-003'
        : path === 'manifest'
          ? 'RSD-015'
          : /^(projectId|manuscriptId|revision\.id)$/u.test(path) || /\.id$/u.test(path)
            ? path.startsWith('projectId')
              ? 'RSD-006'
              : path.startsWith('manuscriptId')
                ? 'RSD-007'
                : path.startsWith('revision')
                  ? 'RSD-008'
                  : 'RSD-005'
            : issue?.code === 'invalid_type' && issue.message.includes('undefined')
              ? 'RSD-004'
              : 'RSD-005';
    throw invalid(rule, `schéma non respecté (${path || 'racine'})`);
  }
  const document = parsed.data;

  if (document.revision.manuscriptId !== document.manuscriptId)
    throw invalid('RSD-019', 'révision d’un autre manuscrit');
  if (document.blocks.length > limits.maxBlocks) {
    throw new ExportError('LIMIT_EXCEEDED', 'Nombre de blocs excessif.', {
      details: ['LIM-BLOCKS'],
    });
  }

  // Blocs : schéma RS-DOC, types autorisés, empreintes, unicité, appartenance.
  const nodes = new Map<string, BlockNode>();
  for (const entry of document.blocks) {
    if (nodes.has(entry.id)) throw invalid('RSD-009', 'identifiant de bloc dupliqué');
    if (entry.manuscriptId !== document.manuscriptId)
      throw invalid('RSD-012', 'bloc d’un autre manuscrit');
    const block = entry.block as { node?: { type?: unknown } } | null;
    const type = block?.node?.type;
    if (
      typeof type === 'string' &&
      ![
        'paragraph',
        'heading',
        'blockquote',
        'bulletList',
        'orderedList',
        'sceneBreak',
        'pageBreak',
      ].includes(type)
    ) {
      throw invalid('RSD-020', 'type de bloc interdit');
    }
    let validated;
    try {
      validated = parseRsBlock(entry.block, entry.id);
    } catch {
      throw invalid('RSD-005', 'bloc RS-DOC non conforme');
    }
    if (sha256(canonicalJson(validated)) !== entry.hash)
      throw invalid('RSD-017', 'empreinte de bloc incorrecte');
    nodes.set(entry.id, validated.node);
  }

  // Manifeste : exhaustivité et empreinte.
  if (document.manifest.blockCount !== document.blocks.length)
    throw invalid('RSD-016', 'manifeste incomplet');
  if (manifestDigest(document.blocks) !== document.manifest.sha256)
    throw invalid('RSD-018', 'empreinte de manifeste incorrecte');

  // Structure : chaque bloc exactement une fois, dans l'ordre des blocs.
  const order: string[] = [];
  const structureIds = new Set<string>();
  for (const chapter of document.chapters) {
    if (structureIds.has(chapter.id)) throw invalid('RSD-014', 'chapitre répété');
    structureIds.add(chapter.id);
    for (const scene of chapter.scenes) {
      if (structureIds.has(scene.id)) throw invalid('RSD-014', 'scène répétée');
      structureIds.add(scene.id);
      for (const id of scene.blockIds) {
        if (!nodes.has(id)) throw invalid('RSD-010', 'référence de bloc inexistante');
        if (structureIds.has(id)) throw invalid('RSD-014', 'bloc référencé deux fois');
        structureIds.add(id);
        order.push(id);
      }
    }
  }
  if (
    order.length !== document.blocks.length ||
    order.some((id, index) => document.blocks[index]?.id !== id)
  ) {
    throw invalid('RSD-013', 'ordre documentaire incohérent');
  }

  // Annexe (D14) : toutes les références doivent viser des blocs de la source.
  const annex = document.annex as unknown as Annex | null;
  if (annex) {
    const known = (id: string | undefined): boolean =>
      id === undefined || id === '' || nodes.has(id);
    const positions = [
      ...annex.blocks.map((block) => block.id),
      ...annex.tables.flatMap((table) =>
        table.rows.flatMap((row) => row.cells.flatMap((cell) => cell.blockIds)),
      ),
      ...annex.images.map((image) => image.position?.blockId),
      ...annex.notes.map((note) => note.position?.blockId),
      ...annex.comments.flatMap((comment) => [
        comment.start?.blockId,
        comment.end?.blockId,
        comment.reference?.blockId,
      ]),
      ...(annex.links ?? []).map((link) => link.position?.blockId),
      ...(annex.bookmarks ?? []).map((bookmark) => bookmark.position?.blockId),
    ];
    if (!positions.every(known)) throw invalid('RSD-010', 'annexe : référence de bloc inexistante');
    // Une image dont la ressource est absente est signalée par l'analyse
    // (RESOURCE_REFERENCE_MISSING) : la source reste lisible.
  }

  const resourceIds = new Set<string>();
  for (const resource of document.resources) {
    if (resource.projectId !== document.projectId)
      throw invalid('RSD-011', 'ressource d’un autre projet');
    resourceIds.add(resource.id);
  }

  const depth = structuralDepth(annex);
  if (depth > limits.maxDepth) {
    throw new ExportError('LIMIT_EXCEEDED', 'Profondeur structurelle excessive.', {
      details: ['LIM-DEPTH'],
    });
  }

  return { document, nodes, order, annex, sha256: sha256(canonicalJson(document)), depth };
}

export async function loadSourceFile(path: string, limits: ExportLimits): Promise<ValidatedSource> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    throw new ExportError('SOURCE_NOT_FOUND', 'Source introuvable.', {
      cause: error,
      details: ['RSD-001'],
    });
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch (error) {
    throw new ExportError('SOURCE_INVALID', 'Source invalide (RSD-002) : JSON mal formé.', {
      cause: error,
      details: ['RSD-002'],
    });
  }
  return validateSource(raw, limits);
}

const MIME: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  tif: 'image/tiff',
  tiff: 'image/tiff',
  webp: 'image/webp',
  emf: 'image/x-emf',
  wmf: 'image/x-wmf',
};

/** Instantané d'une révision déterminée depuis l'espace de travail (EXP-DOCX-001 à 009). */
export function snapshotFromDatabase(
  database: DatabaseSync,
  selection: { projectId: string; manuscriptId: string; revisionId: string },
): SourceDocument {
  for (const key of ['projectId', 'manuscriptId', 'revisionId'] as const) {
    if (!uuid.safeParse(selection[key]).success) {
      throw invalid(
        key === 'projectId' ? 'RSD-006' : key === 'manuscriptId' ? 'RSD-007' : 'RSD-008',
        'identifiant invalide',
      );
    }
  }
  const project = database
    .prepare('SELECT id FROM projects WHERE id = ? AND deleted_at IS NULL')
    .get(selection.projectId);
  if (!project)
    throw new ExportError('SOURCE_NOT_FOUND', 'Projet introuvable.', { details: ['RSD-001'] });
  const manuscript = database
    .prepare('SELECT title FROM manuscripts WHERE id = ? AND project_id = ?')
    .get(selection.manuscriptId, selection.projectId);
  if (!manuscript)
    throw new ExportError('SOURCE_NOT_FOUND', 'Manuscrit introuvable dans ce projet.', {
      details: ['RSD-001'],
    });
  const revision = database
    .prepare('SELECT manuscript_id, sequence FROM revisions WHERE id = ?')
    .get(selection.revisionId);
  if (!revision)
    throw new ExportError('SOURCE_NOT_FOUND', 'Révision introuvable.', { details: ['RSD-001'] });
  if (revision['manuscript_id'] !== selection.manuscriptId)
    throw invalid('RSD-019', 'révision d’un autre manuscrit');

  let snapshot;
  try {
    snapshot = new RevisionService(database).read(selection.revisionId);
  } catch (error) {
    throw new ExportError('SOURCE_INVALID', 'Révision illisible ou altérée.', {
      cause: error,
      details: ['RSD-017'],
    });
  }

  const blocks = snapshot.chapters.flatMap((chapter) =>
    chapter.scenes.flatMap((scene) =>
      scene.blocks.map((block) => ({
        id: block.id,
        manuscriptId: selection.manuscriptId,
        hash: block.hash,
        block: {
          schema: RS_BLOCK_SCHEMA,
          version: RS_BLOCK_VERSION,
          id: block.id,
          node: block.node,
        },
      })),
    ),
  );

  const annexRow = hasTable(database, 'annexes')
    ? database.prepare('SELECT annex FROM annexes WHERE revision_id = ?').get(selection.revisionId)
    : undefined;
  const importRow =
    !annexRow && hasTable(database, 'imports')
      ? database
          .prepare('SELECT annex FROM imports WHERE revision_id = ?')
          .get(selection.revisionId)
      : undefined;
  const annexText = annexRow?.['annex'] ?? importRow?.['annex'];
  const annex =
    annexText === undefined ? null : (JSON.parse(String(annexText)) as Record<string, unknown>);

  const assetIds = new Set<string>();
  for (const image of (annex?.['images'] as { assetId?: string }[] | undefined) ?? [])
    if (image.assetId) assetIds.add(image.assetId);
  const resources = [...assetIds].flatMap((id) => {
    const row = database
      .prepare('SELECT id, project_id, path, size, sha256 FROM assets WHERE id = ?')
      .get(id);
    if (!row) return [];
    const extension = String(row['path']).split('.').pop()?.toLowerCase() ?? '';
    return [
      {
        id: String(row['id']),
        projectId: String(row['project_id']),
        path: String(row['path']),
        size: Number(row['size']),
        sha256: String(row['sha256']),
        mime: MIME[extension] ?? 'application/octet-stream',
      },
    ];
  });

  return {
    schema: SOURCE_SCHEMA,
    version: SOURCE_VERSION,
    projectId: selection.projectId,
    manuscriptId: selection.manuscriptId,
    revision: {
      id: selection.revisionId,
      manuscriptId: selection.manuscriptId,
      sequence: Number(revision['sequence']),
    },
    title: String(manuscript['title']),
    chapters: snapshot.chapters.map((chapter) => ({
      id: chapter.id,
      title: chapter.title,
      scenes: chapter.scenes.map((scene) => ({
        id: scene.id,
        title: scene.title,
        blockIds: scene.blocks.map((block) => block.id),
      })),
    })),
    blocks,
    manifest: { blockCount: blocks.length, sha256: manifestDigest(blocks) },
    annex: annex as SourceDocument['annex'],
    resources,
  };
}

function hasTable(database: DatabaseSync, name: string): boolean {
  return (
    database
      .prepare("SELECT 1 AS ok FROM sqlite_master WHERE type = 'table' AND name = ?")
      .get(name) !== undefined
  );
}

/** Identifiant de ressource (asset) attaché à une image d'annexe lors de l'activation POC-01A. */
export function assetIdOf(image: object | undefined): string | undefined {
  const value = (image as { assetId?: unknown } | undefined)?.assetId;
  return typeof value === 'string' && value !== '' ? value : undefined;
}

export type { BlockNode };
