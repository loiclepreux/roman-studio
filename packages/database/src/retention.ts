import type { DatabaseSync } from 'node:sqlite';

/**
 * Rétention de l'historique (L08.02 ; REQ-FUN-069.04, décision de
 * l'auteur) : toutes les versions de moins de 90 jours sont gardées ;
 * au-delà, seule la dernière version de chaque jour (heure du poste).
 *
 * Jamais retirées : la version publiée, la première version, toute version
 * qui porte un instantané, les versions d'importation (et leurs annexes).
 * Un manuscrit est trié en une transaction : tout ou rien. Les plans de
 * scènes et les versions de blocs qui ne servent plus à aucune version
 * gardée sont retirés ; les autres sont partagés et restent.
 */

export const RETENTION_DAYS = 90;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface PruneResult {
  /** Manuscrits dont au moins une version a été retirée. */
  readonly manuscripts: number;
  readonly revisions: number;
  readonly manifests: number;
  readonly blockVersions: number;
}

export interface PruneOptions {
  readonly now: Date;
  readonly days?: number;
  /** Jour local d'une date (par défaut : fuseau du poste). */
  readonly dayOf?: (date: Date) => string;
  /** Pour les essais de coupure : appelé dans la transaction, avant validation. */
  readonly checkpoint?: (manuscriptId: string) => void;
}

