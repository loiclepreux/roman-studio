/**
 * Générateur déterministe de corpus fictifs (protocole POC-03A, § 18).
 *
 * Graine fixe, identifiants reproductibles, ordre déterministe, UTF-8.
 * Aucun contenu réel : le texte est composé de syllabes aléatoires.
 */
import type { ChapterInput } from '../../src/domain/manuscriptTree.ts';

export const GENERATOR_VERSION = '1.0.0';

/** PRNG mulberry32. */
export function createRandom(seed: number): () => number {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SYLLABLES = [
  'la',
  'mor',
  'vi',
  'sel',
  'tan',
  'ré',
  'quo',
  'bri',
  'dé',
  'nu',
  'pol',
  'ga',
  'fé',
  'ser',
  'oi',
  'chan',
  'mè',
  'tro',
  'lu',
  'ven',
  'cé',
  'ra',
  'pin',
  'zé',
  'bou',
  'fla',
];

/** Identifiant UUID v4 reproductible. */
export function seededId(random: () => number): string {
  const hex = Array.from({ length: 32 }, () => Math.floor(random() * 16).toString(16));
  hex[12] = '4';
  hex[16] = ((Number.parseInt(hex[16] ?? '0', 16) & 0x3) | 0x8).toString(16);
  const value = hex.join('');
  return `${value.slice(0, 8)}-${value.slice(8, 12)}-${value.slice(12, 16)}-${value.slice(16, 20)}-${value.slice(20)}`;
}

export function word(random: () => number): string {
  const length = 1 + Math.floor(random() * 3);
  return Array.from(
    { length },
    () => SYLLABLES[Math.floor(random() * SYLLABLES.length)] ?? 'la',
  ).join('');
}

export function sentence(random: () => number, words: number): string {
  const parts = Array.from({ length: words }, () => word(random));
  const first = parts[0] ?? 'la';
  parts[0] = first.charAt(0).toUpperCase() + first.slice(1);
  return `${parts.join(' ')}.`;
}

export interface CorpusShape {
  chapters: number;
  scenesPerChapter: number;
  blocksPerScene: number;
  wordsPerBlock: number;
}

export function generateManuscript(random: () => number, shape: CorpusShape): ChapterInput[] {
  return Array.from({ length: shape.chapters }, (_, c) => ({
    id: seededId(random),
    title: `Chapitre ${String(c + 1)}`,
    scenes: Array.from({ length: shape.scenesPerChapter }, (_, s) => ({
      id: seededId(random),
      title: `Scène ${String(s + 1)}`,
      status: 'draft' as const,
      blocks: Array.from({ length: shape.blocksPerScene }, () => ({
        id: seededId(random),
        node: {
          type: 'paragraph' as const,
          content: [{ type: 'text' as const, text: sentence(random, shape.wordsPerBlock) }],
        },
      })),
    })),
  }));
}
