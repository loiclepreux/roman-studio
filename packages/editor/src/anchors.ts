import { Extension, type Editor } from '@tiptap/core';
import { isHistoryTransaction, undoDepth } from '@tiptap/pm/history';
import type { Node as ProseNode } from '@tiptap/pm/model';
import { Plugin, PluginKey, type EditorState, type Transaction } from '@tiptap/pm/state';
import { Decoration, DecorationSet } from '@tiptap/pm/view';
import type { Mapping } from '@tiptap/pm/transform';

/**
 * Suivi des passages commentés dans l'éditeur (L12.03 ; REQ-FUN-028.04 ;
 * règle de POC-07, décision D59 ; description L12, § 7.2).
 *
 * - Positions remappées à chaque transaction, bords non élargis.
 * - Passage retrouvé à l'identique : attachée ; modifié : texte modifié
 *   (« stale »), même s'il est toujours à sa place.
 * - Passage disparu : recherché seulement dans le texte inséré par la même
 *   transaction (glisser-déposer), l'extrait inséré reproduisant le texte
 *   d'origine ; unicité dans tout le document ; dans le bloc, les blocs
 *   suivants ou le bloc qui porte l'identifiant d'origine. Sinon : à
 *   résoudre (plusieurs) ou orpheline (aucune).
 * - Une ancre perdue ne revient que par l'« annuler » ou le « rétablir »
 *   qui défait exactement sa disparition et redonne le même document.
 *   L'éditeur regroupe les frappes rapprochées en une seule étape
 *   d'annulation : la référence est alors le début de cette étape.
 * - Jamais de rattachement automatique à un autre passage.
 *
 * Positions publiées : unités UTF-16 dans le texte d'ancrage du bloc de
 * premier niveau (`anchorText` de @roman-studio/shared).
 */

export type EditorAnchorState = 'attached' | 'stale' | 'ambiguous' | 'orphaned';

export interface EditorAnchor {
  readonly id: string;
  readonly blockId: string;
  readonly from: number;
  readonly to: number;
  readonly quote: string;
  readonly state: EditorAnchorState;
  /** Vrai : passage suivi mais pas surligné (commentaire résolu). */
  readonly quiet?: boolean;
}

interface Range {
  readonly from: number;
  readonly to: number;
}

interface Lost {
  readonly doc: ProseNode;
  readonly range: Range;
  readonly depthBefore: number;
  readonly depthAfter: number;
}

interface Tracking {
  readonly stored: EditorAnchor;
  /** Positions dans le document courant (attachée ou texte modifié). */
  readonly range: Range | null;
  /** État quand le passage est perdu. */
  readonly lostState: 'ambiguous' | 'orphaned' | null;
  readonly trace: number;
  readonly lost: Lost | null;
  /** Positions au début de l'étape d'annulation en cours (dans `groupDoc`). */
  readonly group: Range | null;
}

interface AnchorsState {
  readonly trackings: ReadonlyMap<string, Tracking>;
  /** Document au début de l'étape d'annulation en cours. */
  readonly groupDoc: ProseNode | null;
  readonly groupDepth: number;
}

type AnchorsMeta =
  | { readonly set: readonly EditorAnchor[] }
  | { readonly add: EditorAnchor }
  | { readonly remove: string }
  | { readonly quiet: { readonly id: string; readonly quiet: boolean } };

export const anchorsKey = new PluginKey<AnchorsState>('rsAnchors');

// ---------------------------------------------------------------------------
// Texte d'ancrage

interface Chars {
  readonly text: string;
  /** Position dans le document de chaque unité UTF-16 ; -1 : séparateur. */
  readonly positions: readonly number[];
}

/** Texte courant d'un paragraphe : texte, « \n » pour un saut de ligne, rien pour une note. */
function textblockChars(node: ProseNode, start: number): Chars {
  let text = '';
  const positions: number[] = [];
  let position = start + 1;

  node.forEach((child) => {
    if (child.isText) {
      const value = child.text ?? '';
      text += value;

      for (let index = 0; index < value.length; index += 1) {
        positions.push(position + index);
      }
    } else if (child.type.name === 'hardBreak') {
      text += '\n';
      positions.push(position);
    }

    position += child.nodeSize;
  });

  return { text, positions };
}

