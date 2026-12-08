/**
 * UNI-001 à UNI-020 : caractères français et Unicode (ORA-004). Les
 * variantes valides sont comparées à la source après normalisation NFC
 * (règle T2) ; les caractères interdits bloquent l'exportation.
 */
import { describe, expect, it } from 'vitest';

import { single } from '../fixtures/generators/pdf.ts';
import { compact } from './helpers.ts';
import { analyzeOnly, expectConform, VARIANT_TIMEOUT } from './variants.ts';

const VALID: [string, string, string][] = [
  ['UNI-001', 'accents aigus', 'Été, éléphant, échéance, décidé.'],
  ['UNI-002', 'accents graves', 'À la fenêtre, très, où, après.'],
  ['UNI-003', 'accents circonflexes', 'Forêt, château, île, hôte, sûr, âme.'],
  ['UNI-004', 'trémas', 'Noël, Zoë, naïf, maïs, aiguë, ÿ.'],
  ['UNI-005', 'cédilles', 'Garçon, façade, reçu, Ça va.'],
  ['UNI-006', 'majuscules accentuées', 'ÉTÉ À ÎLE ÔTER ÇA ÈRE ÊTRE ÜBER Œ.'],
  ['UNI-007', 'ligature œ', 'Cœur, œuvre, sœur, Œdipe.'],
  ['UNI-008', 'ligature æ', 'Ex æquo, curriculum vitæ, Æsope.'],
  ['UNI-009', 'guillemets français', '«\u00A0Bonjour\u00A0», dit-elle, «\u00A0au revoir\u00A0».'],
  ['UNI-010', 'guillemets typographiques anglais', '“Quoted” and ‘single’ marks.'],
  ['UNI-011', 'tirets Unicode', 'trait-d’union, insécable\u2011ici, demi – cadratin — moins − 2.'],
  ['UNI-012', 'caractères combinés décomposés', 'été, ñ, ô, ä.'],
  ['UNI-013', 'caractères précomposés', 'été, ñ, ô, ä.'],
  ['UNI-014', 'diacritiques multiples', 'ệ ẫ ǘ ṓ.'],
  ['UNI-015', 'symboles monétaires', '€ 12, £ 3, ¥ 400, $ 5, ¢ 7.'],
  ['UNI-016', 'symboles mathématiques', '± × ÷ ≤ ≥ ≠ ∞ ∑ √ ½ ‰ °.'],
  ['UNI-017', 'caractères hors plan multilingue de base', 'Clé de sol 𝄞, fraktur 𝔄𝔅, 𐐷, 😀.'],
  [
    'UNI-018',
    'séquences Unicode complexes',
    'Famille 👩\u200D👩\u200D👧, drapeau 🏳️\u200D🌈, pouce 👍🏽, שלום et مرحبا.',
  ],
];

describe('Unicode', () => {
  for (const [rule, label, text] of VALID) {
    it(
      `${rule} : ${label}`,
      async () => {
        const result = await expectConform(single(rule, (b) => void b.paragraph(text)));
        // Contrôle direct complémentaire pour les lettres latines (hors émojis et RTL).
        if (!['UNI-011', 'UNI-017', 'UNI-018'].includes(rule))
          expect(compact(result.text.normalize('NFC'))).toContain(
            compact(text.normalize('NFC').replace(/\u00A0/gu, ' ')),
          );
      },
      VARIANT_TIMEOUT,
    );
  }

  it('UNI-019 : caractères de contrôle interdits (exportation bloquée)', async () => {
    for (const character of ['\u0000', '\u0007', '\u001B', '\u007F', '\u0085']) {
      const report = await analyzeOnly(
        single('UNI-019', (b) => void b.paragraph(`Avant${character}après`)),
      );
      expect(report.exportAllowed, JSON.stringify(character)).toBe(false);
      expect(report.blockingReasons).toContain('TEXT_FORBIDDEN_CHARACTER');
    }
  });

  it('UNI-020 : séquence Unicode invalide (substitut isolé, exportation bloquée)', async () => {
    for (const sequence of ['\uD800', 'a\uDC00b', '\uDBFF\uDBFF']) {
      const report = await analyzeOnly(
        single('UNI-020', (b) => void b.paragraph(`Texte ${sequence} fictif`)),
      );
      expect(report.exportAllowed).toBe(false);
      expect(report.blockingReasons).toContain('TEXT_FORBIDDEN_CHARACTER');
    }
  });
});
