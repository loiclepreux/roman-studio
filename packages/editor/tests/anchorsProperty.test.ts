// @vitest-environment jsdom
import { Editor } from '@tiptap/core';
import { closeHistory, undoDepth } from '@tiptap/pm/history';
import type { Transaction } from '@tiptap/pm/state';
import { describe, expect, it } from 'vitest';

import { createRsBlock } from '@roman-studio/shared';

import {
  AnchorTracking,
  anchorRange,
  blocksToDoc,
  createEditorExtensions,
  readAnchors,
  setAnchors,
} from '../src/index.ts';

/**
 * Essai de propriété du suivi des passages dans l'éditeur réel (L12.03 ;
 * risque R09 ; invariants du protocole de POC-07, § 13). Graines fixes ;
 * chaque modification aléatoire est appliquée à l'éditeur et à un modèle
 * témoin qui suit l'identité de chaque caractère. Textes fictifs.
 */

const SEQUENCES = 2000;
const LENGTH = 20;

const SENTENCES = [
  'Le ciel était bleu.',
  'Élodie ouvrit la porte.',
  'Marc attendait près du puits.',
  'Le cafe\u0301 était froid.',
  'Il pleuvait 🌧 encore.',
  'Le ciel était bleu.',
  'Elle sourit.',
];
const INSERTS = ['ciel', 'Le ciel était bleu.', ' ', 'é', 'X', '👩‍👧', 'la porte', ' sourit', 'bleu'];

interface Char {
  readonly c: string;
  readonly uid: number;
  readonly born: number;
}
type Model = Char[][];

interface Witness {
  readonly id: string;
  readonly orig: readonly number[];
  disturbed: boolean;
}

function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

class Harness {
  readonly editor: Editor;
  model: Model = [];
  readonly undoStack: Model[] = [];
  redoStack: Model[] = [];
  readonly witnesses: Witness[] = [];
  readonly next: () => number;
  ambiguous = 0;
  restored = 0;
  private uid = 0;
  private time = 0;

  constructor(readonly seed: number) {
    this.next = random(seed);
    let ids = 0;
    const newId = () =>
      `00000000-0000-4000-8000-${String(seed).padStart(6, '0')}${String((ids += 1)).padStart(6, '0')}`;
    const blocks = Array.from({ length: 2 + this.int(4) }, () => {
      const text = Array.from({ length: 1 + this.int(3) }, () => this.pick(SENTENCES)).join(' ');
      this.model.push(this.chars(text));
      return createRsBlock(newId(), { type: 'paragraph', content: [{ type: 'text', text }] });
    });
    this.editor = new Editor({
      extensions: [...createEditorExtensions(newId), AnchorTracking],
      content: blocksToDoc(blocks),
    });
  }

  int(n: number): number {
    return Math.floor(this.next() * n);
  }

  pick<T>(items: readonly T[]): T {
    const item = items[this.int(items.length)];

    if (item === undefined) {
      throw new Error('liste vide');
    }

    return item;
  }

  private chars(text: string): Char[] {
    return Array.from({ length: text.length }, (_, i) => ({
      c: text[i] ?? '',
      uid: (this.uid += 1),
      born: this.time,
    }));
  }

  private boundary(block: readonly Char[], offset: number): number {
    const code = block[offset]?.c.charCodeAt(0) ?? 0;
    return code >= 0xdc00 && code <= 0xdfff ? offset - 1 : offset;
  }

  private ref(): { b: number; block: Char[] } {
    const b = this.int(this.model.length);
    return { b, block: this.model[b] ?? [] };
  }

  private range(block: readonly Char[], max: number): [number, number] | null {
    if (block.length === 0) {
      return null;
    }

    const a = this.boundary(block, this.int(block.length));
    let z = this.boundary(block, Math.min(block.length, a + 1 + this.int(max)));

    if (z <= a) {
      z = this.boundary(block, Math.min(block.length, a + 2));
    }

    return z > a ? [Math.max(0, a), z] : null;
  }

  abs(doc: Editor['state']['doc'], b: number, offset: number): number {
    let position = 0;

    for (let i = 0; i < b; i += 1) {
      position += doc.child(i).nodeSize;
    }

    return position + 1 + offset;
  }

