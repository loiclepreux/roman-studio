/**
 * POC-07 — Modèle d'ancre (cahier des charges, chapitre 32).
 *
 * `Ancre = {blockId, revisionId, from, to, quote, prefix, suffix,
 * quoteHash, state}`, positions en unités UTF-16 dans le texte du bloc.
 */
import { createHash } from 'node:crypto';
import type { Node } from '@tiptap/pm/model';

/** Les quatre états validés par l'auteur (protocole, § 7). */
export const ANCHOR_STATES = ['attached', 'stale', 'ambiguous', 'orphaned'] as const;
export type AnchorState = (typeof ANCHOR_STATES)[number];

export const STATE_LABELS: Record<AnchorState, string> = {
  attached: 'Attachée',
  stale: 'Obsolète',
  ambiguous: 'À résoudre',
  orphaned: 'Orpheline',
};

/** Longueur maximale du contexte conservé de part et d'autre. */
export const CONTEXT_LENGTH = 32;

export interface AnchorHistoryEntry {
  revisionId: number;
  state: AnchorState;
  blockId: string;
  from: number;
  to: number;
}

export interface Anchor {
  id: string;
  blockId: string;
  revisionId: number;
  from: number;
  to: number;
  quote: string;
  prefix: string;
  suffix: string;
  quoteHash: string;
  state: AnchorState;
  /** Historique consultable des états (TEST-ANCH-03). */
  history: AnchorHistoryEntry[];
}

/**
 * Données internes de suivi : jamais exposées à l'interface.
 * - `range` : positions absolues dans le document courant (attachée ou
 *   obsolète) ;
 * - `trace` : position absolue où le passage a disparu (à résoudre ou
 *   orpheline) ;
 * - `lost` : document et positions juste avant la disparition du passage,
 *   et position dans l'historique (profondeur d'annulation avant et après).
 *   Seule la transaction d'historique qui annule exactement cette
 *   disparition, et redonne le même document, peut le rendre.
 */
export interface AnchorTracking {
  anchor: Anchor;
  range: { from: number; to: number } | null;
  trace: number;
  lost: {
    doc: Node;
    range: { from: number; to: number };
    depthBefore: number;
    depthAfter: number;
  } | null;
}

export function hashQuote(quote: string): string {
  return createHash('sha256').update(quote, 'utf8').digest('hex');
}

/** Position absolue du début du contenu de chaque paragraphe, par identifiant. */
export function paragraphIndex(doc: Node): Map<string, { pos: number; node: Node }> {
  const index = new Map<string, { pos: number; node: Node }>();
  doc.descendants((node, pos) => {
    if (node.type.name === 'paragraph') {
      index.set(String(node.attrs['id']), { pos: pos + 1, node });
      return false;
    }
    return true;
  });
  return index;
}

export function createTracking(
  doc: Node,
  id: string,
  blockId: string,
  from: number,
  to: number,
  revisionId: number,
): AnchorTracking {
  const block = paragraphIndex(doc).get(blockId);
  if (!block) throw new Error(`Bloc inconnu : ${blockId}`);
  const text = block.node.textContent;
  if (!(from >= 0 && from < to && to <= text.length)) {
    throw new Error(`Passage invalide : ${from}..${to} (longueur ${text.length})`);
  }
  const quote = text.slice(from, to);
  const anchor: Anchor = {
    id,
    blockId,
    revisionId,
    from,
    to,
    quote,
    prefix: text.slice(Math.max(0, from - CONTEXT_LENGTH), from),
    suffix: text.slice(to, to + CONTEXT_LENGTH),
    quoteHash: hashQuote(quote),
    state: 'attached',
    history: [{ revisionId, state: 'attached', blockId, from, to }],
  };
  return {
    anchor,
    range: { from: block.pos + from, to: block.pos + to },
    trace: block.pos + from,
    lost: null,
  };
}
