import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { blockPlainText, createRsBlock } from '@roman-studio/shared';

import { analyzeDocument, APP_LIMITS, isImportError, START_CHAPTER } from '../src/index.ts';
import { buildDocx, type DocSpec, type SPara, type SStyle } from './fixtures/docxSpec.ts';
import { gif, png } from './fixtures/media.ts';
import { buildZip } from './fixtures/zipBuilder.ts';

/**
 * Lecture et analyse d'un document Word (L07.01 ; CA-002.02, CA-002.03,
 * CA-031.01, CA-031.03). Documents fictifs générés par le test.
 */

const STYLES: SStyle[] = [
  { id: 'Heading1', name: 'heading 1', type: 'paragraph', outline: 0 },
  { id: 'Heading2', name: 'heading 2', type: 'paragraph', outline: 1 },
  { id: 'Caption', name: 'caption', type: 'paragraph' },
];

const p = (text: string, extra: Partial<SPara> = {}): SPara => ({ runs: [{ t: text }], ...extra });
const h1 = (text: string) => p(text, { style: 'Heading1' });
const h2 = (text: string) => p(text, { style: 'Heading2' });

const analyze = (spec: DocSpec) => analyzeDocument(buildDocx({ styles: STYLES, ...spec }));

const scenesOf = (analysis: Awaited<ReturnType<typeof analyze>>) =>
  analysis.manuscripts.final.chapters.map((chapter) => ({
    chapter: chapter.title,
    scenes: chapter.scenes.map((scene) => ({
      title: scene.title,
      blocks: scene.blocks.map((block) =>
        block.node.type === 'paragraph' ? blockPlainText(block.node) : block.node.type,
      ),
    })),
  }));

describe('Inventaire (CA-002.02, CA-031.01)', () => {
  it('titre, image et tableau : les trois catégories à l’inventaire, en RS-DOC v2', async () => {
    const image = png(4, 3, 7);
    const analysis = await analyze({
      blocks: [
        h1('Chapitre premier'),
        h2('Arrivée au phare'),
        p('La gardienne fictive allume la lampe.'),
        p('', { runs: [{ image: 0 }] }),
        p('Le phare sous la pluie', { style: 'Caption' }),
        {
          table: true,
          grid: 2,
          rows: [
            { cells: [{ content: [p('Lieu')] }, { content: [p('Heure')] }] },
            { cells: [{ content: [p('Phare')] }, { content: [p('Minuit')] }] },
          ],
        },
      ],
      images: [{ part: 'word/media/image1.png', bytes: image, alt: 'Un phare fictif' }],
    });

    const { inventory } = analysis.report;
    expect([inventory.headings, inventory.images, inventory.tables]).toEqual([2, 1, 1]);
    expect([inventory.chapters, inventory.scenes]).toEqual([1, 1]);
    expect(analysis.report.activationAllowed).toBe(true);
    expect(analysis.report.textChecks.every((check) => check.equal)).toBe(true);

    expect(scenesOf(analysis)).toEqual([
      {
        chapter: 'Chapitre premier',
        scenes: [
          {
            title: 'Arrivée au phare',
            blocks: ['La gardienne fictive allume la lampe.', '', 'image', 'table'],
          },
        ],
      },
    ]);

    const blocks = analysis.manuscripts.final.chapters[0]?.scenes[0]?.blocks ?? [];
    const sha256 = createHash('sha256').update(image).digest('hex');
    expect(blocks[2]?.node).toEqual({
      type: 'image',
      attrs: { asset: sha256, alt: 'Un phare fictif', caption: 'Le phare sous la pluie' },
    });
    expect(blocks[3]?.node).toEqual({
      type: 'table',
      content: [
        {
          type: 'tableRow',
          content: ['Lieu', 'Heure'].map((text) => ({
            type: 'tableCell',
            content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
          })),
        },
        {
          type: 'tableRow',
          content: ['Phare', 'Minuit'].map((text) => ({
            type: 'tableCell',
            content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
          })),
        },
      ],
    });
    // Chaque bloc est valide pour le domaine (version 2 pour l'image et le tableau).
    expect(blocks.map((block) => createRsBlock(block.id, block.node).version)).toEqual([
      1, 1, 2, 2,
    ]);
    expect(analysis.images).toEqual([{ sha256, mediaType: 'image/png', bytes: image }]);
  });

  it('sections et notes : comptées ; chaque note à sa place, mise en forme gardée', async () => {
    const analysis = await analyze({
      blocks: [
        h1('Chapitre fictif'),
        p('', { runs: [{ t: 'Elle attend' }, { note: 'foot', id: 1 }, { t: ' le navire.' }] }),
        p('Fin de la première partie.', { section: 'nextPage' }),
        p('', { runs: [{ t: 'Suite' }, { note: 'end', id: 2 }] }),
        p('Dernière section.', { section: 'continuous' }),
      ],
      footnotes: [{ id: 1, paras: [{ runs: [{ t: 'Navire ' }, { t: 'fictif', i: true }] }] }],
      endnotes: [{ id: 2, paras: [p('Note de fin fictive.')] }],
    });

    const { inventory } = analysis.report;
    expect([inventory.footnotes, inventory.endnotes]).toEqual([1, 1]);
    expect(inventory.sections).toBeGreaterThanOrEqual(2);

    const blocks = analysis.manuscripts.final.chapters[0]?.scenes[0]?.blocks ?? [];
    expect(blocks[0]?.node).toEqual({
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Elle attend' },
        {
          type: 'note',
          attrs: { kind: 'footnote' },
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'Navire ' },
                { type: 'text', text: 'fictif', marks: [{ type: 'italic' }] },
              ],
            },
          ],
        },
        { type: 'text', text: ' le navire.' },
      ],
    });
    const endnote = blocks.find((block) => JSON.stringify(block.node).includes('endnote'));
    expect(JSON.stringify(endnote?.node)).toContain('Note de fin fictive.');
  });
});

