import { describe, expect, it } from 'vitest';

import { isAppError } from '@roman-studio/core';

import { ANNEX_MAX_BYTES, parseImportAnnex } from '../src/annex.ts';

const valid = {
  schema: 'rs-annex',
  version: 1,
  source: { name: 'roman-fictif.docx', sha256: 'b'.repeat(64) },
  content: {
    comments: [{ id: '1', author: 'Relecteur fictif', text: 'À revoir.' }],
    links: [{ target: 'https://example.org', external: true, text: 'site', safe: true }],
    shapes: 2,
  },
};

function invalid(value: unknown): void {
  let caught: unknown;
  try {
    parseImportAnnex(value);
  } catch (error) {
    caught = error;
  }
  expect(isAppError(caught, 'INVALID')).toBe(true);
}

describe('Annexe d’importation (L04.01c ; ARB-11, D18)', () => {
  it('enveloppe rs-annex v1 acceptée, contenu conservé tel quel', () => {
    expect(parseImportAnnex(valid)).toEqual(valid);
  });

  it('enveloppe, rubrique ou source inconnues : refusées', () => {
    invalid({ ...valid, schema: 'autre' });
    invalid({ ...valid, version: 2 });
    invalid({ ...valid, content: { inconnue: [] } });
    invalid({ ...valid, source: { name: '', sha256: 'b'.repeat(64) } });
    invalid({ ...valid, extra: true });
  });

  it('contenu borné : profondeur, longueur des textes, taille totale', () => {
    let deep: unknown = 'fond';
    for (let index = 0; index < 12; index += 1) {
      deep = [deep];
    }

    invalid({ ...valid, content: { comments: deep } });
    invalid({ ...valid, content: { comments: ['x'.repeat(100_001)] } });
    invalid({
      ...valid,
      content: {
        comments: Array.from({ length: 200 }, () => 'x'.repeat(Math.ceil(ANNEX_MAX_BYTES / 190))),
      },
    });
  });
});
