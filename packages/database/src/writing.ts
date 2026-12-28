import { createHash, randomUUID } from 'node:crypto';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';

import { AppError } from '@roman-studio/core';
import {
  canonicalizeBlock,
  canonicalJson,
  deserializeRsBlock,
  type RsBlock,
} from '@roman-studio/shared';
import {
  parseImportAnnex,
  type ChapterState,
  type CommitRequest,
  type CommitResult,
  type HistoryPage,
  type ImportAnnex,
  type LibraryEntry,
  type LibraryView,
  type ManuscriptSnapshot,
  type ManuscriptState,
  type ManuscriptStore,
  type NovelKind,
  type RevisionInfo,
  type RevisionKind,
  type SceneState,
  type SearchHit,
  type SnapshotInfo,
  type SnapshotOrigin,
  type SnapshotRequest,
} from '@roman-studio/writing';

import { translateStorageError } from './sqliteErrors.ts';

const LIBRARY_SELECT = `SELECT p.id AS project_id, m.id AS manuscript_id, p.title AS title,
    m.kind AS kind, m.synopsis AS synopsis, p.archived_at AS archived_at,
    p.deleted_at AS deleted_at, m.updated_at AS updated_at
  FROM manuscripts AS m
  JOIN projects AS p ON p.id = m.project_id`;

/** Tables portant project_id, effacées après celles qui n'ont que manuscript_id. */
const PURGED_BY_PROJECT = [
  'annotation_events',
  'annotations',
  'snapshots',
  'imports',
  'revision_annexes',
  'scene_manifests',
  'block_versions',
  'revisions',
  'asset_links',
  'blocks',
  'scenes',
  'chapters',
  'manuscripts',
  'entities',
] as const;

function libraryEntry(row: Record<string, unknown>): LibraryEntry {
  return {
    projectId: String(row['project_id']),
    manuscriptId: String(row['manuscript_id']),
    title: String(row['title']),
    kind: String(row['kind']) as NovelKind,
    synopsis: String(row['synopsis']),
    archived: row['archived_at'] !== null,
    trashed: row['deleted_at'] !== null,
    updatedAt: String(row['updated_at']),
  };
}

/**
 * Adaptateur SQLite du port ManuscriptStore (L04.01b, modèle D07 éprouvé
 * par POC-03A).
 *
 * - Une version de bloc inchangée est réutilisée ; une scène inchangée
 *   réutilise son manifeste : une révision n'écrit que ce qui a changé.
 * - La révision publiée ne change que si elle est encore celle attendue :
 *   sinon CONFLICT, sans rien écrire (REQ-FUN-014.04).
 * - L'index de recherche n'est mis à jour que pour les blocs ajoutés,
 *   modifiés ou retirés, dans la même transaction (REQ-FUN-012.03).
 *
 * Chaque opération d'écriture est atomique (SAVEPOINT) : elle s'intègre à
 * l'unité de travail du bus de commandes, ou forme sa propre transaction.
 */

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

type Row = Record<string, SQLInputValue>;

/** Requête FTS5 sûre : chaque mot entre guillemets, « * » final pour un préfixe. */
export function toFtsQuery(input: string): string {
  const terms: string[] = [];

  for (const match of input.matchAll(/"([^"]*)"|(\S+)/gu)) {
    const phrase = match[1]?.trim();
    const word = match[2];

    if (phrase !== undefined) {
      if (phrase !== '') {
        terms.push(`"${phrase.replaceAll('"', '""')}"`);
      }
    } else if (word !== undefined) {
      const prefix = word.endsWith('*');
      const clean = (prefix ? word.slice(0, -1) : word).replaceAll('"', '');

      if (clean !== '') {
        terms.push(`"${clean}"${prefix ? '*' : ''}`);
      }
    }
  }

  return terms.join(' ');
}

/** Traduit une violation de contrainte SQLite en erreur typée, sans détail. */
function constraintError(error: unknown): unknown {
  const message = error instanceof Error ? error.message : '';

  if (message.includes('RS_PROJECT_IN_TRASH')) {
    return new AppError('INVALID', 'Le projet est dans la corbeille.', { cause: error });
  }

  if (/constraint|RS_/u.test(message)) {
    return new AppError('INVALID', 'Modification incompatible avec le manuscrit.', {
      cause: error,
    });
  }

  return error;
}

