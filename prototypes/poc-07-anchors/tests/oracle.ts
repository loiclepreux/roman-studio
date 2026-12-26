/**
 * POC-07 — Modèle témoin pour l'essai de propriété (protocole, § 13).
 *
 * Le témoin suit l'identité de chaque caractère (uid) à travers les
 * modifications, indépendamment de la résolution testée. Chaque
 * modification aléatoire est appliquée à la fois au témoin et à la
 * session ProseMirror ; les textes doivent rester identiques.
 */
import { undoDepth } from '@tiptap/pm/history';
import { ANCHOR_STATES } from '../src/anchor.ts';
import { bold, buildDoc } from '../src/schema.ts';
import type { ResolveOptions } from '../src/resolve.ts';
import { AnchorSession } from '../src/session.ts';
import { random } from './helpers.ts';

interface Char {
  c: string;
  uid: number;
  born: number;
}
type Model = Char[][][];

interface Witness {
  id: string;
  orig: number[];
  disturbed: boolean;
}

export interface Violation {
  seed: number;
  step: number;
  rule: 'I1' | 'I2' | 'I3' | 'I4' | 'témoin';
  detail: string;
  log: string[];
}

export interface SequenceStats {
  ops: number;
  /** États finals des ancres. */
  states: Record<string, number>;
  /** Vérifications I3 (ancre intacte et jamais touchée). */
  i3Checks: number;
  /** Passages devenus « À résoudre » au moins une fois. */
  ambiguous: number;
  /** Retours à « Attachée » depuis « À résoudre » ou « Orpheline ». */
  reattached: number;
  /** Déplacements suivis sans perte (glisser-déposer, bloc déplacé). */
  relocated: number;
}

const SENTENCES = [
  'Le ciel était bleu.',
  'Élodie ouvrit la porte.',
  'Marc attendait près du puits.',
  'Le cafe\u0301 était froid.',
  'Il pleuvait 🌧 encore.',
  'Le ciel était bleu.',
  'Elle sourit.',
  '👩‍👧 rentraient.',
];

const INSERTS = [
  'ciel',
  'Le ciel était bleu.',
  ' ',
  'é',
  'e\u0301',
  'X',
  '👩‍👧',
  'la porte',
  'Élodie ouvrit la porte.',
  ' sourit',
  'bleu',
];

export class Harness {
  readonly session: AnchorSession;
  model: Model;
  readonly undoStack: Model[] = [];
  redoStack: Model[] = [];
  readonly witnesses: Witness[] = [];
  readonly log: string[] = [];
  readonly next: () => number;
  private uid = 0;
  private time = 0;

  /** Nombre de vérifications I3 réellement effectuées. */
  i3Checks = 0;
  /** Glisser-déposer dont l'ancre est restée attachée. */
  relocated = 0;

  constructor(
    readonly seed: number,
    options?: ResolveOptions,
  ) {
    this.next = random(seed);
    const scenes = 1 + this.int(2);
    const spec = [];
    this.model = [];
    let paragraphCounter = 0;
    for (let s = 0; s < scenes; s += 1) {
      const paragraphs = [];
      const blocks: Char[][] = [];
      const count = 1 + this.int(3);
      for (let b = 0; b < count; b += 1) {
        const sentences = 1 + this.int(3);
        const text = Array.from({ length: sentences }, () => this.pick(SENTENCES)).join(' ');
        paragraphCounter += 1;
        paragraphs.push({ id: `p${paragraphCounter}`, text });
        blocks.push(this.chars(text));
      }
      spec.push({ id: `sc${s + 1}`, paragraphs });
      this.model.push(blocks);
    }
    this.session = new AnchorSession(buildDoc(spec), options);
  }

  int(n: number): number {
    return Math.floor(this.next() * n);
  }

  pick<T>(items: readonly T[]): T {
    const item = items[this.int(items.length)];
    if (item === undefined) throw new Error('liste vide');
    return item;
  }

  private chars(text: string): Char[] {
    return Array.from({ length: text.length }, (_, i) => ({
      c: text[i] ?? '',
      uid: (this.uid += 1),
      born: this.time,
    }));
  }

  /** Décalage valide (jamais au milieu d'une paire de substitution). */
  private boundary(block: Char[], offset: number): number {
    const code = block[offset]?.c.charCodeAt(0) ?? 0;
    return code >= 0xdc00 && code <= 0xdfff ? offset - 1 : offset;
  }

  private blockRef(): { s: number; b: number; block: Char[] } {
    const s = this.int(this.model.length);
    const scene = this.model[s] ?? [];
    const b = this.int(scene.length);
    return { s, b, block: scene[b] ?? [] };
  }