  blockId(b: number): string {
    return String(this.editor.state.doc.child(b).attrs['blockId']);
  }

  addAnchors(count: number): void {
    const anchors = [];

    for (let k = 0; k < count; k += 1) {
      const { b, block } = this.ref();
      const text = block.map((ch) => ch.c).join('');
      const repeated = text.indexOf('Le ciel était bleu');
      const range =
        repeated >= 0 && this.next() < 0.5 ? [repeated, repeated + 18] : this.range(block, 20);

      if (range === null || range[0] === undefined || range[1] === undefined) {
        continue;
      }

      const [from, to] = range;
      const id = `a${String(k)}`;
      anchors.push({
        id,
        blockId: this.blockId(b),
        from,
        to,
        quote: text.slice(from, to),
        state: 'attached' as const,
      });
      this.witnesses.push({
        id,
        orig: block.slice(from, to).map((ch) => ch.uid),
        disturbed: false,
      });
    }

    setAnchors(this.editor, anchors);
  }

  private disturb(removed: readonly Char[]): void {
    const uids = new Set(removed.map((ch) => ch.uid));

    for (const w of this.witnesses) {
      if (w.orig.some((uid) => uids.has(uid))) {
        w.disturbed = true;
      }
    }
  }

  private apply(build: (tr: Transaction) => void): boolean {
    const tr = this.editor.state.tr;
    build(tr);

    if (!tr.docChanged) {
      return false;
    }

    this.editor.view.dispatch(closeHistory(tr));
    return true;
  }

  step(): string {
    this.time += 1;
    const saved = this.model.map((block) => block.slice());
    const roll = this.int(100);
    const states = () => readAnchors(this.editor.state).map((a) => a.state);
    const before = states();

    if (roll < 8 && this.editor.commands.undo()) {
      this.redoStack.push(saved);
      this.model = this.undoStack.pop() ?? this.model;
      this.count(before, states());
      return 'annuler';
    }

    if (roll < 12 && this.editor.commands.redo()) {
      this.undoStack.push(saved);
      this.model = this.redoStack.pop() ?? this.model;
      this.count(before, states());
      return 'rétablir';
    }

    const [label, changed] = this.edit(roll);

    if (changed) {
      this.undoStack.push(saved);
      this.redoStack = [];
    }

    const after = states();
    this.ambiguous += after.filter((s, i) => s === 'ambiguous' && before[i] !== 'ambiguous').length;
    return label;
  }

  private count(before: readonly string[], after: readonly string[]): void {
    this.restored += after.filter(
      (s, i) => s === 'attached' && (before[i] === 'orphaned' || before[i] === 'ambiguous'),
    ).length;
  }