/** « 2026-12-17 » selon l'heure du poste. */
export function localDay(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${String(date.getFullYear())}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

interface RevisionRow {
  readonly id: string;
  readonly sequence: number;
  readonly createdAt: Date;
  readonly protected: boolean;
}

/** Versions à retirer d'un manuscrit (plus récentes d'abord, pour lisibilité). */
export function revisionsToPrune(
  revisions: readonly RevisionRow[],
  cutoff: Date,
  dayOf: (date: Date) => string,
): Set<string> {
  // Dernière version de chaque jour, parmi les anciennes.
  const lastOfDay = new Map<string, RevisionRow>();

  for (const revision of revisions) {
    if (revision.createdAt >= cutoff) {
      continue;
    }

    const day = dayOf(revision.createdAt);
    const known = lastOfDay.get(day);

    if (known === undefined || revision.sequence > known.sequence) {
      lastOfDay.set(day, revision);
    }
  }

  const kept = new Set([...lastOfDay.values()].map((revision) => revision.id));
  return new Set(
    revisions
      .filter(
        (revision) => revision.createdAt < cutoff && !revision.protected && !kept.has(revision.id),
      )
      .map((revision) => revision.id),
  );
}

function count(database: DatabaseSync, sql: string, ...values: string[]): number {
  return Number(Object.values(database.prepare(sql).get(...values) ?? {})[0] ?? 0);
}

/** Trie un manuscrit, en une transaction ; renvoie ce qui a été retiré. */
function pruneManuscript(
  database: DatabaseSync,
  manuscriptId: string,
  cutoff: Date,
  options: PruneOptions,
): Omit<PruneResult, 'manuscripts'> {
  const dayOf = options.dayOf ?? localDay;
  const rows = database
    .prepare(
      `SELECT r.id, r.sequence, r.created_at,
         (r.sequence = 1
          OR r.id = m.head_revision_id
          OR r.kind = 'import'
          OR EXISTS (SELECT 1 FROM snapshots s WHERE s.revision_id = r.id)
          OR EXISTS (SELECT 1 FROM revision_annexes a WHERE a.revision_id = r.id)
          OR EXISTS (SELECT 1 FROM imports i WHERE i.revision_id = r.id)) AS protected
       FROM revisions r JOIN manuscripts m ON m.id = r.manuscript_id
       WHERE r.manuscript_id = ?
       ORDER BY r.sequence`,
    )
    .all(manuscriptId)
    .map((row) => ({
      id: String(row['id']),
      sequence: Number(row['sequence']),
      createdAt: new Date(String(row['created_at'])),
      protected: Number(row['protected']) === 1,
    }));
  const pruned = revisionsToPrune(rows, cutoff, dayOf);

  if (pruned.size === 0) {
    return { revisions: 0, manifests: 0, blockVersions: 0 };
  }

  database.exec('BEGIN IMMEDIATE');

  try {
    database
      .prepare('INSERT INTO history_prunes (manuscript_id, requested_at) VALUES (?, ?)')
      .run(manuscriptId, options.now.toISOString());

    // Chaque version gardée est raccrochée à la version gardée précédente.
    let previousKept: string | undefined;
    let parentRemoved = false;

    for (const row of rows) {
      if (pruned.has(row.id)) {
        parentRemoved = true;
        continue;
      }

      if (parentRemoved && previousKept !== undefined) {
        database
          .prepare('UPDATE revisions SET parent_id = ? WHERE id = ?')
          .run(previousKept, row.id);
      }

      previousKept = row.id;
      parentRemoved = false;
    }

    const ids = [...pruned];
    const marks = ids.map(() => '?').join(', ');
    database.prepare(`DELETE FROM revision_scenes WHERE revision_id IN (${marks})`).run(...ids);
    database.prepare(`DELETE FROM revision_chapters WHERE revision_id IN (${marks})`).run(...ids);
    database.prepare(`DELETE FROM revisions WHERE id IN (${marks})`).run(...ids);

    // Plans de scènes qui ne servent plus à aucune version gardée.
    const orphanManifests = `
      SELECT id FROM scene_manifests m
      WHERE m.manuscript_id = ?
        AND NOT EXISTS (SELECT 1 FROM revision_scenes r WHERE r.scene_manifest_id = m.id)`;
    const manifests = count(database, `SELECT COUNT(*) FROM (${orphanManifests})`, manuscriptId);
    database
      .prepare(`DELETE FROM scene_manifest_blocks WHERE manifest_id IN (${orphanManifests})`)
      .run(manuscriptId);
    database
      .prepare(`DELETE FROM scene_manifests WHERE id IN (${orphanManifests})`)
      .run(manuscriptId);

    // Versions de blocs qui ne figurent plus dans aucun plan de scène.
    const orphanBlocks = `
      SELECT id FROM block_versions b
      WHERE b.manuscript_id = ?
        AND NOT EXISTS (SELECT 1 FROM scene_manifest_blocks s WHERE s.block_version_id = b.id)`;
    const blockVersions = count(database, `SELECT COUNT(*) FROM (${orphanBlocks})`, manuscriptId);
    database.prepare(`DELETE FROM block_versions WHERE id IN (${orphanBlocks})`).run(manuscriptId);

    database.prepare('DELETE FROM history_prunes WHERE manuscript_id = ?').run(manuscriptId);
    options.checkpoint?.(manuscriptId);

    if (database.prepare('PRAGMA foreign_key_check').all().length > 0) {
      throw new Error('Tri de l’historique refusé : référence brisée.');
    }

    database.exec('COMMIT');
    return { revisions: ids.length, manifests, blockVersions };
  } catch (error) {
    database.exec('ROLLBACK');
    throw error;
  }
}

/**
 * Trie l'historique de tous les manuscrits. Un manuscrit en échec n'en
 * empêche pas un autre ; l'échec est relancé à la fin, après les autres.
 */
export function pruneHistory(database: DatabaseSync, options: PruneOptions): PruneResult {
  const cutoff = new Date(options.now.getTime() - (options.days ?? RETENTION_DAYS) * DAY_MS);
  const manuscriptIds = database
    .prepare('SELECT id FROM manuscripts ORDER BY id')
    .all()
    .map((row) => String(row['id']));
  let manuscripts = 0;
  let revisions = 0;
  let manifests = 0;
  let blockVersions = 0;
  let failure: unknown;

  for (const manuscriptId of manuscriptIds) {
    try {
      const result = pruneManuscript(database, manuscriptId, cutoff, options);

      if (result.revisions > 0) {
        manuscripts += 1;
        revisions += result.revisions;
        manifests += result.manifests;
        blockVersions += result.blockVersions;
      }
    } catch (error) {
      failure ??= error;
    }
  }

  if (failure !== undefined) {
    throw failure instanceof Error ? failure : new Error(String(failure));
  }

  return { manuscripts, revisions, manifests, blockVersions };
}

/** Réglage : jour local du dernier tri réussi. */
export const LAST_PRUNE_KEY = 'history.lastprune';

export type DailyPrune =
  ({ readonly outcome: 'pruned' } & PruneResult) | { readonly outcome: 'skipped' };

/**
 * Tri au démarrage, au plus une fois par jour (L08.02) : sauté si un tri a
 * déjà réussi ce jour-là ; le jour n'est noté qu'après un tri réussi.
 */
export function pruneHistoryDaily(
  database: DatabaseSync,
  settings: { get(key: string): unknown; set(key: string, value: unknown): void },
  options: PruneOptions,
): DailyPrune {
  const today = (options.dayOf ?? localDay)(options.now);

  if (settings.get(LAST_PRUNE_KEY) === today) {
    return { outcome: 'skipped' };
  }

  const result = pruneHistory(database, options);
  settings.set(LAST_PRUNE_KEY, today);
  return { outcome: 'pruned', ...result };
}
