import type { ImportAnnex, ManuscriptState } from '@roman-studio/writing';
import { describe, expect, it } from 'vitest';

import { exportReport, exportReportSchema } from '../src/report.ts';
import { richNovel } from './fixtures/novel.ts';

/**
 * CA-064.03 : avant d'exporter, le rapport nomme ce qui est adapté et ce
 * qui n'est pas exporté ; un caractère interdit bloque l'exportation et le
 * chapitre concerné est indiqué. Le rapport ne contient jamais le texte.
 */

const annex = (content: ImportAnnex['content']): ImportAnnex => ({
  schema: 'rs-annex',
  version: 1,
  source: { name: 'fictif.docx', sha256: 'a'.repeat(64) },
  content,
});

describe('Rapport avant exportation (CA-064.03)', () => {
  it('compte le roman et nomme les adaptations', () => {
    const report = exportReport(richNovel().state);

    expect(exportReportSchema.safeParse(report).success).toBe(true);
    expect(report.counts).toMatchObject({
      chapters: 2,
      scenes: 3,
      tables: 1,
      images: 1,
      footnotes: 1,
      endnotes: 1,
    });
    expect(report.counts.words).toBeGreaterThan(40);
    expect(report.adapted.map((entry) => entry.code).sort()).toEqual([
      'BLOCKQUOTE',
      'HIGHLIGHT',
      'INNER_HEADING',
      'SCENE_SEPARATOR',
      'UNTITLED_CHAPTER',
    ]);
    expect(report.notExported).toEqual([]);
    expect(report.exportable).toBe(true);
  });

  it('nomme les commentaires et objets de l’importation Word non exportés', () => {
    const report = exportReport(
      richNovel().state,
      annex({
        comments: [{ id: '1', author: 'Personne fictive', text: 'Remarque' }, { id: '2' }],
        textboxes: [{ text: 'Encadré' }],
        links: [{ target: 'https://exemple.invalid' }],
        headers: [],
      }),
    );

    expect(report.notExported).toEqual([
      expect.objectContaining({ code: 'COMMENTS', count: 2 }),
      expect.objectContaining({ code: 'TEXTBOXES', count: 1 }),
    ]);
    expect(report.adapted).toContainEqual(expect.objectContaining({ code: 'LINKS', count: 1 }));

    const json = JSON.stringify(report);
    expect(json).not.toContain('Personne fictive');
    expect(json).not.toContain('Remarque');
    expect(json).not.toContain('exemple.invalid');
  });

  it('un caractère interdit bloque et indique le chapitre, sans le texte', () => {
    const state = JSON.parse(
      JSON.stringify(richNovel().state).replace('Fin du chapitre.', 'Fin\\u0001 secrète'),
    ) as ManuscriptState;

    const report = exportReport(state);

    expect(report.exportable).toBe(false);
    expect(report.blocking).toEqual([
      expect.objectContaining({ code: 'FORBIDDEN_CHARACTER', count: 1, chapters: [2] }),
    ]);
    expect(JSON.stringify(report)).not.toContain('secrète');
  });

  it('un roman vide est exportable', () => {
    const report = exportReport({ chapters: [] });

    expect(report.exportable).toBe(true);
    expect(report.counts.chapters).toBe(0);
  });
});
