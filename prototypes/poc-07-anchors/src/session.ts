/**
 * POC-07 — Session d'édition sans écran : état ProseMirror avec
 * historique (annuler / rétablir), ancres et registre des blocs.
 */
import type { Node } from '@tiptap/pm/model';
import { EditorState, type Transaction } from '@tiptap/pm/state';
import {
  closeHistory,
  history,
  isHistoryTransaction,
  redo,
  undo,
  undoDepth,
} from '@tiptap/pm/history';
import { createTracking, type Anchor, type AnchorTracking } from './anchor.ts';
import { BlockRegistry, dedupeIds } from './blocks.ts';
import {
  DEFAULT_OPTIONS,
  insertedIntervals,
  resolveAnchor,
  type ResolveOptions,
} from './resolve.ts';

export class AnchorSession {
  state: EditorState;
  revisionId = 0;
  readonly registry = new BlockRegistry();
  readonly trackings = new Map<string, AnchorTracking>();
  private counter = 0;
  private readonly options: ResolveOptions;

  constructor(doc: Node, options: ResolveOptions = DEFAULT_OPTIONS) {
    this.options = options;
    this.state = EditorState.create({ doc, plugins: [history()] });
  }

  get doc(): Node {
    return this.state.doc;
  }

  nextId(kind: 'scene' | 'paragraph'): string {
    this.counter += 1;
    return `${kind === 'scene' ? 'sc' : 'p'}-new-${this.counter}`;
  }

  addAnchor(id: string, blockId: string, from: number, to: number): Anchor {
    const tracking = createTracking(this.doc, id, blockId, from, to, this.revisionId);
    this.trackings.set(id, tracking);
    return tracking.anchor;
  }

  anchor(id: string): Anchor {
    const tracking = this.trackings.get(id);
    if (!tracking) throw new Error(`Ancre inconnue : ${id}`);
    return tracking.anchor;
  }

  /** Positions absolues courantes (essais uniquement). */
  range(id: string): { from: number; to: number } | null {
    return this.trackings.get(id)?.range ?? null;
  }

  /** Applique une modification de l'auteur : une transaction, une étape d'historique. */
  edit(build: (tr: Transaction) => void): boolean {
    const tr = this.state.tr;
    build(tr);
    if (!tr.docChanged) return false;
    dedupeIds(tr, (kind) => this.nextId(kind));
    closeHistory(tr);
    this.commit(tr);
    return true;
  }

  undo(): boolean {
    return this.runCommand(undo);
  }

  redo(): boolean {
    return this.runCommand(redo);
  }

  private runCommand(command: typeof undo): boolean {
    let produced: Transaction | null = null;
    const ok = command(this.state, (tr) => {
      produced = tr;
    });
    if (!ok || produced === null) return false;
    this.commit(produced);
    return true;
  }

  private commit(tr: Transaction): void {
    const depthBefore = undoDepth(this.state);
    this.state = this.state.apply(tr);
    this.revisionId += 1;
    const input = {
      before: tr.before,
      doc: tr.doc,
      mapping: tr.mapping,
      history: isHistoryTransaction(tr),
      depthBefore,
      depthAfter: undoDepth(this.state),
      revisionId: this.revisionId,
    };
    this.registry.record(tr.before, tr.doc, tr.mapping, this.revisionId);
    const inserted = insertedIntervals(tr.mapping);
    for (const tracking of this.trackings.values()) {
      resolveAnchor(tracking, input, inserted, this.options);
    }
  }
}
