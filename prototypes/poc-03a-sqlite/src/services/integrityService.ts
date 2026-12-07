import type { DatabaseSync } from 'node:sqlite';

import { migrationChecksum, migrations } from '../database/migrations/index.ts';
import { ENTITY_KINDS, type EntityKind } from '../database/migrations/s1-structure.ts';
import { canonicalJson, deserializeRsBlock, sha256 } from '../domain/rsBlock.ts';

export type IntegrityIssueCode =
  | 'SQLITE_INTEGRITY'
  | 'FOREIGN_KEYS_DISABLED'
  | 'FOREIGN_KEY_VIOLATION'
  | 'MIGRATION_HISTORY'
  | 'REGISTRY_ORPHAN'
  | 'REGISTRY_MISSING'
  | 'BLOCK_HASH'
  | 'BLOCK_SCHEMA'
  | 'REVISION_CYCLE'
  | 'REVISION_HEAD'
  | 'MANIFEST_HASH'
  | 'MANIFEST_DUPLICATE_BLOCK'
  | 'SEARCH_INDEX';

export interface IntegrityIssue {
  code: IntegrityIssueCode;
  /** Identifiants techniques uniquement : aucun contenu du manuscrit. */
  detail: string;
}

export interface IntegrityReport {
  ok: boolean;
  issues: IntegrityIssue[];
}

const SPECIALIZED_TABLES: Record<EntityKind, string> = {
  manuscript: 'manuscripts',
  chapter: 'chapters',
  scene: 'scenes',
  block: 'blocks',
  character: 'characters',
  place: 'places',
  event: 'events',
  object: 'objects',
};

/**
 * Contrôle d'intégrité en lecture seule.
 *
 * Aucune réparation automatique : le rapport liste des identifiants,
 * jamais de texte du manuscrit (journaux expurgés).
 */
