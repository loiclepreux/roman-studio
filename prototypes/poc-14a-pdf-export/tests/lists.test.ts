/**
 * CRIT-037 à CRIT-039 : listes à puces et numérotées (ORA-010).
 * Scénarios spécifiques du référentiel (aucune variante dédiée) :
 * listes simples et consécutives, éléments longs et identiques,
 * changement de page, niveaux d'imbrication, valeur initiale. Le
 * validateur contrôle texte et ordre ; les essais contrôlent les
 * marqueurs visibles (générés, distincts du texte source).
 */
import { describe, expect, it } from 'vitest';

import { single, type NativeBuilder } from '../fixtures/generators/pdf.ts';
import { BULLETS } from '../src/model.ts';
import { bodyLines, expectConform, VARIANT_TIMEOUT, type Line } from './variants.ts';

/** Marqueurs des lignes d'éléments (premier glyphe ou « N. »). */
const markers = (lines: Line[]): string[] =>
  lines
    .map((line) => line.text.trimStart())
    .map(
      (text) =>
        /^(\d+\.)/u.exec(text)?.[1] ??
        (BULLETS.some((bullet) => text.startsWith(bullet)) ? text[0] : null),
    )
    .filter((marker): marker is string => marker !== null);

const items = (b: NativeBuilder, count: number, level = 0, words = 5) =>
  Array.from({ length: count }, () => ({ text: b.text.words(words), level }));

describe('Listes', () => {
  it(
    'CRIT-037 : listes à puces (simple, consécutives, éléments longs et identiques, niveaux)',
    async () => {
      const result = await expectConform(
        single('LST-PUCES', (b) => {
          b.list(false, items(b, 3));
          b.list(false, [
            { text: 'Élément identique.', level: 0 },
            { text: 'Élément identique.', level: 0 },
            { text: b.text.words(80), level: 0 },
          ]);
          b.list(false, [
            { text: 'Niveau zéro', level: 0 },
            { text: 'Niveau un', level: 1 },
            { text: 'Niveau deux', level: 2 },
            { text: 'Niveau zéro bis', level: 0 },
          ]);
        }),
      );
      expect(markers(await bodyLines(result.bytes))).toEqual([
        '•',
        '•',
        '•',
        '•',
        '•',
        '•',
        '•',
        '–',
        '·',
        '•',
      ]);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'CRIT-038 : listes numérotées (standard, valeur initiale, consécutives, imbrication)',
    async () => {
      const result = await expectConform(
        single('LST-NUMEROS', (b) => {
          b.list(true, items(b, 3));
          b.list(true, items(b, 2), 7);
          b.list(true, [
            { text: 'Un', level: 0 },
            { text: 'Un point un', level: 1 },
            { text: 'Un point deux', level: 1 },
            { text: 'Deux', level: 0 },
            { text: 'Deux point un', level: 1 },
          ]);
        }),
      );
      expect(markers(await bodyLines(result.bytes))).toEqual([
        '1.',
        '2.',
        '3.',
        '7.',
        '8.',
        '1.',
        '1.',
        '2.',
        '2.',
        '1.',
      ]);
    },
    VARIANT_TIMEOUT,
  );

  it(
    'CRIT-038 et CRIT-039 : liste répartie sur plusieurs pages (numérotation continue, ordre conservé)',
    async () => {
      const result = await expectConform(
        single('LST-PAGES', (b) => void b.list(true, items(b, 90, 0, 12))),
      );
      const lines = await bodyLines(result.bytes);
      expect(new Set(lines.map((line) => line.page)).size).toBeGreaterThanOrEqual(3);
      expect(markers(lines)).toEqual(
        Array.from({ length: 90 }, (_, index) => `${String(index + 1)}.`),
      );
    },
    VARIANT_TIMEOUT,
  );

  it(
    'CRIT-039 : ordre des éléments (repères distincts dans des listes mixtes)',
    async () => {
      const labels = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot'];
      const result = await expectConform(
        single('LST-ORDRE', (b) => {
          b.list(
            false,
            labels.slice(0, 3).map((text) => ({ text: `${text} repère`, level: 0 })),
          );
          b.paragraph('Entre deux listes.');
          b.list(
            true,
            labels.slice(3).map((text, index) => ({ text: `${text} repère`, level: index % 2 })),
          );
        }),
      );
      const order = (await bodyLines(result.bytes))
        .map((line) => labels.find((label) => line.text.includes(`${label} repère`)))
        .filter(Boolean);
      expect(order).toEqual(labels);
    },
    VARIANT_TIMEOUT,
  );
});