  private range(block: Char[], max: number): [number, number] | null {
    if (block.length === 0) return null;
    let a = this.boundary(block, this.int(block.length));
    let z = this.boundary(block, Math.min(block.length, a + 1 + this.int(max)));
    if (z <= a) z = this.boundary(block, Math.min(block.length, a + 2));
    if (z <= a) return null;
    a = Math.max(0, a);
    return [a, z];
  }

  /** Position ProseMirror du décalage `offset` dans le paragraphe (s, b). */
  abs(doc: typeof this.session.doc, s: number, b: number, offset: number): number {
    let pos = 0;
    for (let i = 0; i < s; i += 1) pos += doc.child(i).nodeSize;
    pos += 1;
    const scene = doc.child(s);
    for (let i = 0; i < b; i += 1) pos += scene.child(i).nodeSize;
    return pos + 1 + offset;
  }

  addAnchors(count: number): void {
    for (let k = 0; k < count; k += 1) {
      const { s, b, block } = this.blockRef();
      const text = block.map((ch) => ch.c).join('');
      let range: [number, number] | null;
      const repeated = text.indexOf('Le ciel était bleu');
      if (repeated >= 0 && this.next() < 0.5) range = [repeated, repeated + 18];
      else range = this.range(block, 20);
      if (!range) continue;
      const id = `a${k}`;
      const blockId = String(this.session.doc.child(s).child(b).attrs['id']);
      this.session.addAnchor(id, blockId, range[0], range[1]);
      this.witnesses.push({
        id,
        orig: block.slice(range[0], range[1]).map((ch) => ch.uid),
        disturbed: false,
      });
    }
  }

  private disturb(removed: Char[]): void {
    const uids = new Set(removed.map((ch) => ch.uid));
    for (const w of this.witnesses) {
      if (w.orig.some((uid) => uids.has(uid))) w.disturbed = true;
    }
  }

  private snapshot(): Model {
    return this.model.map((scene) => scene.map((block) => block.slice()));
  }

  /** Applique une modification aléatoire. Renvoie son libellé. */
  step(): string {
    this.time += 1;
    const saved = this.snapshot();
    const roll = this.int(100);
    if (roll < 8 && this.session.undo()) {
      this.redoStack.push(saved);
      this.model = this.undoStack.pop() ?? this.model;
      return 'annuler';
    }
    if (roll < 12 && this.session.redo()) {
      this.undoStack.push(saved);
      this.model = this.redoStack.pop() ?? this.model;
      return 'rétablir';
    }
    const [label, changed] = this.edit(roll);
    if (changed) {
      this.undoStack.push(saved);
      this.redoStack = [];
    }
    return label;
  }

