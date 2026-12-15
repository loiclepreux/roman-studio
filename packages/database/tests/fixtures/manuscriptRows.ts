import { createHash, randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';

import { canonicalizeBlock, createRsBlock } from '@roman-studio/shared';

/**
 * Lignes fictives insérées directement en SQL, pour éprouver le schéma
 * avant l'arrivée des services (L04.01b) : un projet, un manuscrit, un
 * chapitre, une scène, un bloc et une première révision publiée.
 */
export interface SeededManuscript {
  readonly projectId: string;
  readonly manuscriptId: string;
  readonly chapterId: string;
  readonly sceneId: string;
  readonly blockId: string;
  readonly blockVersionId: string;
  readonly revisionId: string;
  readonly manifestId: string;
}

const NOW = '2026-12-15T08:00:00.000Z';

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export function insertEntity(
  database: DatabaseSync,
  projectId: string,
  kind: string,
  id = randomUUID(),
): string {
  database
    .prepare('INSERT INTO entities (id, project_id, kind, created_at) VALUES (?, ?, ?, ?)')
    .run(id, projectId, kind, NOW);
  return id;
}

export function insertProject(database: DatabaseSync, title = 'Projet fictif'): string {
  const id = randomUUID();
  database
    .prepare('INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)')
    .run(id, title, NOW, NOW);
  return id;
}

export function insertManuscript(database: DatabaseSync, projectId: string): string {
  const id = insertEntity(database, projectId, 'manuscript');
  database
    .prepare(
      'INSERT INTO manuscripts (id, project_id, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(id, projectId, 'Manuscrit fictif', NOW, NOW);
  return id;
}

export function insertChild(
  database: DatabaseSync,
  table: 'chapters' | 'scenes' | 'blocks',
  projectId: string,
  manuscriptId: string,
): string {
  const kind = { chapters: 'chapter', scenes: 'scene', blocks: 'block' }[table];
  const id = insertEntity(database, projectId, kind);
  database
    .prepare(`INSERT INTO ${table} (id, project_id, manuscript_id, created_at) VALUES (?, ?, ?, ?)`)
    .run(id, projectId, manuscriptId, NOW);
  return id;
}

export function insertBlockVersion(
  database: DatabaseSync,
  projectId: string,
  manuscriptId: string,
  blockId: string,
  text: string,
): string {
  const canonical = canonicalizeBlock(
    createRsBlock(blockId, { type: 'paragraph', content: [{ type: 'text', text }] }),
  );
  const id = randomUUID();
  database
    .prepare(
      `INSERT INTO block_versions
        (id, project_id, manuscript_id, block_id, content_json, content_text, content_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      projectId,
      manuscriptId,
      blockId,
      canonical.json,
      canonical.text,
      sha256(canonical.json),
      NOW,
    );
  return id;
}

export function insertRevision(
  database: DatabaseSync,
  projectId: string,
  manuscriptId: string,
  sequence: number,
  parentId: string | null,
): string {
  const id = randomUUID();
  database
    .prepare(
      `INSERT INTO revisions (id, project_id, manuscript_id, parent_id, sequence, kind, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(id, projectId, manuscriptId, parentId, sequence, sequence === 1 ? 'initial' : 'edit', NOW);
  return id;
}

export function seedManuscript(
  database: DatabaseSync,
  text = 'Il était une fois.',
): SeededManuscript {
  const projectId = insertProject(database);
  const manuscriptId = insertManuscript(database, projectId);
  const chapterId = insertChild(database, 'chapters', projectId, manuscriptId);
  const sceneId = insertChild(database, 'scenes', projectId, manuscriptId);
  const blockId = insertChild(database, 'blocks', projectId, manuscriptId);
  const blockVersionId = insertBlockVersion(database, projectId, manuscriptId, blockId, text);
  const revisionId = insertRevision(database, projectId, manuscriptId, 1, null);
  const manifestId = randomUUID();

  database
    .prepare(
      `INSERT INTO revision_chapters (revision_id, manuscript_id, chapter_id, position, title)
       VALUES (?, ?, ?, 0, 'Chapitre 1')`,
    )
    .run(revisionId, manuscriptId, chapterId);
  database
    .prepare(
      `INSERT INTO scene_manifests (id, project_id, manuscript_id, scene_id, content_hash, block_count, created_at)
       VALUES (?, ?, ?, ?, ?, 1, ?)`,
    )
    .run(manifestId, projectId, manuscriptId, sceneId, sha256(blockVersionId), NOW);
  database
    .prepare(
      `INSERT INTO scene_manifest_blocks (manifest_id, manuscript_id, scene_id, position, block_id, block_version_id)
       VALUES (?, ?, ?, 0, ?, ?)`,
    )
    .run(manifestId, manuscriptId, sceneId, blockId, blockVersionId);
  database
    .prepare(
      `INSERT INTO revision_scenes
        (revision_id, manuscript_id, chapter_id, scene_id, scene_manifest_id, position, title, status)
       VALUES (?, ?, ?, ?, ?, 0, 'Scène 1', 'draft')`,
    )
    .run(revisionId, manuscriptId, chapterId, sceneId, manifestId);
  database
    .prepare('UPDATE manuscripts SET head_revision_id = ? WHERE id = ?')
    .run(revisionId, manuscriptId);

  return {
    projectId,
    manuscriptId,
    chapterId,
    sceneId,
    blockId,
    blockVersionId,
    revisionId,
    manifestId,
  };
}