describe('Images non reprises : nommées, jamais perdues en silence', () => {
  it('image GIF et image liée à l’extérieur : pertes distinctes, aucune image importée', async () => {
    const analysis = await analyze({
      blocks: [
        p('', { runs: [{ t: 'Animée' }, { image: 0 }] }),
        p('', { runs: [{ t: 'Liée' }, { image: 1 }] }),
      ],
      images: [
        { part: 'word/media/image1.gif', bytes: gif(2, 2, 1), alt: 'Animation fictive' },
        {
          part: 'word/media/image2.png',
          bytes: png(2, 2, 1),
          external: 'https://exemple.invalid/phare.png',
        },
      ],
    });

    expect(analysis.images).toEqual([]);
    expect(analysis.report.inventory.images).toBe(0);
    expect(analysis.report.losses).toEqual(
      expect.arrayContaining([
        {
          code: 'image-format',
          label: 'Image dans un format non pris en charge (seuls PNG et JPEG)',
          count: 1,
        },
        {
          code: 'image-external',
          label: 'Image liée à l’extérieur : jamais téléchargée',
          count: 1,
        },
      ]),
    );
    expect(analysis.annex.images.map((image) => image.status)).toEqual(['extracted', 'external']);
    expect(scenesOf(analysis)[0]?.scenes[0]?.blocks).toEqual(['Animée', 'Liée']);
  });
});