  private edit(roll: number): [string, boolean] {
    const s = this.session;
    const ref = this.blockRef();
    const { block } = ref;
    const at = (offset: number) => this.abs(s.doc, ref.s, ref.b, offset);

    if (roll < 30) {
      const offset = this.boundary(block, this.int(block.length + 1));
      const text = this.pick(INSERTS);
      const ok = s.edit((tr) => tr.insertText(text, at(offset)));
      block.splice(offset, 0, ...this.chars(text));
      return [`insérer « ${text} » en ${ref.s}.${ref.b}:${offset}`, ok];
    }
    if (roll < 42) {
      const r = this.range(block, 12);
      if (!r) return ['rien', false];
      const ok = s.edit((tr) => tr.delete(at(r[0]), at(r[1])));
      this.disturb(block.splice(r[0], r[1] - r[0]));
      return [`supprimer ${ref.s}.${ref.b}:${r[0]}-${r[1]}`, ok];
    }
    if (roll < 52) {
      const r = this.range(block, 8);
      if (!r) return ['rien', false];
      const text = this.pick(INSERTS);
      const ok = s.edit((tr) => tr.insertText(text, at(r[0]), at(r[1])));
      this.disturb(block.splice(r[0], r[1] - r[0], ...this.chars(text)));
      return [`remplacer ${ref.s}.${ref.b}:${r[0]}-${r[1]} par « ${text} »`, ok];
    }
    if (roll < 58) {
      const scene = this.model[ref.s] ?? [];
      if (ref.b + 1 >= scene.length) return ['rien', false];
      const j = ref.b + 1 + this.int(scene.length - ref.b - 1);
      const other = scene[j] ?? [];
      const a = this.boundary(block, this.int(block.length + 1));
      const z = this.boundary(other, this.int(other.length + 1));
      const ok = s.edit((tr) => tr.delete(at(a), this.abs(s.doc, ref.s, j, z)));
      const removed = [...block.slice(a)];
      for (let k = ref.b + 1; k < j; k += 1) removed.push(...(scene[k] ?? []));
      removed.push(...other.slice(0, z));
      this.disturb(removed);
      scene.splice(ref.b, j - ref.b + 1, [...block.slice(0, a), ...other.slice(z)]);
      return [`supprimer ${ref.s}.${ref.b}:${a} à ${ref.s}.${j}:${z}`, ok];
    }
    if (roll < 66) {
      const offset = this.boundary(block, this.int(block.length + 1));
      const ok = s.edit((tr) => tr.split(at(offset)));
      (this.model[ref.s] ?? []).splice(ref.b, 1, block.slice(0, offset), block.slice(offset));
      return [`scinder ${ref.s}.${ref.b}:${offset}`, ok];
    }
    if (roll < 72) {
      if (ref.b === 0) return ['rien', false];
      const scene = this.model[ref.s] ?? [];
      const ok = s.edit((tr) => tr.join(at(0) - 1));
      const previous = scene[ref.b - 1] ?? [];
      scene.splice(ref.b - 1, 2, [...previous, ...block]);
      return [`fusionner ${ref.s}.${ref.b}`, ok];
    }
    if (roll < 82) {
      // copier (< 77), glisser (< 80), glisser et dupliquer en une seule
      // transaction (< 82) : le passage d'origine et une copie identique.
      const r = this.range(block, 15);
      if (!r) return ['rien', false];
      const copy = roll < 77;
      const twice = roll >= 80;
      const moved = copy ? [] : block.splice(r[0], r[1] - r[0]);
      const source = copy ? block.slice(r[0], r[1]) : moved;
      const target = this.blockRef();
      const offset = this.boundary(target.block, this.int(target.block.length + 1));
      const ok = s.edit((tr) => {
        const slice = tr.doc.slice(at(r[0]), at(r[1]));
        if (!copy) tr.delete(at(r[0]), at(r[1]));
        const pos = this.abs(tr.doc, target.s, target.b, offset);
        tr.replace(pos, pos, slice);
        if (twice) tr.replace(pos, pos, slice);
      });
      const text = source.map((ch) => ch.c).join('');
      if (copy) {
        target.block.splice(offset, 0, ...this.chars(text));
      } else {
        this.disturb(moved);
        // Copie insérée devant, original (mêmes identités) derrière.
        target.block.splice(offset, 0, ...(twice ? this.chars(text) : []), ...moved);
        const movedUids = new Set(moved.map((ch) => ch.uid));
        for (const w of this.witnesses) {
          const whole = w.orig.every((uid) => movedUids.has(uid));
          if (whole && this.session.anchor(w.id).state === 'attached') this.relocated += 1;
        }
      }
      const verb = copy ? 'copier' : twice ? 'glisser et dupliquer' : 'glisser';
      return [
        `${verb} ${ref.s}.${ref.b}:${r[0]}-${r[1]} vers ${target.s}.${target.b}:${offset}`,
        ok,
      ];
    }
    if (roll < 90) {
      const r = this.range(block, 20);
      if (!r) return ['rien', false];
      const ok = s.edit((tr) => tr.addMark(at(r[0]), at(r[1]), bold()));
      return [`gras ${ref.s}.${ref.b}:${r[0]}-${r[1]}`, ok];
    }
    const scene = this.model[ref.s] ?? [];
    if (scene.length < 2) return ['rien', false];
    const ok = s.edit((tr) => tr.delete(at(0) - 1, at(block.length) + 1));
    this.disturb(block);
    scene.splice(ref.b, 1);
    return [`supprimer le bloc ${ref.s}.${ref.b}`, ok];
  }

