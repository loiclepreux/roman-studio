/**
 * POC-07 — Mesure CRIT-06 : 1 000 ancres résolues après une frappe,
 * chapitre fictif de 20 000 mots (protocole, § 14).
 */
import { buildDoc, type SceneSpec } from './schema.ts';
import { AnchorSession } from './session.ts';

const WORDS = ['le', 'ciel', 'était', 'bleu', 'Élodie', 'ouvrit', 'la', 'porte', 'café', 'froid'];

export interface BenchmarkResult {
  words: number;
  anchors: number;
  repetitions: number;
  medianMs: number;
  maxMs: number;
  attachedAfter: number;
}

/** Chapitre fictif : `scenes` scènes de 20 paragraphes de 100 mots. */
export function bigChapter(scenes = 10): SceneSpec[] {
  let n = 0;
  return Array.from({ length: scenes }, (_, s) => ({
    id: `sc${s}`,
    paragraphs: Array.from({ length: 20 }, (_, p) => ({
      id: `p${s}-${p}`,
      text: Array.from({ length: 100 }, () => WORDS[(n += 7) % WORDS.length]).join(' ') + '.',
    })),
  }));
}

export function runBenchmark(repetitions = 10, anchors = 1000): BenchmarkResult {
  const spec = bigChapter();
  const session = new AnchorSession(buildDoc(spec));
  const paragraphs = spec.flatMap((scene) => scene.paragraphs);
  for (let k = 0; k < anchors; k += 1) {
    const p = paragraphs[(k * 13) % paragraphs.length];
    if (!p) throw new Error('chapitre vide');
    const from = (k * 31) % (p.text.length - 20);
    session.addAnchor(`a${k}`, p.id, from, from + 5 + (k % 15));
  }
  const first = paragraphs[0];
  if (!first) throw new Error('chapitre vide');
  const timings: number[] = [];
  for (let r = 0; r < repetitions; r += 1) {
    const start = performance.now();
    session.edit((tr) => tr.insertText('x', 1 + 1 + r));
    timings.push(performance.now() - start);
  }
  timings.sort((a, b) => a - b);
  const middle = Math.floor(timings.length / 2);
  const median =
    timings.length % 2 === 1
      ? (timings[middle] ?? 0)
      : ((timings[middle - 1] ?? 0) + (timings[middle] ?? 0)) / 2;
  let attached = 0;
  for (const tracking of session.trackings.values()) {
    if (tracking.anchor.state === 'attached') attached += 1;
  }
  return {
    words: paragraphs.reduce((total, p) => total + p.text.split(' ').length, 0),
    anchors,
    repetitions,
    medianMs: median,
    maxMs: timings[timings.length - 1] ?? 0,
    attachedAfter: attached,
  };
}
