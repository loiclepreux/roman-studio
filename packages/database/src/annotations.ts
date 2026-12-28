import { randomUUID } from 'node:crypto';
import type { DatabaseSync, SQLInputValue } from 'node:sqlite';

import { AppError } from '@roman-studio/core';

import { translateStorageError } from './sqliteErrors.ts';

/**
 * Notes privées et commentaires ancrés (L12.02 ; REQ-FUN-032.01 à 032.04,
 * 028.04 ; description docs/project/l12-spec.md).
 *
 * Stockage seul : la règle de suivi des passages (POC-07, D59) et les
 * commandes arrivent en L12.03 et L12.04. Chaque écriture est atomique et
 * inscrit son action dans l'historique de l'annotation, avec l'auteur et
 * la date (RM-032).
 */

export const ANNOTATION_BODY_MAX = 10_000;

export type AnnotationKind = 'note' | 'comment';
export type CommentStatus = 'open' | 'resolved';
export type AnchorState = 'attached' | 'stale' | 'ambiguous' | 'orphaned';
export type AnnotationAction =
  | 'created'
  | 'edited'
  | 'resolved'
  | 'reopened'
  | 'reattached'
  | 'quote_accepted'
  | 'moved'
  | 'anchor';

/** Ancre du chapitre 32 (positions UTF-16 dans le texte du bloc). */
export interface StoredAnchor {
  readonly blockId: string;
  readonly revisionId: string;
  readonly from: number;
  readonly to: number;
  readonly quote: string;
  readonly prefix: string;
  readonly suffix: string;
  readonly quoteHash: string;
  readonly state: AnchorState;
}

interface AnnotationBase {
  readonly id: string;
  readonly projectId: string;
  readonly manuscriptId: string;
  readonly body: string;
  readonly author: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface NoteRecord extends AnnotationBase {
  readonly kind: 'note';
  readonly sceneId: string;
}

export interface CommentRecord extends AnnotationBase {
  readonly kind: 'comment';
  readonly status: CommentStatus;
  readonly anchor: StoredAnchor;
}

export type AnnotationRecord = NoteRecord | CommentRecord;

export interface AnnotationEvent {
  readonly id: string;
  readonly annotationId: string;
  readonly action: AnnotationAction;
  readonly detail: Readonly<Record<string, unknown>>;
  readonly author: string;
  readonly at: string;
}

/** Mise à jour d'ancre après un enregistrement du texte (L12.03). */
export interface AnchorUpdate {
  readonly id: string;
  readonly anchor: StoredAnchor;
}

type Row = Record<string, unknown>;

function anchorOf(row: Row): StoredAnchor {
  return {
    blockId: String(row['block_id']),
    revisionId: String(row['revision_id']),
    from: Number(row['anchor_from']),
    to: Number(row['anchor_to']),
    quote: String(row['quote']),
    prefix: String(row['prefix']),
    suffix: String(row['suffix']),
    quoteHash: String(row['quote_hash']),
    state: String(row['anchor_state']) as AnchorState,
  };
}

function recordOf(row: Row): AnnotationRecord {
  const base = {
    id: String(row['id']),
    projectId: String(row['project_id']),
    manuscriptId: String(row['manuscript_id']),
    body: String(row['body']),
    author: String(row['author']),
    createdAt: String(row['created_at']),
    updatedAt: String(row['updated_at']),
  };

  return row['kind'] === 'note'
    ? { ...base, kind: 'note', sceneId: String(row['scene_id']) }
    : {
        ...base,
        kind: 'comment',
        status: String(row['status']) as CommentStatus,
        anchor: anchorOf(row),
      };
}

/** Détail d'historique d'une ancre : tout sauf le contexte. */
function anchorDetail(anchor: StoredAnchor): Record<string, unknown> {
  return {
    state: anchor.state,
    blockId: anchor.blockId,
    revisionId: anchor.revisionId,
    from: anchor.from,
    to: anchor.to,
    quote: anchor.quote,
  };
}

function checkBody(body: string): void {
  if (body.length > ANNOTATION_BODY_MAX) {
    throw new AppError(
      'INVALID',
      `Une annotation contient au plus ${ANNOTATION_BODY_MAX.toLocaleString('fr-FR')} caractères.`,
    );
  }
}

function checkAnchor(anchor: StoredAnchor): void {
  if (anchor.to - anchor.from !== anchor.quote.length || anchor.quote.length === 0) {
    throw new AppError(
      'INVALID',
      'Ancre incohérente : la citation ne correspond pas aux positions.',
    );
  }
}

export class SqliteAnnotationStore {
  readonly #database: DatabaseSync;

  #savepoint = 0;

  constructor(database: DatabaseSync) {
    this.#database = database;
  }

  #get(sql: string, ...values: SQLInputValue[]): Row | undefined {
    return this.#database.prepare(sql).get(...values) as Row | undefined;
  }

