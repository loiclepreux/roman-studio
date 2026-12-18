import { analyzeDocument } from '@roman-studio/import';
import { manuscriptStateSchema, type ManuscriptState } from '@roman-studio/writing';
import { describe, expect, it } from 'vitest';

import { buildDocx } from '../src/build.ts';
import { compareExport, inspectPackage } from '../src/validate.ts';
import { richNovel } from './fixtures/novel.ts';
import { unzip } from './fixtures/zip.ts';

/**
 * CA-064.01 : le document Word produit s'ouvre (relu par l'importateur de
 * l'application) et rend exactement le texte, les titres, les listes, le
 * tableau, l'image et les notes du roman. Les styles par défaut sont ceux
 * du manuscrit A4 ; aucune donnée privée n'y figure.
 */

async function exported(state: ManuscriptState, images = richNovel().images) {
  const bytes = await buildDocx({ title: 'Roman fictif', state, images });
  return { bytes, analysis: await analyzeDocument(bytes), parts: await unzip(bytes) };
}

describe('Export Word (CA-064.01)', () => {
  it('le roman fictif est valide et revient à l’identique', async () => {
    const { state } = richNovel();
    expect(manuscriptStateSchema.safeParse(state).success).toBe(true);

    const { bytes, analysis } = await exported(state);
    const read = { report: analysis.report, manuscript: analysis.manuscripts.final };

    expect(compareExport(state, read)).toEqual([]);
    expect(await inspectPackage(bytes)).toEqual([]);
    expect(analysis.report.inventory).toMatchObject({ footnotes: 1, endnotes: 1, tables: 1 });
    expect(analysis.report.excluded.map((entry) => entry.kind)).toEqual(['headers-footers']);
  });

  it('chapitres en Titre 1, scènes en Titre 2, chapitre sans titre « Sans titre »', async () => {
    const { state } = richNovel();
    const { analysis } = await exported(state);
    const chapters = analysis.manuscripts.final.chapters;

    expect(chapters.map((chapter) => chapter.title)).toEqual(['Le phare de l’île', 'Sans titre']);
    expect(chapters[0]?.scenes.map((scene) => scene.title)).toEqual(['Arrivée']);
    expect(chapters[1]?.scenes.map((scene) => scene.title)).toEqual(['La carte']);
  });

  it('styles du manuscrit A4 : Noto Serif 12, interligne 1,5, numéros de page', async () => {
    const { parts } = await exported(richNovel().state);
    const styles = parts.get('word/styles.xml')?.toString('utf8') ?? '';
    const document = parts.get('word/document.xml')?.toString('utf8') ?? '';

    expect(styles).toContain('w:ascii="Noto Serif"');
    expect(styles).toMatch(/<w:sz w:val="24"\/>/u);
    expect(styles).toMatch(/w:line="360"/u);
    expect(styles).toContain('w:val="fr-FR"');
    expect(document).toMatch(/<w:pgSz w:w="11906" w:h="16838"/u);
    expect([...parts.keys()].some((name) => /^word\/footer\d*\.xml$/u.test(name))).toBe(true);
  });

  it('aucune donnée privée : ni identifiants, ni état des scènes, ni auteur', async () => {
    const { state } = richNovel();
    const { parts } = await exported(state);
    const all = [...parts.values()].map((part) => part.toString('latin1')).join('\n');
    const ids = state.chapters.flatMap((chapter) => [
      chapter.id,
      ...chapter.scenes.flatMap((scene) => [scene.id, ...scene.blocks.map((block) => block.id)]),
    ]);

    const body = parts.get('word/document.xml')?.toString('utf8') ?? '';

    expect(ids.filter((value) => all.includes(value))).toEqual([]);
    expect(/>[^<]*\b(?:revision|draft)\b/u.test(body)).toBe(false);
    expect(parts.get('docProps/core.xml')?.toString('utf8')).not.toMatch(/<dc:creator>[^<]/u);
  });

  it('un caractère interdit bloque la génération', async () => {
    const { state, images } = richNovel();
    const blocked = JSON.parse(
      JSON.stringify(state).replace('"Arrivée"', '"Arri\\u0007vée"'),
    ) as ManuscriptState;

    await expect(
      buildDocx({ title: 'Roman fictif', state: blocked, images }),
    ).rejects.toMatchObject({ code: 'BLOCKED' });
  });

  it('un roman vide produit un document valide', async () => {
    const state = { chapters: [] };
    const { bytes, analysis } = await exported(state);

    expect(await inspectPackage(bytes)).toEqual([]);
    expect(analysis.manuscripts.final.chapters).toEqual([]);
  });
});