  private edit(roll: number): [string, boolean] {
    const { b, block } = this.ref();
    const at = (offset: number) => this.abs(this.editor.state.doc, b, offset);

    if (roll < 30) {
      const offset = this.boundary(block, this.int(block.length + 1));
      const text = this.pick(INSERTS);
      const ok = this.apply((tr) => tr.insertText(text, at(offset)));
      block.splice(offset, 0, ...this.chars(text));
      return [`insérer « ${text} » en ${String(b)}:${String(offset)}`, ok];
    }

    if (roll < 42) {
      const r = this.range(block, 12);

      if (r === null) {
        return ['rien', false];
      }

      const ok = this.apply((tr) => tr.delete(at(r[0]), at(r[1])));
      this.disturb(block.splice(r[0], r[1] - r[0]));
      return [`supprimer ${String(b)}:${String(r[0])}-${String(r[1])}`, ok];
    }

    if (roll < 52) {
      const r = this.range(block, 8);

      if (r === null) {
        return ['rien', false];
      }

      const text = this.pick(INSERTS);
      const ok = this.apply((tr) => tr.insertText(text, at(r[0]), at(r[1])));
      this.disturb(block.splice(r[0], r[1] - r[0], ...this.chars(text)));
      return [`remplacer ${String(b)}:${String(r[0])}-${String(r[1])} par « ${text} »`, ok];
    }

    if (roll < 58) {
      if (b + 1 >= this.model.length) {
        return ['rien', false];
      }

      const j = b + 1 + this.int(this.model.length - b - 1);
      const other = this.model[j] ?? [];
      const a = this.boundary(block, this.int(block.length + 1));
      const z = this.boundary(other, this.int(other.length + 1));
      const ok = this.apply((tr) => tr.delete(at(a), this.abs(tr.doc, j, z)));
      const removed = [...block.slice(a)];

      for (let k = b + 1; k < j; k += 1) {
        removed.push(...(this.model[k] ?? []));
      }

      removed.push(...other.slice(0, z));
      this.disturb(removed);
      this.model.splice(b, j - b + 1, [...block.slice(0, a), ...other.slice(z)]);
      return [`supprimer ${String(b)}:${String(a)} à ${String(j)}:${String(z)}`, ok];
    }

    if (roll < 66) {
      const offset = this.boundary(block, this.int(block.length + 1));
      const ok = this.apply((tr) => tr.split(at(offset)));
      this.model.splice(b, 1, block.slice(0, offset), block.slice(offset));
      return [`scinder ${String(b)}:${String(offset)}`, ok];
    }

    if (roll < 72) {
      if (b === 0) {
        return ['rien', false];
      }

      const ok = this.apply((tr) => tr.join(at(0) - 1));
      this.model.splice(b - 1, 2, [...(this.model[b - 1] ?? []), ...block]);
      return [`fusionner ${String(b)}`, ok];
    }

    if (roll < 82) {
      const r = this.range(block, 15);

      if (r === null) {
        return ['rien', false];
      }

      const copy = roll < 77;
      const twice = roll >= 80;
      const moved = copy ? [] : block.splice(r[0], r[1] - r[0]);
      const source = copy ? block.slice(r[0], r[1]) : moved;
      const target = this.ref();
      const offset = this.boundary(target.block, this.int(target.block.length + 1));
      const ok = this.apply((tr) => {
        const slice = tr.doc.slice(at(r[0]), at(r[1]));

        if (!copy) {
          tr.delete(at(r[0]), at(r[1]));
        }

        const position = this.abs(tr.doc, target.b, offset);
        tr.replace(position, position, slice);

        if (twice) {
          tr.replace(position, position, slice);
        }
      });
      const text = source.map((ch) => ch.c).join('');

      if (copy) {
        target.block.splice(offset, 0, ...this.chars(text));
      } else {
        this.disturb(moved);
        target.block.splice(offset, 0, ...(twice ? this.chars(text) : []), ...moved);
      }

      return [`${copy ? 'copier' : twice ? 'glisser et dupliquer' : 'glisser'} ${String(b)}`, ok];
    }

    if (roll < 90) {
      const r = this.range(block, 20);

      if (r === null) {
        return ['rien', false];
      }

      const bold = this.editor.schema.marks['bold'];
      const ok =
        bold !== undefined && this.apply((tr) => tr.addMark(at(r[0]), at(r[1]), bold.create()));
      return [`gras ${String(b)}`, ok];
    }

    if (this.model.length < 2) {
      return ['rien', false];
    }

    const ok = this.apply((tr) => tr.delete(at(0) - 1, at(block.length) + 1));
    this.disturb(block);
    this.model.splice(b, 1);
    return [`supprimer le paragraphe ${String(b)}`, ok];
  }

