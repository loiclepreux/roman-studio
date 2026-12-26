/**
 * POC-07 — Identifiants de blocs : unicité, table de correspondance des
 * divisions et alias des fusions (cahier, chapitre 32).
 */
import type { Node } from '@tiptap/pm/model';
import type { Mapping } from '@tiptap/pm/transform';
import type { Transaction } from '@tiptap/pm/state';
import { paragraphIndex } from './anchor.ts';

/**
 * Après une division, ProseMirror recopie l'identifiant sur la seconde
 * moitié : on donne un nouvel identifiant à chaque doublon (le premier
 * dans l'ordre du document garde le sien). Même chose pour les scènes.
 */
export function dedupeIds(tr: Transaction, nextId: (kind: 'scene' | 'paragraph') => string): void {
  const seen = new Set<string>();
  const duplicates: { pos: number; node: Node }[] = [];
  tr.doc.descendants((node, pos) => {
    if (node.type.name !== 'scene' && node.type.name !== 'paragraph') return true;
    const id = String(node.attrs['id']);
    if (id === '' || seen.has(id)) duplicates.push({ pos, node });
    else seen.add(id);
    return node.type.name === 'scene';
  });
  for (const { pos, node } of duplicates) {
    const kind = node.type.name === 'scene' ? 'scene' : 'paragraph';
    tr.setNodeMarkup(pos, undefined, { ...node.attrs, id: nextId(kind) });
  }
}

export class BlockRegistry {
  /** Division : identifiant créé → identifiant d'origine. */
  readonly splits = new Map<string, string>();
  /** Fusion : identifiant historique → identifiant qui l'a absorbé. */
  readonly aliases = new Map<string, string>();
  /** Blocs supprimés : identifiant → révision. */
  readonly removed = new Map<string, number>();

  record(before: Node, doc: Node, mapping: Mapping, revisionId: number): void {
    const oldIndex = paragraphIndex(before);
    const newIndex = paragraphIndex(doc);
    for (const [id, { pos }] of oldIndex) {
      if (newIndex.has(id)) continue;
      const result = mapping.mapResult(pos, 1);
      const $pos = doc.resolve(result.pos);
      if (!result.deletedAfter && $pos.parent.isTextblock) {
        this.aliases.set(id, String($pos.parent.attrs['id']));
      } else {
        this.removed.set(id, revisionId);
      }
    }
    const inverse = mapping.invert();
    for (const [id, { pos }] of newIndex) {
      if (oldIndex.has(id)) continue;
      if (this.aliases.delete(id) || this.removed.delete(id)) continue; // Bloc revenu (annuler).
      const $origin = before.resolve(inverse.map(pos, -1));
      if ($origin.parent.isTextblock) this.splits.set(id, String($origin.parent.attrs['id']));
    }
  }

  /** Identifiant courant d'un bloc, en suivant les alias de fusion. */
  resolve(id: string): string {
    let current = id;
    for (let i = 0; i < 1000 && this.aliases.has(current); i += 1) {
      current = this.aliases.get(current) ?? current;
    }
    return current;
  }
}