  #all(sql: string, ...values: SQLInputValue[]): Row[] {
    return this.#database.prepare(sql).all(...values) as Row[];
  }

  #run(sql: string, ...values: SQLInputValue[]): void {
    this.#database.prepare(sql).run(...values);
  }

  #atomic<T>(work: () => T): T {
    this.#savepoint += 1;
    const name = `rs_annotations_${String(this.#savepoint)}`;
    this.#database.exec(`SAVEPOINT ${name}`);

    try {
      const result = work();
      this.#database.exec(`RELEASE ${name}`);
      return result;
    } catch (error) {
      if (this.#database.isTransaction) {
        this.#database.exec(`ROLLBACK TO ${name}`);
        this.#database.exec(`RELEASE ${name}`);
      }

      throw translateStorageError(error);
    }
  }

  #event(
    annotation: { id: string; projectId: string; manuscriptId: string },
    action: AnnotationAction,
    detail: Record<string, unknown>,
    author: string,
    at: string,
  ): void {
    this.#run(
      `INSERT INTO annotation_events
         (id, annotation_id, project_id, manuscript_id, action, detail_json, author, at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      randomUUID(),
      annotation.id,
      annotation.projectId,
      annotation.manuscriptId,
      action,
      JSON.stringify(detail),
      author,
      at,
    );
  }

  #projectOf(manuscriptId: string): string {
    const row = this.#get('SELECT project_id FROM manuscripts WHERE id = ?', manuscriptId);

    if (row === undefined) {
      throw new AppError('NOT_FOUND', 'Ouvrage introuvable.');
    }

    return String(row['project_id']);
  }

  #require(id: string): AnnotationRecord {
    const row = this.#get('SELECT * FROM annotations WHERE id = ?', id);

    if (row === undefined) {
      throw new AppError('NOT_FOUND', 'Annotation introuvable.');
    }

    return recordOf(row);
  }

  #requireComment(id: string): CommentRecord {
    const record = this.#require(id);

    if (record.kind !== 'comment') {
      throw new AppError('INVALID', 'Cette action ne concerne que les commentaires.');
    }

    return record;
  }

  createNote(input: {
    id?: string;
    manuscriptId: string;
    sceneId: string;
    body: string;
    author: string;
    now: string;
  }): NoteRecord {
    checkBody(input.body);
    const id = input.id ?? randomUUID();

    return this.#atomic(() => {
      const projectId = this.#projectOf(input.manuscriptId);
      this.#run(
        `INSERT INTO annotations
           (id, project_id, manuscript_id, kind, body, author, created_at, updated_at, scene_id)
         VALUES (?, ?, ?, 'note', ?, ?, ?, ?, ?)`,
        id,
        projectId,
        input.manuscriptId,
        input.body,
        input.author,
        input.now,
        input.now,
        input.sceneId,
      );
      this.#event(
        { id, projectId, manuscriptId: input.manuscriptId },
        'created',
        { sceneId: input.sceneId },
        input.author,
        input.now,
      );
      return this.#require(id) as NoteRecord;
    });
  }

  createComment(input: {
    id?: string;
    manuscriptId: string;
    anchor: StoredAnchor;
    body: string;
    author: string;
    now: string;
  }): CommentRecord {
    checkBody(input.body);
    checkAnchor(input.anchor);
    const id = input.id ?? randomUUID();
    const a = input.anchor;

    return this.#atomic(() => {
      const projectId = this.#projectOf(input.manuscriptId);
      this.#run(
        `INSERT INTO annotations
           (id, project_id, manuscript_id, kind, body, author, created_at, updated_at, status,
            block_id, revision_id, anchor_from, anchor_to, quote, prefix, suffix, quote_hash,
            anchor_state)
         VALUES (?, ?, ?, 'comment', ?, ?, ?, ?, 'open', ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        id,
        projectId,
        input.manuscriptId,
        input.body,
        input.author,
        input.now,
        input.now,
        a.blockId,
        a.revisionId,
        a.from,
        a.to,
        a.quote,
        a.prefix,
        a.suffix,
        a.quoteHash,
        a.state,
      );
      this.#event(
        { id, projectId, manuscriptId: input.manuscriptId },
        'created',
        anchorDetail(a),
        input.author,
        input.now,
      );
      return this.#require(id) as CommentRecord;
    });
  }

  /** Une annotation ; NOT_FOUND si elle n'existe pas. */
  get(id: string): AnnotationRecord {
    return this.#require(id);
  }

  /** Toutes les annotations d'un ouvrage, dans l'ordre de création. */
  list(manuscriptId: string): AnnotationRecord[] {
    return this.#all(
      'SELECT * FROM annotations WHERE manuscript_id = ? ORDER BY created_at, rowid',
      manuscriptId,
    ).map(recordOf);
  }

  /** Historique daté d'une annotation, du plus ancien au plus récent. */
  events(id: string): AnnotationEvent[] {
    this.#require(id);
    return this.#all(
      'SELECT * FROM annotation_events WHERE annotation_id = ? ORDER BY at, rowid',
      id,
    ).map((row) => ({
      id: String(row['id']),
      annotationId: String(row['annotation_id']),
      action: String(row['action']) as AnnotationAction,
      detail: JSON.parse(String(row['detail_json'])) as Record<string, unknown>,
      author: String(row['author']),
      at: String(row['at']),
    }));
  }

  editBody(id: string, body: string, author: string, now: string): AnnotationRecord {
    checkBody(body);

    return this.#atomic(() => {
      const record = this.#require(id);

      if (record.body === body) {
        return record;
      }

      this.#run('UPDATE annotations SET body = ?, updated_at = ? WHERE id = ?', body, now, id);
      this.#event(record, 'edited', {}, author, now);
      return this.#require(id);
    });
  }

  /** Résoudre ou rouvrir un commentaire (REQ-FUN-032.03). */
  setStatus(id: string, status: CommentStatus, author: string, now: string): CommentRecord {
    return this.#atomic(() => {
      const record = this.#requireComment(id);

      if (record.status === status) {
        throw new AppError(
          'CONFLICT',
          status === 'resolved'
            ? 'Ce commentaire est déjà résolu.'
            : 'Ce commentaire est déjà ouvert.',
        );
      }

      this.#run('UPDATE annotations SET status = ?, updated_at = ? WHERE id = ?', status, now, id);
      this.#event(record, status === 'resolved' ? 'resolved' : 'reopened', {}, author, now);
      return this.#require(id) as CommentRecord;
    });
  }

  /**
   * Nouvelle ancre choisie par l'auteur (REQ-FUN-032.04) : rattachement à
   * un autre passage, ou nouveau texte du passage gardé.
   */
  reattach(
    id: string,
    anchor: StoredAnchor,
    reason: 'reattached' | 'quote_accepted',
    author: string,
    now: string,
  ): CommentRecord {
    checkAnchor(anchor);

    if (anchor.state !== 'attached') {
      throw new AppError('INVALID', 'Un rattachement donne une ancre attachée.');
    }

    return this.#atomic(() => {
      const record = this.#requireComment(id);
      this.#writeAnchor(id, anchor, now);
      this.#event(record, reason, anchorDetail(anchor), author, now);
      return this.#require(id) as CommentRecord;
    });
  }

  /**
   * Positions et états des ancres après un enregistrement du texte : à
   * appeler dans la transaction qui publie la révision (même
   * enregistrement, § 7.2). Un changement d'état est inscrit dans
   * l'historique ; un simple décalage ne l'est pas.
   */
  updateAnchors(manuscriptId: string, updates: readonly AnchorUpdate[], now: string): void {
    for (const update of updates) {
      checkAnchor(update.anchor);
    }

    this.#atomic(() => {
      for (const update of updates) {
        const record = this.#requireComment(update.id);

        if (record.manuscriptId !== manuscriptId) {
          throw new AppError('INVALID', 'Annotation d’un autre ouvrage.');
        }

        this.#writeAnchor(update.id, update.anchor, record.updatedAt);

        if (record.anchor.state !== update.anchor.state) {
          this.#event(record, 'anchor', anchorDetail(update.anchor), record.author, now);
        }
      }
    });
  }

  #writeAnchor(id: string, a: StoredAnchor, updatedAt: string): void {
    this.#run(
      `UPDATE annotations SET block_id = ?, revision_id = ?, anchor_from = ?, anchor_to = ?,
         quote = ?, prefix = ?, suffix = ?, quote_hash = ?, anchor_state = ?, updated_at = ?
       WHERE id = ?`,
      a.blockId,
      a.revisionId,
      a.from,
      a.to,
      a.quote,
      a.prefix,
      a.suffix,
      a.quoteHash,
      a.state,
      updatedAt,
      id,
    );
  }

  /** Note privée rattachée à une autre scène (point F de la description). */
  moveNote(id: string, sceneId: string, author: string, now: string): NoteRecord {
    return this.#atomic(() => {
      const record = this.#require(id);

      if (record.kind !== 'note') {
        throw new AppError('INVALID', 'Cette action ne concerne que les notes privées.');
      }

      this.#run(
        'UPDATE annotations SET scene_id = ?, updated_at = ? WHERE id = ?',
        sceneId,
        now,
        id,
      );
      this.#event(record, 'moved', { from: record.sceneId, to: sceneId }, author, now);
      return this.#require(id) as NoteRecord;
    });
  }

  /** Suppression définitive, demandée par l'auteur, avec l'historique. */
  delete(id: string): void {
    this.#atomic(() => {
      this.#require(id);
      this.#run('DELETE FROM annotation_events WHERE annotation_id = ?', id);
      this.#run('DELETE FROM annotations WHERE id = ?', id);
    });
  }
}