  /** Invariants I1 à I4 ; renvoie le premier écart trouvé, ou null. */
  check(): string | null {
    const doc = this.editor.state.doc;

    if (doc.childCount !== this.model.length) {
      return 'témoin : nombre de paragraphes';
    }

    const starts: { start: number; chars: readonly Char[] }[] = [];
    const where = new Map<number, { b: number; i: number }>();

    for (const [b, block] of this.model.entries()) {
      if (doc.child(b).textContent !== block.map((ch) => ch.c).join('')) {
        return `témoin : texte du paragraphe ${String(b)}`;
      }

      starts.push({ start: this.abs(doc, b, 0), chars: block });
      block.forEach((ch, i) => where.set(ch.uid, { b, i }));
    }

    if (undoDepth(this.editor.state) !== this.undoStack.length) {
      return 'témoin : historique';
    }

    const anchors = new Map(readAnchors(this.editor.state).map((a) => [a.id, a]));

    for (const w of this.witnesses) {
      const anchor = anchors.get(w.id);
      const range = anchorRange(this.editor.state, w.id);

      if (
        anchor === undefined ||
        !['attached', 'stale', 'ambiguous', 'orphaned'].includes(anchor.state)
      ) {
        return `I4 : ${w.id}`;
      }

      const live = anchor.state === 'attached' || anchor.state === 'stale';

      if (live !== (range !== null)) {
        return `I4 : ${w.id} positions incohérentes`;
      }

      const places = w.orig.map((uid) => where.get(uid));
      const first = places[0];
      const intact =
        first !== undefined &&
        places.every((p, k) => p !== undefined && p.b === first.b && p.i === first.i + k);
      const uidsAt = (from: number, to: number) => {
        const block = starts.find((x) => from >= x.start && to <= x.start + x.chars.length);
        return block?.chars.slice(from - block.start, to - block.start).map((c) => c.uid) ?? null;
      };
      const same = (uids: readonly number[] | null) =>
        uids !== null && uids.length === w.orig.length && uids.every((u, k) => u === w.orig[k]);

      if (anchor.state === 'attached' && range !== null) {
        if (doc.textBetween(range.from, range.to) !== anchor.quote) {
          return `I1 : ${w.id} texte différent de la citation`;
        }

        const blockText = doc.resolve(range.from).parent.textContent;

        if (
          doc.resolve(range.from).parent.attrs['blockId'] !== anchor.blockId ||
          blockText.slice(anchor.from, anchor.to) !== anchor.quote
        ) {
          return `I1 : ${w.id} bloc ou positions publiés incohérents`;
        }

        const uids = uidsAt(range.from, range.to);
        const origin = new Set(w.orig);

        if (uids === null) {
          return `I1 : ${w.id} à cheval sur deux paragraphes`;
        }

        const bornOf = (uid: number) => {
          const p = where.get(uid);
          return p === undefined ? 0 : (this.model[p.b]?.[p.i]?.born ?? 0);
        };

        if (uids.some((u) => !origin.has(u) && bornOf(u) === 0)) {
          return `I2 : ${w.id} rattachée à un passage qui existait déjà ailleurs`;
        }

        if (intact && !same(uids)) {
          return `I2 : ${w.id} rattachée ailleurs que sur l’original intact`;
        }
      }

      if (intact && !w.disturbed) {
        if (anchor.state !== 'attached' || range === null || !same(uidsAt(range.from, range.to))) {
          return `I3 : ${w.id} fausse alerte (${anchor.state})`;
        }
      }
    }

    return null;
  }
}

describe('Suivi des passages : propriété sur l’éditeur réel (R09)', () => {
  it(`${String(SEQUENCES)} séquences de ${String(LENGTH)} modifications : aucune violation`, () => {
    const failures: string[] = [];
    let ambiguous = 0;
    let restored = 0;
    let ops = 0;

    for (let seed = 1; seed <= SEQUENCES && failures.length < 3; seed += 1) {
      const h = new Harness(seed);

      try {
        h.addAnchors(5);
        const log: string[] = [];
        let problem = h.check();

        for (let k = 0; k < LENGTH && problem === null; k += 1) {
          const label = h.step();
          log.push(label);
          ops += label === 'rien' ? 0 : 1;
          problem = h.check();
        }

        if (problem !== null) {
          failures.push(`graine ${String(seed)} : ${problem} après ${log.join(' ; ')}`);
        }

        ambiguous += h.ambiguous;
        restored += h.restored;
      } finally {
        h.editor.destroy();
      }
    }

    expect(failures).toEqual([]);
    expect(ops).toBeGreaterThan(SEQUENCES * LENGTH * 0.8);
    expect(ambiguous).toBeGreaterThan(0);
    expect(restored).toBeGreaterThan(0);
  }, 300_000);
});
