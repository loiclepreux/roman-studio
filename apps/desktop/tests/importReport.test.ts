import { describe, expect, it } from 'vitest';

import {
  excludedLine,
  inventoryLines,
  plural,
  reportSchema,
  trackedSummary,
  trackedTotal,
  type ImportReportView,
} from '../src/renderer/importReport.ts';

/** Rapport d'importation affiché par la fenêtre (L07.03). Valeurs fictives. */

const base: ImportReportView = {
  inventory: {
    chapters: 1,
    scenes: 2,
    paragraphs: 1200,
    tables: 1,
    images: 0,
    footnotes: 2,
    endnotes: 1,
  },
  losses: [],
  excluded: [],
  trackedChanges: { insertions: 0, deletions: 0, moves: 0, formatting: 0, authors: [] },
  noChapter: false,
  anomalies: [],
  activationAllowed: true,
};

describe('Rapport d’importation à l’écran (L07.03)', () => {
  it('nombres au singulier, au pluriel, avec séparateur de milliers', () => {
    expect(plural(0, 'image')).toBe('0 image');
    expect(plural(1, 'image')).toBe('1 image');
    expect(plural(2, 'tableau', 'tableaux')).toBe('2 tableaux');
    expect(plural(1200, 'paragraphe').replace(/\s/gu, ' ')).toBe('1 200 paragraphes');
  });

  it('contenu trouvé : chapitres, scènes, paragraphes, images, tableaux, notes (bas de page et fin)', () => {
    expect(inventoryLines(base).map((line) => line.replace(/\s/gu, ' '))).toEqual([
      '1 chapitre',
      '2 scènes',
      '1 200 paragraphes',
      '0 image',
      '1 tableau',
      '3 notes',
    ]);
  });

  it('modifications suivies : total et résumé ; aucun résumé sans modification', () => {
    expect(trackedTotal(base)).toBe(0);
    expect(trackedSummary(base)).toBeUndefined();

    const tracked = {
      ...base,
      trackedChanges: { insertions: 2, deletions: 1, moves: 0, formatting: 3, authors: ['A'] },
    };
    expect(trackedTotal(tracked)).toBe(6);
    expect(trackedSummary(tracked)).toBe(
      'Ce document contient des modifications suivies : 2 ajouts, 1 suppression, 3 changements de mise en forme.',
    );
    expect(
      trackedSummary({
        ...base,
        trackedChanges: { insertions: 0, deletions: 0, moves: 1, formatting: 0, authors: [] },
      }),
    ).toBe('Ce document contient des modifications suivies : 1 déplacement.');
  });

  it('élément exclu : libellé, nombre, noms des objets s’il y en a', () => {
    expect(excludedLine({ kind: 'macros', label: 'Macros', count: 1, names: [] })).toBe(
      'Macros — 1',
    );
    expect(
      excludedLine({ kind: 'ole', label: 'Objets', count: 2, names: ['Excel.Sheet.12', 'Paint'] }),
    ).toBe('Objets — 2 (Excel.Sheet.12, Paint)');
  });

  it('schéma : accepte le rapport complet du processus principal, refuse un rapport incomplet', () => {
    expect(reportSchema.safeParse({ ...base, version: 1, textChecks: [] }).success).toBe(true);
    expect(reportSchema.safeParse({ ...base, anomalies: [{ code: 'X' }] }).success).toBe(false);
    expect(reportSchema.safeParse({ ...base, inventory: { chapters: -1 } }).success).toBe(false);
  });
});
