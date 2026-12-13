import { createHash } from 'node:crypto';

import { canonicalizeBlock, canonicalJson, type RsBlock } from '@roman-studio/shared';

/** Empreinte SHA-256 hexadécimale d'un texte UTF-8. */
export function sha256Hex(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex');
}

/** Empreinte d'un bloc RS-DOC, identique à celle de POC-03A (JSON canonique). */
export function blockHash(block: RsBlock): string {
  return sha256Hex(canonicalizeBlock(block).json);
}

/** Empreinte d'une valeur quelconque, indépendante de l'ordre des clés. */
export function valueHash(value: unknown): string {
  return sha256Hex(canonicalJson(value));
}