function textblocksOf(block: ProseNode, start: number): { node: ProseNode; start: number }[] {
  if (block.isTextblock) {
    return [{ node: block, start }];
  }

  const found: { node: ProseNode; start: number }[] = [];
  block.descendants((child, position) => {
    if (child.isTextblock) {
      found.push({ node: child, start: start + 1 + position });
      return false;
    }

    return true;
  });
  return found;
}

/** Texte d'ancrage d'un bloc de premier niveau (identique à `anchorText`). */
export function blockAnchorChars(block: ProseNode, start: number): Chars {
  let text = '';
  const positions: number[] = [];

  textblocksOf(block, start).forEach(({ node, start: at }, index) => {
    if (index > 0) {
      text += '\n';
      positions.push(-1);
    }

    const chars = textblockChars(node, at);
    text += chars.text;
    positions.push(...chars.positions);
  });

  return { text, positions };
}

interface TopLevel {
  readonly node: ProseNode;
  readonly start: number;
  readonly index: number;
  readonly blockId: string;
}

function topLevelAt(doc: ProseNode, position: number): TopLevel | null {
  const $position = doc.resolve(position);

  if ($position.depth < 1) {
    return null;
  }

  return {
    node: $position.node(1),
    start: $position.before(1),
    index: $position.index(0),
    blockId: String($position.node(1).attrs['blockId'] ?? ''),
  };
}

function topLevelById(doc: ProseNode, blockId: string): TopLevel | null {
  let found: TopLevel | null = null;
  doc.forEach((node, offset, index) => {
    if (found === null && node.attrs['blockId'] === blockId) {
      found = { node, start: offset, index, blockId };
    }
  });
  return found;
}

/** Positions du document d'un passage publié ; null s'il n'existe pas tel quel. */
function toAbsolute(doc: ProseNode, anchor: EditorAnchor): Range | null {
  const block = topLevelById(doc, anchor.blockId);

  if (block === null) {
    return null;
  }

  const { text, positions } = blockAnchorChars(block.node, block.start);

  if (!(anchor.from >= 0 && anchor.from < anchor.to && anchor.to <= text.length)) {
    return null;
  }

  const slice = positions.slice(anchor.from, anchor.to);

  if (slice.includes(-1)) {
    return null;
  }

  const first = slice[0];
  const last = slice.at(-1);
  return first === undefined || last === undefined ? null : { from: first, to: last + 1 };
}

interface Located {
  readonly blockId: string;
  readonly from: number;
  readonly to: number;
  readonly text: string;
  /** Le passage tient dans un seul paragraphe. */
  readonly single: boolean;
}

/** Bloc et positions publiées d'un passage du document. */
function locate(doc: ProseNode, range: Range): Located | null {
  const block = topLevelAt(doc, range.from);

  if (block === null) {
    return null;
  }

  const { text, positions } = blockAnchorChars(block.node, block.start);
  let from = -1;
  let to = -1;

  positions.forEach((position, index) => {
    if (position === -1) {
      return;
    }

    if (from === -1 && position >= range.from && position < range.to) {
      from = index;
    }

    if (position >= range.from && position < range.to) {
      to = index + 1;
    }
  });

  if (from === -1) {
    return null;
  }

  const $from = doc.resolve(range.from);
  const $to = doc.resolve(range.to);
  const single = $from.parent === $to.parent && $from.parent.isTextblock;
  return { blockId: block.blockId, from, to, text: text.slice(from, to), single };
}

function attachedAt(doc: ProseNode, range: Range, quote: string): boolean {
  const located = locate(doc, range);
  return located !== null && located.single && located.text === quote;
}

// ---------------------------------------------------------------------------
// Recherche d'un passage déplacé dans la même transaction

type Interval = readonly [number, number];

