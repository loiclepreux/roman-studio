/**
 * POC-07 — Résolution des ancres après une transaction ProseMirror.
 *
 * Règle (cahier, chapitre 32, et protocole, § 7) :
 * 1. Remapper les positions avec la transaction.
 * 2. Passage toujours présent : citation identique → Attachée ;
 *    citation différente → Obsolète (même si la position reste valide).
 * 3. Passage disparu : on ne cherche une occurrence que dans le texte
 *    **inséré par cette même transaction** (glisser-déposer). L'extrait inséré
 *    doit reproduire à l'identique le texte qui entourait le passage.
 *    Plusieurs occurrences dans le document → À résoudre ; une seule,
 *    dans le bloc, ses successeurs de la même scène ou le bloc qui porte
 *    toujours l'identifiant d'origine → Attachée ; sinon → Orpheline.
 * 4. Un texte qui existait déjà n'est jamais candidat : une ancre ne se
 *    déplace jamais seule vers un autre passage.
 * 5. Une ancre perdue ne revient que par la transaction d'historique qui
 *    annule exactement sa disparition (« annuler » ou « rétablir ») et
 *    redonne le document d'avant la perte : l'ancre reprend alors ses
 *    positions d'avant, vérifiées par la citation.
 */
import type { Node } from '@tiptap/pm/model';
import type { Mapping } from '@tiptap/pm/transform';
import type { AnchorState, AnchorTracking } from './anchor.ts';

export interface ResolveInput {
  before: Node;
  doc: Node;
  mapping: Mapping;
  /** Transaction produite par « annuler » ou « rétablir ». */
  history: boolean;
  /** Profondeur de la pile d'annulation avant et après la transaction. */
  depthBefore: number;
  depthAfter: number;
  revisionId: number;
}

/** Réglages permettant les essais de mutation (CRIT-07). Ne pas modifier. */
export interface ResolveOptions {
  checkQuote: boolean;
  requireUnique: boolean;
  insertedOnly: boolean;
}

export const DEFAULT_OPTIONS: ResolveOptions = {
  checkQuote: true,
  requireUnique: true,
  insertedOnly: true,
};

type Interval = [number, number];

/** Texte du bloc et position du passage au moment de sa disparition. */
export interface Reference {
  text: string;
  from: number;
  blockId: string;
}

/**
 * Intervalles du document final insérés par chaque étape de la
 * transaction (non fusionnés : deux collages côte à côte restent deux
 * extraits distincts).
 */