describe('Découpage en chapitres et scènes (décision de l’auteur)', () => {
  it('Titre 1 = chapitre, Titre 2 = scène ; texte avant le premier Titre 1 dans « Début »', async () => {
    const analysis = await analyze({
      blocks: [
        p('Épigraphe fictive.'),
        h1('Un'),
        p('Sans Titre 2 : une seule scène.'),
        h1('Deux'),
        h2('Matin'),
        p('Scène du matin.'),
        h2('Soir'),
        p('Scène du soir.'),
        h1('Trois'),
        h1('Quatre'),
        p('Après un chapitre vide.'),
      ],
    });

    expect(scenesOf(analysis)).toEqual([
      { chapter: START_CHAPTER, scenes: [{ title: '', blocks: ['Épigraphe fictive.'] }] },
      { chapter: 'Un', scenes: [{ title: '', blocks: ['Sans Titre 2 : une seule scène.'] }] },
      {
        chapter: 'Deux',
        scenes: [
          { title: 'Matin', blocks: ['Scène du matin.'] },
          { title: 'Soir', blocks: ['Scène du soir.'] },
        ],
      },
      { chapter: 'Trois', scenes: [{ title: '', blocks: [] }] },
      { chapter: 'Quatre', scenes: [{ title: '', blocks: ['Après un chapitre vide.'] }] },
    ]);
    expect(analysis.report.noChapter).toBe(false);
  });

  it('aucun Titre 1 : tout le texte dans « Début », signalé', async () => {
    const analysis = await analyze({ blocks: [p('Texte fictif sans titre.')] });
    expect(scenesOf(analysis)).toEqual([
      { chapter: START_CHAPTER, scenes: [{ title: '', blocks: ['Texte fictif sans titre.'] }] },
    ]);
    expect(analysis.report.noChapter).toBe(true);
  });

  it('cases fusionnées : largeur et hauteur reprises', async () => {
    const analysis = await analyze({
      blocks: [
        {
          table: true,
          grid: 3,
          rows: [
            {
              cells: [
                { content: [p('Large')], span: 2 },
                { content: [p('Haut')], vmerge: 'restart' },
              ],
            },
            {
              cells: [
                { content: [p('a')] },
                { content: [p('b')] },
                { content: [], vmerge: 'continue' },
              ],
            },
          ],
        },
      ],
    });
    const table = analysis.manuscripts.final.chapters[0]?.scenes[0]?.blocks[0]?.node as unknown as {
      content: { content: { attrs?: unknown }[] }[];
    };
    expect(table.content.map((row) => row.content.map((cell) => cell.attrs ?? null))).toEqual([
      [{ colspan: 2 }, { rowspan: 2 }],
      [null, null],
    ]);
  });
});

describe('Rapport : anomalies regroupées (L07.02)', () => {
  it('une ligne par sorte, avec son nombre ; les plus graves d’abord', async () => {
    const analysis = await analyze({
      macros: true,
      blocks: [
        h1('Chapitre'),
        p('', { style: 'Heading1', runs: [] }),
        p('Texte fictif.'),
        p('', { style: 'Heading1', runs: [] }),
        p('', { runs: [{ t: 'Liées ' }, { image: 0 }, { image: 1 }] }),
        { table: true, grid: 3, rows: [{ cells: [{ content: [p('A')] }, { content: [p('B')] }] }] },
      ],
      images: [
        {
          part: 'word/media/image1.png',
          bytes: png(2, 2, 1),
          external: 'https://exemple.invalid/a.png',
        },
        {
          part: 'word/media/image2.png',
          bytes: png(2, 2, 2),
          external: 'https://exemple.invalid/b.png',
        },
      ],
    });

    expect(
      analysis.report.anomalies.map((anomaly) => [anomaly.code, anomaly.severity, anomaly.count]),
    ).toEqual([
      ['TABLE_STRUCTURE_INCONSISTENT', 'major', 1],
      ['MACROS_PRESENT', 'minor', 1],
      ['EMPTY_HEADING', 'minor', 2],
      ['IMAGE_EXTERNAL', 'minor', 2],
    ]);
  });
});

