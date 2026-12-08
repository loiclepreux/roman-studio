/**
 * TXT-001 à TXT-024 : fidélité textuelle (ORA-001, ORA-002). Chaque
 * variante est exportée puis comparée à la source par le validateur
 * indépendant (règles T1 à T7) ; contrôles complémentaires ciblés.
 */
import { describe, expect, it } from 'vitest';

import { prose, single, type NativeBuilder } from '../fixtures/generators/pdf.ts';
import { compact } from './helpers.ts';
import { expectConform, VARIANT_TIMEOUT } from './variants.ts';

const VARIANTS: [string, string, (builder: NativeBuilder) => void][] = [
  ['TXT-001', 'paragraphe simple', (b) => void b.paragraph('Un paragraphe fictif simple.')],
  ['TXT-002', 'paragraphes multiples', (b) => void prose(b, 120, 20)],
  [
    'TXT-003',
    'paragraphe vide significatif',
    (b) => {
      b.paragraph('Avant le vide.');
      b.paragraph('');
      b.paragraph('Après le vide.');
    },
  ],
  [
    'TXT-004',
    'paragraphes vides consécutifs',
    (b) => {
      b.paragraph('Avant.');
      for (let index = 0; index < 4; index += 1) b.paragraph('');
      b.paragraph('Après.');
    },
  ],
  [
    'TXT-005',
    'retour explicite dans un paragraphe',
    (b) => void b.paragraph(['Première ligne', { break: true }, 'seconde ligne']),
  ],
  [
    'TXT-006',
    'retours explicites consécutifs',
    (b) => void b.paragraph(['Haut', { break: true }, { break: true }, { break: true }, 'bas']),
  ],
  [
    'TXT-007',
    'espace initiale significative',
    (b) => void b.paragraph('   Trois espaces en tête.'),
  ],
  ['TXT-008', 'espace finale significative', (b) => void b.paragraph('Deux espaces en fin.  ')],
  ['TXT-009', 'espaces internes multiples', (b) => void b.paragraph('Un  deux   trois    quatre.')],
  [
    'TXT-010',
    'espace insécable',
    (b) => void b.paragraph('Prix\u00A0: 12\u00A0euros, page\u00A04.'),
  ],
  [
    'TXT-011',
    'espace fine insécable',
    (b) => void b.paragraph('Vraiment\u202F? Oui\u202F! Ah\u202F; bon.'),
  ],
  ['TXT-012', 'tabulation', (b) => void b.paragraph('Colonne\tsuivante\tdernière.')],
  [
    'TXT-013',
    'dialogue au tiret cadratin',
    (b) => {
      b.paragraph('— Viens-tu\u202F? demanda-t-elle.');
      b.paragraph('— Oui, répondit-il.');
    },
  ],
  [
    'TXT-014',
    'dialogue au tiret demi-cadratin',
    (b) => {
      b.paragraph('– Viens-tu\u202F?');
      b.paragraph('– Peut-être.');
    },
  ],
  [
    'TXT-015',
    'dialogue entre guillemets',
    (b) => void b.paragraph('«\u00A0Entrez\u00A0», dit-il. “Thanks”, she said.'),
  ],
  [
    'TXT-016',
    'ponctuation simple',
    (b) => void b.paragraph('Virgule, point. Deux-points\u00A0: point-virgule\u202F; fin.'),
  ],
  [
    'TXT-017',
    'ponctuation multiple',
    (b) => void b.paragraph('Quoi\u202F?!\u202F Non\u202F!!! Vraiment\u202F??'),
  ],
  ['TXT-018', 'points de suspension', (b) => void b.paragraph('Attends… et puis... rien.')],
  ['TXT-019', 'apostrophes droites', (b) => void b.paragraph("L'aube, l'ombre, aujourd'hui.")],
  [
    'TXT-020',
    'apostrophes typographiques',
    (b) => void b.paragraph('L’aube, l’ombre, aujourd’hui.'),
  ],
  [
    'TXT-021',
    'paragraphes identiques consécutifs',
    (b) => {
      for (let index = 0; index < 3; index += 1) b.paragraph('Le même paragraphe fictif répété.');
    },
  ],
  ['TXT-022', 'texte réparti sur plusieurs pages', (b) => void prose(b, 2400, 120)],
  [
    'TXT-023',
    'dernier caractère du manuscrit',
    (b) => {
      prose(b, 60, 30);
      b.paragraph('Fin du manuscrit fictif — Ω');
    },
  ],
];

describe('Fidélité textuelle', () => {
  for (const [rule, label, fill] of VARIANTS) {
    it(
      `${rule} : ${label}`,
      async () => {
        const result = await expectConform(single(rule, fill));
        if (rule === 'TXT-022') expect(result.validation.pages).toBeGreaterThan(5);
        if (rule === 'TXT-023') expect(result.text.trimEnd().endsWith('Ω')).toBe(true);
        if (rule === 'TXT-021')
          expect(
            compact(result.text).split(compact('Le même paragraphe fictif répété.')).length - 1,
          ).toBe(3);
      },
      VARIANT_TIMEOUT,
    );
  }

  it(
    'TXT-024 : sélection et extraction du texte (pdf.js getTextContent)',
    async () => {
      const sentence =
        'Texte fictif sélectionnable, accentué : été, œuvre, «\u00A0citation\u00A0».';
      const result = await expectConform(single('TXT-024', (b) => void b.paragraph(sentence)));
      const { getDocument } = await import('pdfjs-dist/legacy/build/pdf.mjs');
      const { readFileSync } = await import('node:fs');
      void readFileSync;
      const doc = await getDocument({
        data: new Uint8Array(result.bytes),
        isEvalSupported: false,
        useSystemFonts: false,
      }).promise;
      const page = await doc.getPage(1);
      const content = await page.getTextContent();
      const text = content.items.map((item) => ('str' in item ? item.str : '')).join('');
      await doc.destroy();
      expect(compact(text.normalize('NFC'))).toContain(compact(sentence.replace(/\u00A0/gu, ' ')));
    },
    VARIANT_TIMEOUT,
  );
});
