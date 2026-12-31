import { anchorText, verifyAnchor, type BlockNode } from '@roman-studio/shared';

import type { ManuscriptState } from './tree.ts';

/**
 * Notes privées et commentaires ancrés : modèle et port de stockage
 * (L12.02, L12.04 ; REQ-FUN-032.01 à 032.04, 028.04 ; description
 * docs/project/l12-spec.md). L'adaptateur SQLite est
 * SqliteAnnotationStore (@roman-studio/database).
 */

export const ANNOTATION_BODY_MAX = 10_000;
export const ANNOTATION_AUTHOR = 'Auteur';
/** Contexte conservé de part et d'autre du passage (unités UTF-16). */
export const ANCHOR_CONTEXT = 32;

export type AnnotationKind = 'note' | 'comment';
export type CommentStatus = 'open' | 'resolved';
export const ANCHOR_STATES = ['attached', 'stale', 'ambiguous', 'orphaned'] as const;
export type AnchorState = (typeof ANCHOR_STATES)[number];
export type AnnotationAction =
  | 'created'
  | 'edited'
  | 'resolved'
  | 'reopened'
  | 'reattached'
  | 'quote_accepted'
  | 'moved'
  | 'anchor';

/** Ancre du chapitre 32 (positions UTF-16 dans le texte d'ancrage du bloc). */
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

export interface AnchorUpdate {
  readonly id: string;
  readonly anchor: StoredAnchor;
}

/** Port de stockage ; chaque écriture est atomique et inscrite dans l'historique. */
export interface AnnotationStore {
  createNote(input: {
    id?: string;
    manuscriptId: string;
    sceneId: string;
    body: string;
    author: string;
    now: string;
  }): NoteRecord;
  createComment(input: {
    id?: string;
    manuscriptId: string;
    anchor: StoredAnchor;
    body: string;
    author: string;
    now: string;
  }): CommentRecord;
  get(id: string): AnnotationRecord;
  list(manuscriptId: string): AnnotationRecord[];
  events(id: string): AnnotationEvent[];
  editBody(id: string, body: string, author: string, now: string): AnnotationRecord;
  setStatus(id: string, status: CommentStatus, author: string, now: string): CommentRecord;
  reattach(
    id: string,
    anchor: StoredAnchor,
    reason: 'reattached' | 'quote_accepted',
    author: string,
    now: string,
  ): CommentRecord;
  updateAnchors(manuscriptId: string, updates: readonly AnchorUpdate[], now: string): void;
  moveNote(id: string, sceneId: string, author: string, now: string): NoteRecord;
  delete(id: string): void;
}

/** Ancre telle que l'éditeur la publie à l'enregistrement (L12.03). */
export interface EditorAnchorReport {
  readonly id: string;
  readonly blockId: string;
  readonly from: number;
  readonly to: number;
  readonly quote: string;
  readonly state: AnchorState;
}

/** Tous les blocs d'un état, par identifiant. */
export function blocksById(state: ManuscriptState): Map<string, BlockNode> {
  const blocks = new Map<string, BlockNode>();

  for (const chapter of state.chapters) {
    for (const scene of chapter.scenes) {
      for (const block of scene.blocks) {
        blocks.set(block.id, block.node);
      }
    }
  }

  return blocks;
}

/** Scènes présentes dans un état. */
export function sceneIds(state: ManuscriptState): Set<string> {
  return new Set(state.chapters.flatMap((chapter) => chapter.scenes.map((scene) => scene.id)));
}

/**
 * Ancres après la publication d'une révision, dans la même transaction
 * (description L12, §§ 7.2 et 7.3) :
 * - commentaires suivis par l'éditeur : son état, vérifié — « attachée »
 *   seulement si la citation est bien à cette place ;
 * - autres commentaires attachés ou au texte modifié : vérifiés à leur
 *   place, sans recherche ailleurs ;
 * - à résoudre et orphelins : inchangés (réattachement par l'auteur).
 * Une ancre publiée pour un commentaire qui n'existe plus dans cet
 * ouvrage (supprimé entre-temps) est ignorée : l'enregistrement du texte
 * ne doit jamais échouer pour elle. Seuls les changements sont écrits.
 */
export function reconcileAnchors(
  annotations: AnnotationStore,
  manuscriptId: string,
  state: ManuscriptState,
  revisionId: string,
  reports: readonly EditorAnchorReport[],
  now: string,
): number {
  const blocks = blocksById(state);
  const byId = new Map(reports.map((report) => [report.id, report]));
  const updates: AnchorUpdate[] = [];
  const comments = annotations
    .list(manuscriptId)
    .filter((record): record is CommentRecord => record.kind === 'comment');
  for (const comment of comments) {
    const current = comment.anchor;
    const report = byId.get(comment.id);
    let next: Pick<StoredAnchor, 'blockId' | 'from' | 'to' | 'state'>;

    if (report !== undefined) {
      const live = report.state === 'attached' || report.state === 'stale';
      const node = blocks.get(report.blockId);
      const valid = report.from >= 0 && report.to > report.from;

      if (!live) {
        next = {
          blockId: current.blockId,
          from: current.from,
          to: current.to,
          state: report.state,
        };
      } else if (node === undefined || !valid) {
        next = { blockId: current.blockId, from: current.from, to: current.to, state: 'orphaned' };
      } else {
        const here = anchorText(node).slice(report.from, report.to) === current.quote;
        next = {
          blockId: report.blockId,
          from: report.from,
          to: report.to,
          state: report.state === 'attached' && here ? 'attached' : 'stale',
        };
      }
    } else if (current.state === 'attached' || current.state === 'stale') {
      next = {
        blockId: current.blockId,
        from: current.from,
        to: current.to,
        state: verifyAnchor(blocks, current),
      };
    } else {
      continue;
    }

    const changed =
      next.state !== current.state ||
      next.blockId !== current.blockId ||
      next.from !== current.from ||
      next.to !== current.to;

    if (changed) {
      updates.push({ id: comment.id, anchor: { ...current, ...next, revisionId } });
    }
  }

  if (updates.length > 0) {
    annotations.updateAnchors(manuscriptId, updates, now);
  }

  return updates.length;
}
