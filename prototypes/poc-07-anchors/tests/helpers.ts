/**
 * POC-07 — Outils communs aux essais (données fictives).
 */
import { Slice, type Node } from '@tiptap/pm/model';
import { paragraphIndex } from '../src/anchor.ts';
import { buildDoc, schema } from '../src/schema.ts';
import { AnchorSession } from '../src/session.ts';

/** Chapitre fictif de référence des modifications M01 à M30. */
export function referenceDoc(): Node {
  return buildDoc([
    {
      id: 'sc-1',
      paragraphs: [
        { id: 'p1', text: 'Le matin, Élodie ouvrit la porte. Le ciel était bleu.' },
        { id: 'p2', text: 'Marc attendait près du puits. Le ciel était bleu.' },
        { id: 'p3', text: 'Elle prit la lettre et sourit.' },
      ],
    },
    {
      id: 'sc-2',
      paragraphs: [
        { id: 'p4', text: 'La nuit tomba ; 👩‍👧 rentraient au village.' },
        { id: 'p5', text: 'Le cafe\u0301 était froid.' },
      ],
    },
  ]);
}

export function session(): AnchorSession {
  return new AnchorSession(referenceDoc());
}

/** Position absolue du décalage `offset` dans le paragraphe `blockId`. */
export function at(s: AnchorSession, blockId: string, offset: number): number {
  const block = paragraphIndex(s.doc).get(blockId);
  if (!block) throw new Error(`Bloc absent : ${blockId}`);
  return block.pos + offset;
}

/** Position absolue juste avant le nœud paragraphe `blockId`. */
export function before(s: AnchorSession, blockId: string): number {
  return at(s, blockId, 0) - 1;
}

export function offsetOf(s: AnchorSession, blockId: string, text: string): number {
  const block = paragraphIndex(s.doc).get(blockId);
  const offset = block?.node.textContent.indexOf(text) ?? -1;
  if (offset < 0) throw new Error(`« ${text} » absent de ${blockId}`);
  return offset;
}

/** Ancre sur la première occurrence de `text` dans le bloc. */
export function anchorOn(s: AnchorSession, id: string, blockId: string, text: string) {
  const from = offsetOf(s, blockId, text);
  return s.addAnchor(id, blockId, from, from + text.length);
}

export function blockText(s: AnchorSession, blockId: string): string {
  const block = paragraphIndex(s.doc).get(blockId);
  if (!block) throw new Error(`Bloc absent : ${blockId}`);
  return block.node.textContent;
}

/** Texte actuellement désigné par l'ancre (ou `null`). */
export function anchoredText(s: AnchorSession, id: string): string | null {
  const range = s.range(id);
  return range ? s.doc.textBetween(range.from, range.to) : null;
}

export function paragraph(id: string, text: string): Node {
  return schema.node('paragraph', { id }, text === '' ? [] : [schema.text(text)]);
}

export function textSlice(text: string): Slice {
  return new Slice(schema.node('paragraph', null, [schema.text(text)]).content, 0, 0);
}

/** Générateur pseudo-aléatoire à graine (mulberry32), reproductible. */
export function random(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