/** Intervalles insérés par chaque étape de la transaction, dans le document final. */
function insertedIntervals(mapping: Mapping): Interval[] {
  const intervals: Interval[] = [];
  mapping.maps.forEach((map, index) => {
    const rest = mapping.slice(index + 1);
    map.forEach((_oldStart, _oldEnd, newStart, newEnd) => {
      if (newEnd <= newStart) {
        return;
      }

      const start = rest.map(newStart, 1);
      const end = rest.map(newEnd, -1);

      if (end > start) {
        intervals.push([start, end]);
      }
    });
  });
  return intervals;
}

interface Reference {
  readonly text: string;
  readonly from: number;
  readonly blockId: string;
}

function referenceOf(doc: ProseNode, range: Range): Reference | null {
  const $from = doc.resolve(range.from);
  const block = topLevelAt(doc, range.from);

  if (!$from.parent.isTextblock || block === null) {
    return null;
  }

  const chars = textblockChars($from.parent, $from.before());
  const from = chars.positions.indexOf(range.from);
  return from === -1 ? null : { text: chars.text, from, blockId: block.blockId };
}

function findMoved(
  doc: ProseNode,
  inserted: readonly Interval[],
  point: number,
  quote: string,
  reference: Reference,
): { range: Range; inZone: boolean }[] {
  const $point = doc.resolve(Math.min(Math.max(point, 0), doc.content.size));
  // Bloc contenant le point, ou, entre deux blocs, celui qui suit.
  const zoneStart = $point.index(0);
  const found: { range: Range; inZone: boolean }[] = [];

  doc.forEach((block, offset, index) => {
    const inZone = index >= zoneStart || block.attrs['blockId'] === reference.blockId;

    for (const { node, start } of textblocksOf(block, offset)) {
      const { text, positions } = textblockChars(node, start);

      for (const [s, e] of inserted) {
        const first = positions.findIndex((position) => position >= s && position < e);

        if (first === -1) {
          continue;
        }

        let end = first;

        while (end < positions.length && (positions[end] ?? -1) < e) {
          end += 1;
        }

        const chunk = text.slice(first, end);

        for (let at = chunk.indexOf(quote); at !== -1; at = chunk.indexOf(quote, at + 1)) {
          const origin = reference.from - at;

          if (origin < 0 || reference.text.slice(origin, origin + chunk.length) !== chunk) {
            continue;
          }

          const from = positions[first + at];
          const last = positions[first + at + quote.length - 1];

          if (from === undefined || last === undefined) {
            continue;
          }

          if (!found.some((candidate) => candidate.range.from === from)) {
            found.push({ range: { from, to: last + 1 }, inZone });
          }
        }
      }
    }
  });

  return found;
}

// ---------------------------------------------------------------------------
// Greffon

function depth(state: EditorState): number {
  try {
    return undoDepth(state);
  } catch {
    return 0;
  }
}

function trackingOf(doc: ProseNode, anchor: EditorAnchor): Tracking {
  const live = anchor.state === 'attached' || anchor.state === 'stale';
  const range = live ? toAbsolute(doc, anchor) : null;
  return {
    stored: anchor,
    range,
    lostState: range !== null ? null : anchor.state === 'ambiguous' ? 'ambiguous' : 'orphaned',
    trace: range?.from ?? 0,
    lost: null,
    group: null,
  };
}

interface StepContext {
  readonly tr: Transaction;
  readonly inserted: readonly Interval[];
  readonly history: boolean;
  readonly depthBefore: number;
  readonly depthAfter: number;
  /** Début de l'étape d'annulation qui contient cette transaction. */
  readonly groupDoc: ProseNode | null;
  readonly groupDepth: number;
}