export function insertedIntervals(mapping: Mapping): Interval[] {
  const intervals: Interval[] = [];
  mapping.maps.forEach((map, index) => {
    const rest = mapping.slice(index + 1);
    map.forEach((_oldStart, _oldEnd, newStart, newEnd) => {
      if (newEnd <= newStart) return;
      const start = rest.map(newStart, 1);
      const end = rest.map(newEnd, -1);
      if (end > start) intervals.push([start, end]);
    });
  });
  return intervals.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

interface Located {
  blockId: string;
  from: number;
  to: number;
}

/** Bloc et positions relatives si `from..to` tient dans un seul paragraphe. */
function locate(doc: Node, from: number, to: number): Located | null {
  const $from = doc.resolve(from);
  const $to = doc.resolve(to);
  if ($from.parent !== $to.parent || !$from.parent.isTextblock) return null;
  const start = $from.start();
  return { blockId: String($from.parent.attrs['id']), from: from - start, to: to - start };
}

/**
 * Paragraphes de la zone de recherche : le bloc où se trouve `point`
 * (ou, entre deux blocs, ceux qui suivent) et ses successeurs dans la
 * même scène.
 */
function zone(doc: Node, point: number): { start: number; node: Node }[] {
  const $point = doc.resolve(Math.min(Math.max(point, 0), doc.content.size));
  let sceneStart: number;
  let scene: Node | null;
  let lower: number;
  if ($point.depth >= 1) {
    sceneStart = $point.before(1);
    scene = $point.node(1);
    lower = $point.parent.isTextblock ? $point.before() : $point.pos;
  } else {
    // Entre deux scènes : la scène qui suit.
    scene = $point.nodeAfter;
    sceneStart = $point.pos;
    lower = $point.pos;
  }
  if (!scene) return [];
  const blocks: { start: number; node: Node }[] = [];
  scene.forEach((child, offset) => {
    const pos = sceneStart + 1 + offset;
    if (pos >= lower && child.isTextblock) blocks.push({ start: pos + 1, node: child });
  });
  return blocks;
}

/**
 * Occurrences de la citation dans le texte inséré par la transaction,
 * dans tout le document, dont l'extrait inséré reproduit le texte de
 * référence autour du passage. `inZone` : l'occurrence est dans la zone
 * de recherche ou dans le bloc qui porte l'identifiant d'origine (bloc
 * déplacé avec son identifiant).
 */
export function findCandidates(
  doc: Node,
  inserted: Interval[],
  point: number,
  quote: string,
  reference: Reference,
  options: ResolveOptions = DEFAULT_OPTIONS,
): { pos: number; inZone: boolean }[] {
  const zoneStarts = new Set(zone(doc, point).map((block) => block.start));
  const found: { pos: number; inZone: boolean }[] = [];
  doc.descendants((node, pos) => {
    if (!node.isTextblock) return true;
    const start = pos + 1;
    const text = node.textContent;
    const contentEnd = start + text.length;
    const inZone = zoneStarts.has(start) || String(node.attrs['id']) === reference.blockId;
    const windows: Interval[] = options.insertedOnly
      ? inserted
          .map(([s, e]): Interval => [Math.max(s, start), Math.min(e, contentEnd)])
          .filter(([s, e]) => e - s >= quote.length)
      : inZone
        ? [[start, contentEnd]]
        : [];
    for (const [s, e] of windows) {
      const chunk = text.slice(s - start, e - start);
      for (let i = chunk.indexOf(quote); i !== -1; i = chunk.indexOf(quote, i + 1)) {
        if (options.insertedOnly) {
          const from = reference.from - i;
          if (from < 0 || from + chunk.length > reference.text.length) continue;
          if (reference.text.slice(from, from + chunk.length) !== chunk) continue;
        }
        if (!found.some((f) => f.pos === s + i)) found.push({ pos: s + i, inZone });
      }
    }
    return false;
  });
  return found;
}

function setState(
  tracking: AnchorTracking,
  state: AnchorState,
  located: Located | null,
  revisionId: number,
): void {
  const anchor = tracking.anchor;
  const changed =
    anchor.state !== state ||
    (located !== null &&
      (anchor.blockId !== located.blockId ||
        anchor.from !== located.from ||
        anchor.to !== located.to));
  anchor.state = state;
  if (located) {
    anchor.blockId = located.blockId;
    anchor.from = located.from;
    anchor.to = located.to;
  }
  anchor.revisionId = revisionId;
  if (changed) {
    anchor.history.push({
      revisionId,
      state,
      blockId: anchor.blockId,
      from: anchor.from,
      to: anchor.to,
    });
  }
}

/** Résout une ancre après une transaction ; modifie `tracking` en place. */
export function resolveAnchor(
  tracking: AnchorTracking,
  input: ResolveInput,
  inserted: Interval[],
  options: ResolveOptions = DEFAULT_OPTIONS,
): void {
  const { anchor } = tracking;
  const { mapping, before, revisionId } = input;

  if (tracking.range && (anchor.state === 'attached' || anchor.state === 'stale')) {
    const from = mapping.map(tracking.range.from, 1);
    const to = mapping.map(tracking.range.to, -1);
    if (from < to) {
      settleRange(tracking, { from, to }, input, options);
      return;
    }

    // Le passage a disparu dans cette transaction.
    const wasAttached = anchor.state === 'attached';
    const point = mapping.map(tracking.range.from, -1);
    tracking.lost = {
      doc: before,
      range: tracking.range,
      depthBefore: input.depthBefore,
      depthAfter: input.depthAfter,
    };
    tracking.range = null;
    tracking.trace = point;
    const reference = wasAttached ? referenceOf(before, tracking.lost.range.from) : null;
    if (reference) {
      const candidates = findCandidates(
        input.doc,
        inserted,
        point,
        anchor.quote,
        reference,
        options,
      );
      settle(tracking, candidates, input, options);
      return;
    }
    setState(tracking, 'orphaned', null, revisionId);
    return;
  }

  // Ancre déjà perdue (à résoudre ou orpheline).
  tracking.trace = mapping.map(tracking.trace, -1);
  const lost = tracking.lost;
  if (!lost) return;
  const reverses =
    input.history &&
    input.depthBefore === lost.depthAfter &&
    input.depthAfter === lost.depthBefore &&
    input.doc.eq(lost.doc);
  if (reverses) {
    tracking.lost = null;
    settleRange(tracking, lost.range, input, options);
    return;
  }
  // Une nouvelle modification après un « annuler » efface la possibilité
  // de « rétablir » : la disparition ne peut plus être annulée.
  if (!input.history && lost.depthAfter < lost.depthBefore) tracking.lost = null;
}

/** Passage toujours présent : Attachée si la citation est identique, sinon Obsolète. */
function settleRange(
  tracking: AnchorTracking,
  range: { from: number; to: number },
  input: ResolveInput,
  options: ResolveOptions,
): void {
  const { doc, revisionId } = input;
  tracking.range = range;
  tracking.trace = range.from;
  const located = locate(doc, range.from, range.to);
  const same = located !== null && doc.textBetween(range.from, range.to) === tracking.anchor.quote;
  if (same || (!options.checkQuote && located !== null)) {
    tracking.lost = null;
    setState(tracking, 'attached', located, revisionId);
  } else {
    setState(tracking, 'stale', located, revisionId);
  }
}

function referenceOf(doc: Node, pos: number): Reference | null {
  const $pos = doc.resolve(pos);
  if (!$pos.parent.isTextblock) return null;
  return {
    text: $pos.parent.textContent,
    from: pos - $pos.start(),
    blockId: String($pos.parent.attrs['id']),
  };
}

function settle(
  tracking: AnchorTracking,
  candidates: { pos: number; inZone: boolean }[],
  input: ResolveInput,
  options: ResolveOptions,
): void {
  const { anchor } = tracking;
  const first = candidates[0];
  const unique = candidates.length === 1 || !options.requireUnique;
  if (first !== undefined && first.inZone && unique) {
    const range = { from: first.pos, to: first.pos + anchor.quote.length };
    tracking.range = range;
    tracking.trace = range.from;
    tracking.lost = null;
    setState(tracking, 'attached', locate(input.doc, range.from, range.to), input.revisionId);
    return;
  }
  setState(tracking, candidates.length > 1 ? 'ambiguous' : 'orphaned', null, input.revisionId);
}