describe('Éléments exclus, jamais exécutés (CA-031.03, CA-002.03)', () => {
  it('macro : signalée comme exclue, jamais exécutée ; le texte est importé', async () => {
    const analysis = await analyze({ blocks: [h1('Chapitre'), p('Texte fictif.')], macros: true });

    expect(analysis.report.excluded).toContainEqual({
      kind: 'macros',
      label: 'Macros : exclues, jamais exécutées',
      count: 1,
      names: ['vbaProject'],
    });
    expect(analysis.report.anomalies.map((anomaly) => anomaly.code)).toContain('MACROS_PRESENT');
    expect(analysis.report.activationAllowed).toBe(true);
    expect(scenesOf(analysis)[0]?.scenes[0]?.blocks).toEqual(['Texte fictif.']);
    // Le contenu de la macro n'apparaît nulle part dans le résultat.
    expect(analysis.images).toEqual([]);
    expect(JSON.stringify(analysis.manuscripts)).not.toContain('vba');
  });

  it('objet OLE : nommé dans le rapport, jamais ouvert', async () => {
    const analysis = await analyze({
      blocks: [p('', { runs: [{ t: 'Tableau intégré : ' }, { ole: 'Excel.Sheet.12' }] })],
    });

    expect(analysis.report.excluded).toContainEqual({
      kind: 'ole',
      label: 'Objets intégrés (OLE) : exclus, jamais ouverts ni exécutés',
      count: 1,
      names: ['Excel.Sheet.12'],
    });
    expect(JSON.stringify(analysis.manuscripts)).not.toContain('oleObject');
  });

  it('commentaires, en-têtes, liens : texte gardé ou mis dans l’annexe, chacun nommé', async () => {
    const analysis = await analyze({
      blocks: [
        p('', {
          runs: [
            { commentStart: 1 },
            { t: 'Phrase commentée.' },
            { commentEnd: 1 },
            { commentRef: 1 },
            { link: 'https://exemple.invalid/', external: true, runs: [{ t: ' lien' }] },
          ],
        }),
      ],
      comments: [{ id: 1, author: 'Relecteur fictif', paras: [p('Remarque fictive.')] }],
      headers: [{ paras: [p('En-tête fictif')] }],
    });

    const kinds = analysis.report.excluded.map((entry) => entry.kind);
    expect(kinds).toEqual(expect.arrayContaining(['comments', 'headers-footers', 'links']));
    expect(analysis.annex.comments[0]?.text).toBe('Remarque fictive.');
    expect(scenesOf(analysis)[0]?.scenes[0]?.blocks).toEqual(['Phrase commentée. lien']);
  });

  it('pertes de mise en forme nommées, en français', async () => {
    const analysis = await analyze({
      blocks: [
        p('', {
          runs: [
            { t: 'Police', font: 'Courier New' },
            { t: ' rouge', color: 'FF0000' },
          ],
        }),
      ],
    });
    expect(analysis.report.losses).toEqual(
      expect.arrayContaining([
        { code: 'color', label: 'Couleur de texte', count: 1 },
        { code: 'font', label: 'Police de caractères', count: 1 },
      ]),
    );
  });
});

describe('Modifications suivies', () => {
  it('deux versions proposées : modifications acceptées ou refusées', async () => {
    const analysis = await analyze({
      blocks: [
        p('', {
          runs: [
            { t: 'Le phare ' },
            { ins: [{ t: 'neuf ' }], author: 'Auteur fictif' },
            { del: [{ t: 'ancien ' }], author: 'Auteur fictif' },
            { t: 'brille.' },
          ],
        }),
      ],
    });

    expect(analysis.report.trackedChanges).toMatchObject({
      insertions: 1,
      deletions: 1,
      authors: ['Auteur fictif'],
    });
    const text = (manuscript: typeof analysis.manuscripts.final | undefined) =>
      manuscript?.chapters[0]?.scenes[0]?.blocks.map((block) => blockPlainText(block.node));
    expect(text(analysis.manuscripts.final)).toEqual(['Le phare neuf brille.']);
    expect(text(analysis.manuscripts.original)).toEqual(['Le phare ancien brille.']);
  });
});

describe('Lecture sous garde', () => {
  const expectImportError = async (bytes: Buffer, code: string) => {
    const error = await analyzeDocument(bytes).catch((caught: unknown) => caught);
    expect(isImportError(error)).toBe(true);
    expect((error as { code: string }).code).toBe(code);
  };

  it('fichier qui n’est pas un zip : refusé proprement', async () => {
    await expectImportError(Buffer.from('ceci n’est pas un document Word'), 'INVALID_ARCHIVE');
  });

  it('document trop volumineux : refusé avant toute lecture', async () => {
    await expectImportError(Buffer.alloc(APP_LIMITS.maxDocxBytes + 1), 'LIMIT_EXCEEDED');
  });

  it('bombe zip (taux de compression excessif) : refusée', async () => {
    const zeros = Buffer.alloc(APP_LIMITS.ratioFloorBytes * 4);
    const bomb = buildZip([
      { name: '[Content_Types].xml', data: Buffer.from('<Types/>') },
      { name: 'word/document.xml', data: zeros, method: 8 },
    ]);
    await expectImportError(bomb, 'LIMIT_EXCEEDED');
  });

  it('entité XML externe (XXE) : jamais résolue', async () => {
    const xxe = buildZip([
      {
        name: '[Content_Types].xml',
        data: Buffer.from(
          '<?xml version="1.0"?><!DOCTYPE x [<!ENTITY e SYSTEM "file:///etc/passwd">]><Types>&e;</Types>',
        ),
      },
    ]);
    const error = await analyzeDocument(xxe).catch((caught: unknown) => caught);
    expect(isImportError(error)).toBe(true);
    expect(JSON.stringify(error)).not.toContain('root:');
  });
});