export class SqliteManuscriptStore implements ManuscriptStore {
  readonly #database: DatabaseSync;

  #savepoint = 0;

  constructor(database: DatabaseSync) {
    this.#database = database;
  }

  #all(sql: string, ...values: SQLInputValue[]): Row[] {
    return this.#database.prepare(sql).all(...values) as Row[];
  }

  #get(sql: string, ...values: SQLInputValue[]): Row | undefined {
    return this.#database.prepare(sql).get(...values) as Row | undefined;
  }

  #run(sql: string, ...values: SQLInputValue[]): void {
    this.#database.prepare(sql).run(...values);
  }

  #atomic<T>(work: () => T): T {
    this.#savepoint += 1;
    const name = `rs_writing_${String(this.#savepoint)}`;
    this.#database.exec(`SAVEPOINT ${name}`);

    try {
      const result = work();
      this.#database.exec(`RELEASE ${name}`);
      return result;
    } catch (error) {
      // Disque plein : SQLite a pu annuler toute la transaction, et le
      // point de sauvegarde avec elle (L04.02a).
      if (this.#database.isTransaction) {
        this.#database.exec(`ROLLBACK TO ${name}`);
        this.#database.exec(`RELEASE ${name}`);
      }

      const storage = translateStorageError(error);
      throw storage === error ? constraintError(error) : storage;
    }
  }

  library(view: LibraryView = 'active'): Promise<readonly LibraryEntry[]> {
    const where =
      view === 'corbeille'
        ? 'p.deleted_at IS NOT NULL'
        : view === 'archives'
          ? 'p.deleted_at IS NULL AND p.archived_at IS NOT NULL'
          : 'p.deleted_at IS NULL AND p.archived_at IS NULL';

    return Promise.resolve(
      this.#all(
        `${LIBRARY_SELECT} WHERE ${where} ORDER BY m.updated_at DESC, p.title COLLATE NOCASE, m.id`,
      ).map(libraryEntry),
    );
  }

  entry(manuscriptId: string): Promise<LibraryEntry> {
    const row = this.#get(`${LIBRARY_SELECT} WHERE m.id = ?`, manuscriptId);
    return row === undefined
      ? Promise.reject(new AppError('NOT_FOUND', 'Ouvrage introuvable.'))
      : Promise.resolve(libraryEntry(row));
  }

  updateNovel(input: {
    manuscriptId: string;
    title: string;
    kind: NovelKind;
    synopsis: string;
    now: string;
  }): Promise<void> {
    this.#atomic(() => {
      const projectId = this.#projectOf(input.manuscriptId);
      this.#run(
        'UPDATE manuscripts SET title = ?, kind = ?, synopsis = ?, updated_at = ? WHERE id = ?',
        input.title,
        input.kind,
        input.synopsis,
        input.now,
        input.manuscriptId,
      );
      this.#run(
        'UPDATE projects SET title = ?, updated_at = ? WHERE id = ?',
        input.title,
        input.now,
        projectId,
      );
    });
    return Promise.resolve();
  }

  setArchived(manuscriptId: string, archived: boolean, now: string): Promise<void> {
    this.#atomic(() => {
      this.#run(
        'UPDATE projects SET archived_at = ?, updated_at = ? WHERE id = ?',
        archived ? now : null,
        now,
        this.#projectOf(manuscriptId),
      );
    });
    return Promise.resolve();
  }

  setTrashed(manuscriptId: string, trashed: boolean, now: string): Promise<void> {
    this.#atomic(() => {
      this.#run(
        'UPDATE projects SET deleted_at = ?, updated_at = ? WHERE id = ?',
        trashed ? now : null,
        now,
        this.#projectOf(manuscriptId),
      );
    });
    return Promise.resolve();
  }

  /**
   * Suppression définitive (REQ-FUN-025.04) : le projet est inscrit dans
   * project_purges, seul cas où la base accepte d'effacer l'historique,
   * puis tout est effacé dans la même transaction. Les clés étrangères sont
   * vérifiées à la validation (ordre d'effacement indifférent).
   */
  purge(manuscriptId: string, now: string): Promise<void> {
    const projectId = this.#projectOf(manuscriptId);

    if (
      this.#get('SELECT 1 FROM projects WHERE id = ? AND deleted_at IS NOT NULL', projectId) ===
      undefined
    ) {
      return Promise.reject(
        new AppError(
          'CONFLICT',
          'Seul un ouvrage placé dans la corbeille peut être supprimé définitivement.',
        ),
      );
    }

    this.#atomic(() => {
      this.#database.exec('PRAGMA defer_foreign_keys = ON');
      this.#run(
        'INSERT INTO project_purges (project_id, requested_at) VALUES (?, ?)',
        projectId,
        now,
      );

      for (const table of ['revision_chapters', 'revision_scenes', 'scene_manifest_blocks']) {
        this.#run(
          `DELETE FROM ${table} WHERE manuscript_id IN (SELECT id FROM manuscripts WHERE project_id = ?)`,
          projectId,
        );
      }

      this.#run('DELETE FROM search_index WHERE project_id = ?', projectId);

      for (const table of PURGED_BY_PROJECT) {
        this.#run(`DELETE FROM ${table} WHERE project_id = ?`, projectId);
      }

      this.#run('DELETE FROM project_purges WHERE project_id = ?', projectId);
      this.#run('DELETE FROM projects WHERE id = ?', projectId);
    });
    return Promise.resolve();
  }

  #projectOf(manuscriptId: string): string {
    const row = this.#get('SELECT project_id FROM manuscripts WHERE id = ?', manuscriptId);

    if (row === undefined) {
      throw new AppError('NOT_FOUND', 'Ouvrage introuvable.');
    }

    return String(row['project_id']);
  }

  createProject(input: { id: string; title: string; now: string }): Promise<void> {
    this.#atomic(() => {
      this.#run(
        'INSERT INTO projects (id, title, created_at, updated_at) VALUES (?, ?, ?, ?)',
        input.id,
        input.title,
        input.now,
        input.now,
      );
    });
    return Promise.resolve();
  }

  createManuscript(input: {
    id: string;
    projectId: string;
    title: string;
    now: string;
    kind?: NovelKind;
    synopsis?: string;
  }): Promise<RevisionInfo> {
    if (this.#get('SELECT 1 FROM projects WHERE id = ?', input.projectId) === undefined) {
      return Promise.reject(new AppError('NOT_FOUND', 'Projet introuvable.'));
    }

    const revisionId = randomUUID();

    this.#atomic(() => {
      this.#insertEntity(input.id, input.projectId, 'manuscript', input.now);
      this.#run(
        `INSERT INTO manuscripts (id, project_id, title, kind, synopsis, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        input.id,
        input.projectId,
        input.title,
        input.kind ?? 'roman',
        input.synopsis ?? '',
        input.now,
        input.now,
      );
      this.#run(
        `INSERT INTO revisions (id, project_id, manuscript_id, parent_id, sequence, kind, created_at)
         VALUES (?, ?, ?, NULL, 1, 'initial', ?)`,
        revisionId,
        input.projectId,
        input.id,
        input.now,
      );
      this.#run('UPDATE manuscripts SET head_revision_id = ? WHERE id = ?', revisionId, input.id);
    });

    return Promise.resolve({
      revisionId,
      sequence: 1,
      kind: 'initial',
      message: '',
      createdAt: input.now,
    });
  }

  #manuscript(manuscriptId: string) {
    const row = this.#get(
      'SELECT project_id, title, head_revision_id FROM manuscripts WHERE id = ?',
      manuscriptId,
    );

    if (row === undefined) {
      throw new AppError('NOT_FOUND', 'Manuscrit introuvable.');
    }

    return {
      projectId: String(row['project_id']),
      title: String(row['title']),
      headRevisionId: String(row['head_revision_id']),
    };
  }

  #revisionInfo(revisionId: string): RevisionInfo {
    const row = this.#get(
      'SELECT id, sequence, kind, message, created_at FROM revisions WHERE id = ?',
      revisionId,
    );

    if (row === undefined) {
      throw new AppError('NOT_FOUND', 'Révision introuvable.');
    }

    return {
      revisionId: String(row['id']),
      sequence: Number(row['sequence']),
      kind: String(row['kind']) as RevisionKind,
      message: String(row['message']),
      createdAt: String(row['created_at']),
    };
  }

  #state(revisionId: string): ManuscriptState {
    const blocks = new Map<string, RsBlock[]>();

    for (const row of this.#all(
      `SELECT rs.scene_id, bv.block_id, bv.content_json
       FROM revision_scenes AS rs
       JOIN scene_manifest_blocks AS smb ON smb.manifest_id = rs.scene_manifest_id
       JOIN block_versions AS bv ON bv.id = smb.block_version_id
       WHERE rs.revision_id = ?
       ORDER BY rs.scene_id, smb.position`,
      revisionId,
    )) {
      const sceneId = String(row['scene_id']);
      const list = blocks.get(sceneId) ?? [];
      list.push(deserializeRsBlock(String(row['content_json']), String(row['block_id'])));
      blocks.set(sceneId, list);
    }

    const scenes = new Map<string, SceneState[]>();

    for (const row of this.#all(
      `SELECT chapter_id, scene_id, title, status FROM revision_scenes
       WHERE revision_id = ? ORDER BY chapter_id, position`,
      revisionId,
    )) {
      const chapterId = String(row['chapter_id']);
      const sceneId = String(row['scene_id']);
      const list = scenes.get(chapterId) ?? [];
      list.push({
        id: sceneId,
        title: String(row['title']),
        status: String(row['status']) as SceneState['status'],
        blocks: blocks.get(sceneId) ?? [],
      });
      scenes.set(chapterId, list);
    }

    return {
      chapters: this.#all(
        'SELECT chapter_id, title, locked FROM revision_chapters WHERE revision_id = ? ORDER BY position',
        revisionId,
      ).map((row): ChapterState => ({
        id: String(row['chapter_id']),
        title: String(row['title']),
        ...(Number(row['locked']) === 1 ? { locked: true as const } : {}),
        scenes: scenes.get(String(row['chapter_id'])) ?? [],
      })),
    };
  }

  #snapshot(manuscriptId: string, revisionId: string): ManuscriptSnapshot {
    const manuscript = this.#manuscript(manuscriptId);

    return {
      projectId: manuscript.projectId,
      manuscriptId,
      title: manuscript.title,
      revision: this.#revisionInfo(revisionId),
      state: this.#state(revisionId),
    };
  }

  head(manuscriptId: string): Promise<ManuscriptSnapshot> {
    try {
      const { headRevisionId } = this.#manuscript(manuscriptId);
      return Promise.resolve(this.#snapshot(manuscriptId, headRevisionId));
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  revision(manuscriptId: string, sequence: number): Promise<ManuscriptSnapshot> {
    try {
      this.#manuscript(manuscriptId);
      const row = this.#get(
        'SELECT id FROM revisions WHERE manuscript_id = ? AND sequence = ?',
        manuscriptId,
        sequence,
      );

      if (row === undefined) {
        // Version retirée par la rétention (L08.02), ou numéro inconnu.
        throw new AppError(
          'NOT_FOUND',
          'Cette version n’est plus dans l’historique : actualisez la liste.',
        );
      }

      return Promise.resolve(this.#snapshot(manuscriptId, String(row['id'])));
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  #insertEntity(id: string, projectId: string, kind: string, now: string): void {
    this.#run(
      'INSERT INTO entities (id, project_id, kind, created_at) VALUES (?, ?, ?, ?)',
      id,
      projectId,
      kind,
      now,
    );
  }

  /** Crée l'identité d'un chapitre, d'une scène ou d'un bloc au premier usage. */
  #ensureChild(
    table: 'chapters' | 'scenes' | 'blocks',
    id: string,
    projectId: string,
    manuscriptId: string,
    now: string,
  ): void {
    const existing = this.#get(`SELECT manuscript_id FROM ${table} WHERE id = ?`, id);

    if (existing !== undefined) {
      if (existing['manuscript_id'] !== manuscriptId) {
        throw new AppError('INVALID', 'Identifiant appartenant à un autre manuscrit.');
      }

      return;
    }

    const kind = { chapters: 'chapter', scenes: 'scene', blocks: 'block' }[table];
    this.#insertEntity(id, projectId, kind, now);
    this.#run(
      `INSERT INTO ${table} (id, project_id, manuscript_id, created_at) VALUES (?, ?, ?, ?)`,
      id,
      projectId,
      manuscriptId,
      now,
    );
  }

  /** Version existante du bloc pour ce contenu, ou nouvelle version. */
  #blockVersion(
    block: RsBlock,
    projectId: string,
    manuscriptId: string,
    now: string,
  ): { id: string; text: string } {
    const canonical = canonicalizeBlock(block);
    const hash = sha256(canonical.json);
    const existing = this.#get(
      'SELECT id FROM block_versions WHERE block_id = ? AND content_hash = ?',
      block.id,
      hash,
    );

    if (existing !== undefined) {
      return { id: String(existing['id']), text: canonical.text };
    }

    const id = randomUUID();
    this.#run(
      `INSERT INTO block_versions
        (id, project_id, manuscript_id, block_id, content_json, content_text, content_hash, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      projectId,
      manuscriptId,
      block.id,
      canonical.json,
      canonical.text,
      hash,
      now,
    );
    return { id, text: canonical.text };
  }

  /** Manifeste existant de la scène pour cette liste de versions, ou nouveau. */
  #sceneManifest(
    sceneId: string,
    entries: readonly { blockId: string; versionId: string }[],
    projectId: string,
    manuscriptId: string,
    now: string,
  ): string {
    const hash = sha256(entries.map((entry) => entry.versionId).join('\n'));
    const existing = this.#get(
      'SELECT id FROM scene_manifests WHERE scene_id = ? AND content_hash = ?',
      sceneId,
      hash,
    );

    if (existing !== undefined) {
      return String(existing['id']);
    }

    const id = randomUUID();
    this.#run(
      `INSERT INTO scene_manifests
        (id, project_id, manuscript_id, scene_id, content_hash, block_count, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      id,
      projectId,
      manuscriptId,
      sceneId,
      hash,
      entries.length,
      now,
    );

    for (const [position, entry] of entries.entries()) {
      this.#run(
        `INSERT INTO scene_manifest_blocks
          (manifest_id, manuscript_id, scene_id, position, block_id, block_version_id)
         VALUES (?, ?, ?, ?, ?, ?)`,
        id,
        manuscriptId,
        sceneId,
        position,
        entry.blockId,
        entry.versionId,
      );
    }

    return id;
  }

  /** Blocs publiés d'une révision : identifiant du bloc → version. */
  #publishedBlocks(revisionId: string): Map<string, string> {
    return new Map(
      this.#all(
        `SELECT smb.block_id, smb.block_version_id
         FROM revision_scenes AS rs
         JOIN scene_manifest_blocks AS smb ON smb.manifest_id = rs.scene_manifest_id
         WHERE rs.revision_id = ?`,
        revisionId,
      ).map((row) => [String(row['block_id']), String(row['block_version_id'])]),
    );
  }

  /** Réindexation ciblée : seuls les blocs ajoutés, modifiés ou retirés. */
  #reindex(
    before: ReadonlyMap<string, string>,
    after: ReadonlyMap<string, { versionId: string; text: string }>,
    projectId: string,
    manuscriptId: string,
  ): number {
    const rowid = (blockId: string) =>
      Number(this.#get('SELECT rowid FROM blocks WHERE id = ?', blockId)?.['rowid']);
    let count = 0;

    for (const blockId of before.keys()) {
      if (!after.has(blockId)) {
        this.#run('DELETE FROM search_index WHERE rowid = ?', rowid(blockId));
        count += 1;
      }
    }

    for (const [blockId, { versionId, text }] of after) {
      if (before.get(blockId) === versionId) {
        continue;
      }

      const id = rowid(blockId);
      this.#run('DELETE FROM search_index WHERE rowid = ?', id);
      this.#run(
        `INSERT INTO search_index (rowid, text, block_id, manuscript_id, project_id)
         VALUES (?, ?, ?, ?, ?)`,
        id,
        text,
        blockId,
        manuscriptId,
        projectId,
      );
      count += 1;
    }

    return count;
  }

  commit(request: CommitRequest): Promise<CommitResult> {
    try {
      return Promise.resolve(this.#atomic(() => this.#commit(request)));
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  #commit(request: CommitRequest): CommitResult {
    const { manuscriptId, now, state } = request;
    const manuscript = this.#manuscript(manuscriptId);
    const head = this.#revisionInfo(manuscript.headRevisionId);

    if (head.sequence !== request.expectedSequence) {
      throw new AppError('CONFLICT', 'Le manuscrit a été modifié entre-temps.');
    }

    const { projectId } = manuscript;
    const published = this.#publishedBlocks(head.revisionId);
    const versions = new Map<string, { versionId: string; text: string }>();
    const manifests = new Map<string, string>();

    for (const chapter of state.chapters) {
      this.#ensureChild('chapters', chapter.id, projectId, manuscriptId, now);

      for (const scene of chapter.scenes) {
        this.#ensureChild('scenes', scene.id, projectId, manuscriptId, now);
        const entries = scene.blocks.map((block) => {
          this.#ensureChild('blocks', block.id, projectId, manuscriptId, now);
          const version = this.#blockVersion(block, projectId, manuscriptId, now);
          versions.set(block.id, { versionId: version.id, text: version.text });
          return { blockId: block.id, versionId: version.id };
        });
        manifests.set(
          scene.id,
          this.#sceneManifest(scene.id, entries, projectId, manuscriptId, now),
        );
      }
    }

    const revisionId = randomUUID();
    const sequence = head.sequence + 1;
    this.#run(
      `INSERT INTO revisions
        (id, project_id, manuscript_id, parent_id, sequence, kind, command_id, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      revisionId,
      projectId,
      manuscriptId,
      head.revisionId,
      sequence,
      request.kind,
      request.commandId ?? null,
      request.message,
      now,
    );

    for (const [position, chapter] of state.chapters.entries()) {
      this.#run(
        `INSERT INTO revision_chapters (revision_id, manuscript_id, chapter_id, position, title, locked)
         VALUES (?, ?, ?, ?, ?, ?)`,
        revisionId,
        manuscriptId,
        chapter.id,
        position,
        chapter.title,
        chapter.locked === true ? 1 : 0,
      );

      for (const [scenePosition, scene] of chapter.scenes.entries()) {
        this.#run(
          `INSERT INTO revision_scenes
            (revision_id, manuscript_id, chapter_id, scene_id, scene_manifest_id, position, title, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          revisionId,
          manuscriptId,
          chapter.id,
          scene.id,
          manifests.get(scene.id) ?? '',
          scenePosition,
          scene.title,
          scene.status,
        );
      }
    }

    if (request.annex !== undefined) {
      const json = canonicalJson(parseImportAnnex(request.annex));
      this.#run(
        `INSERT INTO revision_annexes
          (revision_id, project_id, manuscript_id, content_json, content_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        revisionId,
        projectId,
        manuscriptId,
        json,
        sha256(json),
        now,
      );
    }

    this.#run(
      'UPDATE manuscripts SET head_revision_id = ?, updated_at = ? WHERE id = ?',
      revisionId,
      now,
      manuscriptId,
    );

    return {
      revision: {
        revisionId,
        sequence,
        kind: request.kind,
        message: request.message,
        createdAt: now,
      },
      reindexedBlocks: this.#reindex(published, versions, projectId, manuscriptId),
    };
  }

  historyPage(
    manuscriptId: string,
    before: number | undefined,
    limit: number,
  ): Promise<HistoryPage> {
    try {
      this.#manuscript(manuscriptId);
      const rows = this.#all(
        `SELECT id FROM revisions WHERE manuscript_id = ? AND sequence < ?
         ORDER BY sequence DESC LIMIT ?`,
        manuscriptId,
        before ?? Number.MAX_SAFE_INTEGER,
        limit + 1,
      );
      return Promise.resolve({
        revisions: rows.slice(0, limit).map((row) => this.#revisionInfo(String(row['id']))),
        more: rows.length > limit,
      });
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  snapshots(manuscriptId: string): Promise<readonly SnapshotInfo[]> {
    try {
      this.#manuscript(manuscriptId);
      return Promise.resolve(
        this.#all(
          `SELECT s.id FROM snapshots s WHERE s.manuscript_id = ?
           ORDER BY s.created_at DESC, s.id`,
          manuscriptId,
        ).map((row) => this.#snapshotInfo(String(row['id']))),
      );
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  createSnapshot(request: SnapshotRequest): Promise<SnapshotInfo> {
    try {
      const { projectId } = this.#manuscript(request.manuscriptId);
      const revision = this.#get(
        'SELECT id FROM revisions WHERE manuscript_id = ? AND sequence = ?',
        request.manuscriptId,
        request.sequence,
      );

      if (revision === undefined) {
        throw new AppError('NOT_FOUND', 'Révision introuvable.');
      }

      this.#run(
        `INSERT INTO snapshots (id, project_id, manuscript_id, revision_id, name, origin, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        request.snapshotId,
        projectId,
        request.manuscriptId,
        String(revision['id']),
        request.name,
        request.origin,
        request.now,
      );
      return Promise.resolve(this.#snapshotInfo(request.snapshotId));
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  renameSnapshot(
    manuscriptId: string,
    snapshotId: string,
    name: string,
    now: string,
  ): Promise<SnapshotInfo> {
    try {
      this.#manuscript(manuscriptId);
      const row = this.#get(
        'SELECT id FROM snapshots WHERE id = ? AND manuscript_id = ?',
        snapshotId,
        manuscriptId,
      );

      if (row === undefined) {
        throw new AppError('NOT_FOUND', 'Instantané introuvable.');
      }

      this.#run(
        'UPDATE snapshots SET name = ?, renamed_at = ? WHERE id = ?',
        name,
        now,
        snapshotId,
      );
      return Promise.resolve(this.#snapshotInfo(snapshotId));
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  #snapshotInfo(snapshotId: string): SnapshotInfo {
    const row = this.#get(
      `SELECT s.id, s.name, s.origin, s.created_at, s.renamed_at, r.sequence
       FROM snapshots s JOIN revisions r ON r.id = s.revision_id WHERE s.id = ?`,
      snapshotId,
    );

    if (row === undefined) {
      throw new AppError('NOT_FOUND', 'Instantané introuvable.');
    }

    return {
      snapshotId: String(row['id']),
      sequence: Number(row['sequence']),
      name: String(row['name']),
      origin: String(row['origin']) as SnapshotOrigin,
      createdAt: String(row['created_at']),
      ...(row['renamed_at'] === null ? {} : { renamedAt: String(row['renamed_at']) }),
    };
  }

  history(manuscriptId: string): Promise<readonly RevisionInfo[]> {
    try {
      this.#manuscript(manuscriptId);
      return Promise.resolve(
        this.#all(
          'SELECT id FROM revisions WHERE manuscript_id = ? ORDER BY sequence',
          manuscriptId,
        ).map((row) => this.#revisionInfo(String(row['id']))),
      );
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  annex(manuscriptId: string, sequence: number): Promise<ImportAnnex | undefined> {
    try {
      this.#manuscript(manuscriptId);
      const row = this.#get(
        `SELECT a.content_json FROM revision_annexes AS a
         JOIN revisions AS r ON r.id = a.revision_id
         WHERE r.manuscript_id = ? AND r.sequence = ?`,
        manuscriptId,
        sequence,
      );
      return Promise.resolve(
        row === undefined
          ? undefined
          : parseImportAnnex(JSON.parse(String(row['content_json'])) as unknown),
      );
    } catch (error) {
      return Promise.reject(error as Error);
    }
  }

  findBlocks(manuscriptId: string, words: readonly string[]): Promise<ReadonlySet<string>> {
    // Les mots ne contiennent que des lettres et des chiffres : la phrase est sûre.
    if (words.length === 0 || words.some((word) => !/^[\p{L}\p{N}]+$/u.test(word))) {
      return Promise.resolve(new Set());
    }

    return Promise.resolve(
      new Set(
        this.#all(
          'SELECT block_id FROM search_index WHERE search_index MATCH ? AND manuscript_id = ?',
          `text : "${words.join(' ')}"`,
          manuscriptId,
        ).map((row) => String(row['block_id'])),
      ),
    );
  }

  search(projectId: string, query: string, limit: number): Promise<readonly SearchHit[]> {
    const fts = toFtsQuery(query);

    if (fts === '') {
      return Promise.resolve([]);
    }

    return Promise.resolve(
      this.#all(
        `SELECT s.block_id, s.manuscript_id,
                snippet(search_index, 0, '[', ']', '…', 12) AS excerpt
         FROM search_index AS s
         JOIN projects AS p ON p.id = s.project_id
         WHERE search_index MATCH ? AND s.project_id = ? AND p.deleted_at IS NULL
         ORDER BY rank
         LIMIT ?`,
        fts,
        projectId,
        Math.min(Math.max(limit, 1), 200),
      ).map((row) => ({
        manuscriptId: String(row['manuscript_id']),
        blockId: String(row['block_id']),
        excerpt: String(row['excerpt']),
      })),
    );
  }
}