function step(tracking: Tracking, context: StepContext): Tracking {
  const { tr, inserted, history, depthBefore, depthAfter } = context;
  const { mapping } = tr;

  if (tracking.range !== null) {
    const from = mapping.map(tracking.range.from, 1);
    const to = mapping.map(tracking.range.to, -1);

    if (from < to) {
      return { ...tracking, range: { from, to }, trace: from };
    }

    // Le passage a disparu dans cette transaction.
    const point = mapping.map(tracking.range.from, -1);
    const grouped = !history && context.groupDoc !== null && tracking.group !== null;
    const lost: Lost =
      grouped && context.groupDoc !== null && tracking.group !== null
        ? {
            doc: context.groupDoc,
            range: tracking.group,
            depthBefore: context.groupDepth,
            depthAfter,
          }
        : { doc: tr.before, range: tracking.range, depthBefore, depthAfter };
    const reference = attachedAt(tr.before, tracking.range, tracking.stored.quote)
      ? referenceOf(tr.before, tracking.range)
      : null;
    const candidates =
      reference === null
        ? []
        : findMoved(tr.doc, inserted, point, tracking.stored.quote, reference);
    const only = candidates.length === 1 ? candidates[0] : undefined;

    if (only?.inZone === true) {
      return { ...tracking, range: only.range, trace: only.range.from, lost: null };
    }

    return {
      ...tracking,
      range: null,
      lostState: candidates.length > 1 ? 'ambiguous' : 'orphaned',
      trace: point,
      lost,
    };
  }

  const trace = mapping.map(tracking.trace, -1);
  const { lost } = tracking;

  if (lost === null) {
    return { ...tracking, trace };
  }

  if (
    history &&
    depthBefore === lost.depthAfter &&
    depthAfter === lost.depthBefore &&
    tr.doc.eq(lost.doc)
  ) {
    return { ...tracking, range: lost.range, lostState: null, trace: lost.range.from, lost: null };
  }

  // Nouvelle modification après un « annuler » : le « rétablir » n'existe plus.
  if (!history && depthAfter !== depthBefore && lost.depthAfter < lost.depthBefore) {
    return { ...tracking, trace, lost: null };
  }

  return { ...tracking, trace };
}

function anchorsPlugin(): Plugin<AnchorsState> {
  return new Plugin<AnchorsState>({
    key: anchorsKey,
    state: {
      init: () => ({ trackings: new Map(), groupDoc: null, groupDepth: 0 }),
      apply(tr, value, oldState, newState) {
        const meta = tr.getMeta(anchorsKey) as AnchorsMeta | undefined;
        let { trackings, groupDoc, groupDepth } = value;

        if (tr.docChanged) {
          const history = isHistoryTransaction(tr);
          const before = depth(oldState);
          const after = depth(newState);
          // Une nouvelle étape d'annulation commence ; après « annuler »
          // ou « rétablir », la suivante repart de zéro.
          const opens = !history && after > before;

          if (opens) {
            groupDoc = tr.before;
            groupDepth = before;
          } else if (history) {
            groupDoc = null;
          }

          if (trackings.size > 0) {
            const context: StepContext = {
              tr,
              inserted: insertedIntervals(tr.mapping),
              history,
              depthBefore: before,
              depthAfter: after,
              groupDoc,
              groupDepth,
            };
            const next = new Map<string, Tracking>();

            for (const [id, tracking] of trackings) {
              const current = opens ? { ...tracking, group: tracking.range } : tracking;
              const stepped = step(current, context);
              next.set(id, history ? { ...stepped, group: null } : stepped);
            }

            trackings = next;
          }
        }

        if (meta !== undefined) {
          const next = new Map('set' in meta ? [] : trackings);

          if ('set' in meta) {
            for (const anchor of meta.set) {
              next.set(anchor.id, trackingOf(tr.doc, anchor));
            }
          } else if ('add' in meta) {
            next.set(meta.add.id, trackingOf(tr.doc, meta.add));
          } else if ('quiet' in meta) {
            const tracking = next.get(meta.quiet.id);

            if (tracking !== undefined) {
              next.set(meta.quiet.id, {
                ...tracking,
                stored: { ...tracking.stored, quiet: meta.quiet.quiet },
              });
            }
          } else {
            next.delete(meta.remove);
          }

          trackings = next;
        }

        return trackings === value.trackings && groupDoc === value.groupDoc
          ? value
          : { trackings, groupDoc, groupDepth };
      },
    },
    props: {
      // Passages commentés surlignés (description L12, § 6.3) : décoration
      // d'affichage seulement, jamais enregistrée ni exportée.
      decorations(state) {
        const value = anchorsKey.getState(state);

        if (value === undefined || value.trackings.size === 0) {
          return null;
        }

        const decorations: Decoration[] = [];

        for (const [id, tracking] of value.trackings) {
          if (tracking.range !== null && tracking.stored.quiet !== true) {
            decorations.push(
              Decoration.inline(tracking.range.from, tracking.range.to, {
                class: 'rs-annotated',
                'data-annotation': id,
              }),
            );
          }
        }

        return DecorationSet.create(state.doc, decorations);
      },
    },
  });
}