  /** Vérifie le témoin et les invariants I1 à I4 ; renvoie les violations. */
  check(stepIndex: number): Violation[] {
    const violations: Violation[] = [];
    const fail = (rule: Violation['rule'], detail: string) =>
      violations.push({ seed: this.seed, step: stepIndex, rule, detail, log: [...this.log] });
    const doc = this.session.doc;

    // Témoin : même structure et mêmes textes que ProseMirror.
    const starts: { start: number; chars: Char[] }[] = [];
    const where = new Map<number, { s: number; b: number; i: number }>();
    if (doc.childCount !== this.model.length) fail('témoin', 'nombre de scènes');
    this.model.forEach((scene, s) => {
      const node = s < doc.childCount ? doc.child(s) : null;
      if (!node || node.childCount !== scene.length) {
        fail('témoin', `nombre de blocs, scène ${s}`);
        return;
      }
      scene.forEach((block, b) => {
        const text = block.map((ch) => ch.c).join('');
        if (node.child(b).textContent !== text) fail('témoin', `texte du bloc ${s}.${b}`);
        starts.push({ start: this.abs(doc, s, b, 0), chars: block });
        block.forEach((ch, i) => where.set(ch.uid, { s, b, i }));
      });
    });
    if (violations.length > 0) return violations;
    if (undoDepth(this.session.state) !== this.undoStack.length) fail('témoin', 'historique');

    const uidsAt = (from: number, to: number): number[] | null => {
      const block = starts.find((x) => from >= x.start && to <= x.start + x.chars.length);
      return block
        ? block.chars.slice(from - block.start, to - block.start).map((c) => c.uid)
        : null;
    };

    for (const w of this.witnesses) {
      const anchor = this.session.anchor(w.id);
      const range = this.session.range(w.id);
      if (!ANCHOR_STATES.includes(anchor.state)) fail('I4', `${w.id} : état ${anchor.state}`);
      const live = anchor.state === 'attached' || anchor.state === 'stale';
      if (live !== (range !== null)) fail('I4', `${w.id} : positions incohérentes`);

      const places = w.orig.map((uid) => where.get(uid));
      const first = places[0];
      const intact =
        first !== undefined &&
        places.every(
          (p, k) => p !== undefined && p.s === first.s && p.b === first.b && p.i === first.i + k,
        );

      if (anchor.state === 'attached') {
        if (!range) continue;
        if (doc.textBetween(range.from, range.to) !== anchor.quote) {
          fail('I1', `${w.id} : texte différent de la citation`);
          continue;
        }
        const node = doc.resolve(range.from).parent;
        const offset = range.from - doc.resolve(range.from).start();
        if (
          String(node.attrs['id']) !== anchor.blockId ||
          offset !== anchor.from ||
          anchor.to - anchor.from !== anchor.quote.length
        ) {
          fail('I1', `${w.id} : bloc ou positions publiés incohérents`);
        }
        const uids = uidsAt(range.from, range.to);
        if (!uids) {
          fail('I1', `${w.id} : passage à cheval sur deux blocs`);
          continue;
        }
        const origSet = new Set(w.orig);
        const same = uids.length === w.orig.length && uids.every((u, k) => u === w.orig[k]);
        const foreign = uids.filter((u) => !origSet.has(u));
        const bornOf = (uid: number) => {
          const p = where.get(uid);
          return p ? (this.model[p.s]?.[p.b]?.[p.i]?.born ?? 0) : 0;
        };
        if (foreign.some((u) => bornOf(u) === 0)) {
          fail('I2', `${w.id} : rattachée à un passage qui existait déjà ailleurs`);
        }
        if (intact && !same) fail('I2', `${w.id} : rattachée ailleurs que sur l’original intact`);
      }
      if (intact && !w.disturbed) {
        this.i3Checks += 1;
        const uids = range ? uidsAt(range.from, range.to) : null;
        const same =
          anchor.state === 'attached' &&
          uids !== null &&
          uids.length === w.orig.length &&
          uids.every((u, k) => u === w.orig[k]);
        if (!same) fail('I3', `${w.id} : fausse alerte (${anchor.state})`);
      }
    }
    return violations;
  }
}

/** Exécute une séquence complète ; renvoie violations et statistiques. */
export function runSequence(
  seed: number,
  length: number,
  options?: ResolveOptions,
): { violations: Violation[]; stats: SequenceStats } {
  const h = new Harness(seed, options);
  h.addAnchors(5);
  const violations: Violation[] = [...h.check(0)];
  let ops = 0;
  for (let k = 1; k <= length && violations.length === 0; k += 1) {
    const label = h.step();
    h.log.push(label);
    if (label !== 'rien') ops += 1;
    violations.push(...h.check(k));
  }
  const stats: SequenceStats = {
    ops,
    states: {},
    i3Checks: h.i3Checks,
    ambiguous: 0,
    reattached: 0,
    relocated: 0,
  };
  for (const w of h.witnesses) {
    const anchor = h.session.anchor(w.id);
    stats.states[anchor.state] = (stats.states[anchor.state] ?? 0) + 1;
    anchor.history.forEach((entry, k) => {
      const previous = anchor.history[k - 1];
      if (!previous) return;
      if (entry.state === 'ambiguous') stats.ambiguous += 1;
      const lost = previous.state === 'ambiguous' || previous.state === 'orphaned';
      if (entry.state === 'attached' && lost) stats.reattached += 1;
    });
  }
  stats.relocated = h.relocated;
  return { violations, stats };
}