export class IntegrityService {
  private readonly database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.database = database;
  }

  check(): IntegrityReport {
    const issues: IntegrityIssue[] = [];

    this.checkSqlite(issues);
    this.checkMigrations(issues);
    this.checkRegistry(issues);
    this.checkBlockVersions(issues);
    this.checkRevisions(issues);
    this.checkManifests(issues);
    this.checkSearchIndex(issues);

    return { ok: issues.length === 0, issues };
  }

  private all(sql: string, ...parameters: (string | number | null)[]): Record<string, unknown>[] {
    return this.database.prepare(sql).all(...parameters);
  }

  private checkSqlite(issues: IntegrityIssue[]): void {
    const integrity = this.all('PRAGMA integrity_check');

    if (integrity.length !== 1 || integrity[0]?.['integrity_check'] !== 'ok') {
      issues.push({ code: 'SQLITE_INTEGRITY', detail: `${String(integrity.length)} message(s)` });
    }

    if (Number(this.all('PRAGMA foreign_keys')[0]?.['foreign_keys']) !== 1) {
      issues.push({ code: 'FOREIGN_KEYS_DISABLED', detail: 'PRAGMA foreign_keys = 0' });
    }

    for (const row of this.all('PRAGMA foreign_key_check')) {
      issues.push({
        code: 'FOREIGN_KEY_VIOLATION',
        detail: `${String(row['table'])}#${String(row['rowid'])} → ${String(row['parent'])}`,
      });
    }
  }

  private checkMigrations(issues: IntegrityIssue[]): void {
    const history = this.all('SELECT version, checksum FROM schema_migrations ORDER BY version');

    if (history.length !== migrations.length) {
      issues.push({
        code: 'MIGRATION_HISTORY',
        detail: `${String(history.length)} migration(s) sur ${String(migrations.length)}`,
      });
    }

    for (const [index, row] of history.entries()) {
      const migration = migrations[index];

      if (
        migration === undefined ||
        Number(row['version']) !== migration.version ||
        row['checksum'] !== migrationChecksum(migration)
      ) {
        issues.push({ code: 'MIGRATION_HISTORY', detail: `version ${String(row['version'])}` });
      }
    }
  }

  private checkRegistry(issues: IntegrityIssue[]): void {
    for (const kind of ENTITY_KINDS) {
      const table = SPECIALIZED_TABLES[kind];

      for (const row of this.all(
        `SELECT e.id FROM entities AS e
         LEFT JOIN ${table} AS t ON t.id = e.id
         WHERE e.kind = ? AND t.id IS NULL`,
        kind,
      )) {
        issues.push({ code: 'REGISTRY_ORPHAN', detail: `${kind} ${String(row['id'])}` });
      }

      for (const row of this.all(
        `SELECT t.id FROM ${table} AS t
         LEFT JOIN entities AS e ON e.id = t.id AND e.kind = ? AND e.project_id = t.project_id
         WHERE e.id IS NULL`,
        kind,
      )) {
        issues.push({ code: 'REGISTRY_MISSING', detail: `${kind} ${String(row['id'])}` });
      }
    }
  }

  private checkBlockVersions(issues: IntegrityIssue[]): void {
    for (const row of this.all(
      'SELECT id, block_id, content_json, content_hash FROM block_versions',
    )) {
      const id = String(row['id']);

      try {
        const block = deserializeRsBlock(String(row['content_json']), String(row['block_id']));

        if (sha256(canonicalJson(block)) !== row['content_hash']) {
          issues.push({ code: 'BLOCK_HASH', detail: id });
        }
      } catch {
        issues.push({ code: 'BLOCK_SCHEMA', detail: id });
      }
    }
  }

  private checkRevisions(issues: IntegrityIssue[]): void {
    for (const row of this.all(
      `WITH RECURSIVE ancestry (origin, current, depth) AS (
         SELECT id, parent_id, 1 FROM revisions WHERE parent_id IS NOT NULL
         UNION ALL
         SELECT a.origin, r.parent_id, a.depth + 1
         FROM ancestry AS a
         JOIN revisions AS r ON r.id = a.current
         WHERE a.current IS NOT NULL AND a.current <> a.origin AND a.depth < 1000000
       )
       SELECT DISTINCT origin FROM ancestry WHERE current = origin`,
    )) {
      issues.push({ code: 'REVISION_CYCLE', detail: String(row['origin']) });
    }

    for (const row of this.all(
      `SELECT child.id FROM revisions AS child
       JOIN revisions AS parent ON parent.id = child.parent_id
       WHERE parent.sequence >= child.sequence OR parent.manuscript_id <> child.manuscript_id`,
    )) {
      issues.push({ code: 'REVISION_CYCLE', detail: String(row['id']) });
    }

    for (const row of this.all(
      `SELECT m.id FROM manuscripts AS m
       LEFT JOIN revisions AS r ON r.id = m.head_revision_id AND r.manuscript_id = m.id
       WHERE r.id IS NULL
          OR r.sequence <> (SELECT MAX(sequence) FROM revisions WHERE manuscript_id = m.id)`,
    )) {
      issues.push({ code: 'REVISION_HEAD', detail: String(row['id']) });
    }
  }

  private checkManifests(issues: IntegrityIssue[]): void {
    const blocks = new Map<string, string[]>();

    for (const row of this.all(
      'SELECT manifest_id, block_id, block_version_id FROM scene_manifest_blocks ORDER BY manifest_id, position',
    )) {
      const id = String(row['manifest_id']);
      const list = blocks.get(id) ?? [];
      list.push(`${String(row['block_id'])}:${String(row['block_version_id'])}`);
      blocks.set(id, list);
    }

    for (const row of this.all('SELECT id, content_hash, block_count FROM scene_manifests')) {
      const id = String(row['id']);
      const list = blocks.get(id) ?? [];

      if (
        list.length !== Number(row['block_count']) ||
        sha256(list.join('\n')) !== row['content_hash']
      ) {
        issues.push({ code: 'MANIFEST_HASH', detail: id });
      }
    }

    for (const row of this.all(
      `SELECT rs.revision_id, smb.block_id
       FROM revision_scenes AS rs
       JOIN scene_manifest_blocks AS smb ON smb.manifest_id = rs.scene_manifest_id
       GROUP BY rs.revision_id, smb.block_id
       HAVING COUNT(*) > 1`,
    )) {
      issues.push({
        code: 'MANIFEST_DUPLICATE_BLOCK',
        detail: `${String(row['revision_id'])} / ${String(row['block_id'])}`,
      });
    }
  }

  private checkSearchIndex(issues: IntegrityIssue[]): void {
    const expected = this.all(
      `SELECT b.rowid AS rowid, bv.content_text AS text
       FROM manuscripts AS m
       JOIN revision_scenes AS rs ON rs.revision_id = m.head_revision_id
       JOIN scene_manifest_blocks AS smb ON smb.manifest_id = rs.scene_manifest_id
       JOIN block_versions AS bv ON bv.id = smb.block_version_id
       JOIN blocks AS b ON b.id = smb.block_id`,
    );

    const indexed = new Map<number, unknown>(
      this.all('SELECT rowid, text FROM search_index').map((row) => [
        Number(row['rowid']),
        row['text'],
      ]),
    );

    for (const row of expected) {
      const rowid = Number(row['rowid']);

      if (indexed.get(rowid) !== row['text']) {
        issues.push({ code: 'SEARCH_INDEX', detail: `bloc #${String(rowid)} non indexé` });
      }

      indexed.delete(rowid);
    }

    for (const rowid of indexed.keys()) {
      issues.push({ code: 'SEARCH_INDEX', detail: `entrée #${String(rowid)} obsolète` });
    }
  }
}