/** Extension Tiptap : suivi des ancres (inerte tant qu'aucune n'est donnée). */
export const AnchorTracking = Extension.create({
  name: 'rsAnchorTracking',

  // Après l'historique d'annulation : l'état du greffon lit la profondeur
  // d'annulation du nouvel état, qui doit déjà être calculée.
  priority: 1,

  addProseMirrorPlugins() {
    return [anchorsPlugin()];
  },
});

// ---------------------------------------------------------------------------
// Lecture et écriture

function dispatchMeta(editor: Editor, meta: AnchorsMeta): void {
  const { state, view } = editor;
  view.dispatch(state.tr.setMeta(anchorsKey, meta).setMeta('addToHistory', false));
}

/** Remplace les ancres suivies (ouverture d'une scène). */
export function setAnchors(editor: Editor, anchors: readonly EditorAnchor[]): void {
  dispatchMeta(editor, { set: anchors });
}

/** Ajoute une ancre (commentaire créé ou rattaché). */
export function addAnchor(editor: Editor, anchor: EditorAnchor): void {
  dispatchMeta(editor, { add: anchor });
}

export function removeAnchor(editor: Editor, id: string): void {
  dispatchMeta(editor, { remove: id });
}

/** Passage suivi sans surlignage (commentaire résolu), ou de nouveau surligné. */
export function setAnchorQuiet(editor: Editor, id: string, quiet: boolean): void {
  dispatchMeta(editor, { quiet: { id, quiet } });
}

function current(doc: ProseNode, tracking: Tracking): EditorAnchor {
  const { stored } = tracking;

  if (tracking.range === null) {
    return { ...stored, state: tracking.lostState ?? 'orphaned' };
  }

  const located = locate(doc, tracking.range);

  if (located === null) {
    return { ...stored, state: 'stale' };
  }

  const attached = located.single && located.text === stored.quote;
  return {
    ...stored,
    blockId: located.blockId,
    from: located.from,
    to: located.to,
    state: attached ? 'attached' : 'stale',
  };
}

/** État et positions publiées de chaque ancre, à enregistrer avec le texte. */
export function readAnchors(state: EditorState): EditorAnchor[] {
  const value = anchorsKey.getState(state);
  return value === undefined
    ? []
    : [...value.trackings.values()].map((tracking) => current(state.doc, tracking));
}

/** Positions du document d'une ancre suivie (surlignage, « Aller au passage »). */
export function anchorRange(state: EditorState, id: string): Range | null {
  return anchorsKey.getState(state)?.trackings.get(id)?.range ?? null;
}

export type SelectionAnchor =
  | {
      readonly ok: true;
      readonly blockId: string;
      readonly from: number;
      readonly to: number;
      readonly quote: string;
      readonly prefix: string;
      readonly suffix: string;
    }
  | { readonly ok: false; readonly reason: 'empty' | 'paragraphs' };

/** Passage sélectionné, à commenter : un seul paragraphe (description L12, § 7.1). */
export function selectionAnchor(state: EditorState): SelectionAnchor {
  const { from, to, $from, $to } = state.selection;

  if (from === to) {
    return { ok: false, reason: 'empty' };
  }

  if ($from.parent !== $to.parent || !$from.parent.isTextblock) {
    return { ok: false, reason: 'paragraphs' };
  }

  const located = locate(state.doc, { from, to });

  if (located === null || located.text.trim() === '') {
    return { ok: false, reason: 'empty' };
  }

  const block = topLevelById(state.doc, located.blockId);
  const text = block === null ? '' : blockAnchorChars(block.node, block.start).text;
  return {
    ok: true,
    blockId: located.blockId,
    from: located.from,
    to: located.to,
    quote: located.text,
    prefix: text.slice(Math.max(0, located.from - 32), located.from),
    suffix: text.slice(located.to, located.to + 32),
  };
}
