import { describe, expect, it } from 'vitest';

import { createRsBlock } from '@roman-studio/shared';

import * as reference from '../../../prototypes/poc-03a-sqlite/src/domain/rsBlock.ts';
import { blockHash, sha256Hex, valueHash } from '../src/hash.ts';

describe('Empreintes (décision 6 du 2026-12-13)', () => {
  it('l’empreinte d’un bloc est identique à celle de POC-03A', () => {
    const id = '00000000-0000-4000-8000-000000000001';
    const node = {
      type: 'paragraph' as const,
      content: [
        { type: 'text' as const, text: '« Élise » — cœur', marks: [{ type: 'italic' as const }] },
      ],
    };

    const expected = reference.canonicalizeBlock(reference.createRsBlock(id, node)).hash;
    expect(blockHash(createRsBlock(id, node))).toBe(expected);
  });

  it('SHA-256 de référence et indépendance vis-à-vis de l’ordre des clés', () => {
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
    expect(valueHash({ a: 1, b: [2] })).toBe(valueHash({ b: [2], a: 1 }));
  });
});
