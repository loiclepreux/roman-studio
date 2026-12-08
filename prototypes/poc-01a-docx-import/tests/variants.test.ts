/**
 * Compatibilité : CORPUS-011 (variantes textuelles), 012 (héritage de
 * styles), 013 (modifications suivies), 014 (éléments complexes),
 * 015 (relations et ressources), 016 (métadonnées), 017 (structure),
 * 018 (origines documentaires), 029 (reproductibilité).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';
import { describe, expect, test } from 'vitest';

import { corpusStructured, Text } from '../fixtures/generators/corpus.ts';
import {
  buildDocx,
  type DocSpec,
  type SPara,
  type SRun,
  type SStyle,
} from '../fixtures/generators/docxSpec.ts';
import { png } from '../fixtures/generators/media.ts';
import { oracleOf } from '../fixtures/generators/oracle.ts';
import type { PackageVariant } from '../src/prepare.ts';
import { streamsOf } from '../src/streams.ts';
import type { Variant } from '../src/analyze.ts';
import {
  activated,
  confirm,
  prepare,
  sha256,
  withSandbox,
  writeDocument,
  type Sandbox,
} from './helpers.ts';

function streamsFromPackage(
  directory: string,
  mode: 'final' | 'original',
): ReturnType<typeof streamsOf> & { variant: PackageVariant } {
  const pkg = JSON.parse(readFileSync(join(directory, 'package.json'), 'utf8')) as {
    variants: Record<string, PackageVariant>;
  };
  const variant = pkg.variants[mode];
  if (!variant) throw new Error(`variante ${mode} absente`);
  const provenance = new Map(variant.annex.blocks.map((block) => [block.id, block.provenance]));
  const blocks = variant.manuscript.chapters.flatMap((chapter) =>
    chapter.scenes.flatMap((scene) =>
      scene.blocks.map((block) => ({
        id: block.id ?? '',
        node: block.node,
        provenance: provenance.get(block.id ?? ''),
      })),
    ),
  );
  return { ...streamsOf({ blocks, annex: variant.annex } as unknown as Variant), variant };
}

async function importSpec(
  sandbox: Sandbox,
  spec: DocSpec,
  name = 'variante.docx',
): Promise<{
  directory: string;
  report: Awaited<ReturnType<typeof prepare>>['report'];
  importId: string;
}> {
  const prepared = await prepare(sandbox, writeDocument(sandbox, name, spec));
  return { directory: prepared.directory, report: prepared.report, importId: prepared.importId };
}

const para = (runs: SRun[], extra: Partial<SPara> = {}): SPara => ({ runs, ...extra });

const TEXT_VARIANTS: [string, DocSpec][] = [
  ['TXT-001 espaces simples', { blocks: [para([{ t: 'un deux trois' }])] }],
  ['TXT-002 espaces multiples', { blocks: [para([{ t: 'un   deux     trois' }])] }],
  ['TXT-003 espaces initiaux', { blocks: [para([{ t: '    début' }])] }],
  ['TXT-004 espaces finaux', { blocks: [para([{ t: 'fin    ' }])] }],
  ['TXT-005 espaces insécables', { blocks: [para([{ t: 'Il dit : « oui »' }])] }],
  ['TXT-006 espaces insécables fines', { blocks: [para([{ t: 'Vraiment ? Oui !' }])] }],
  ['TXT-007 tabulations simples', { blocks: [para([{ t: 'a' }, { tab: true }, { t: 'b' }])] }],
  [
    'TXT-008 tabulations multiples',
    { blocks: [para([{ tab: true }, { tab: true }, { t: 'c\td' }, { tab: true }])] },
  ],
  [
    'TXT-009 sauts de ligne manuels',
    {
      blocks: [
        para([
          { t: 'vers un' },
          { br: true },
          { t: 'vers deux' },
          { cr: true },
          { t: 'vers trois' },
        ]),
      ],
    },
  ],
  [
    'TXT-010 paragraphes vides',
    { blocks: [para([{ t: 'avant' }]), para([]), para([{ t: 'après' }])] },
  ],
  [
    'TXT-011 paragraphes vides consécutifs',
    { blocks: [para([{ t: 'avant' }]), para([]), para([]), para([]), para([{ t: 'après' }])] },
  ],
  [
    'TXT-012 sauts de page',
    {
      blocks: [
        para([{ t: 'a' }, { page: true }, { t: 'b' }]),
        para([{ page: true }]),
        para([{ t: 'c' }], { pageBreakBefore: true }),
      ],
    },
  ],
  [
    'TXT-013 sauts de section',
    {
      blocks: [
        para([{ t: 'a' }], { section: 'nextPage' }),
        para([{ t: 'b' }], { section: 'continuous' }),
        para([{ t: 'c' }], { section: 'evenPage' }),
        para([{ t: 'd' }]),
      ],
    },
  ],
  [
    'TXT-014 traits d’union conditionnels',
    {
      blocks: [
        para([
          { t: 'anti' },
          { soft: true },
          { t: 'constitution' },
          { nbh: true },
          { t: 'nellement' },
        ]),
      ],
    },
  ],
  ['TXT-015 caractères Unicode combinés', { blocks: [para([{ t: 'Café naïf' }])] }],
  ['TXT-016 caractères Unicode supplémentaires', { blocks: [para([{ t: '𝄞 𝔄 𐐷 🜁' }])] }],
  ['TXT-017 émojis composés', { blocks: [para([{ t: '👩‍👩‍👧 🏳️‍🌈 👍🏽 🧑‍🚀' }])] }],
  [
    'TXT-018 texte de droite à gauche',
    { blocks: [para([{ t: 'שלום עולם' }]), para([{ t: 'مرحبا بالعالم' }])] },
  ],
  [
    'TXT-019 directions textuelles mixtes',
    { blocks: [para([{ t: 'Le mot עברית et مرحبا dans la phrase ‏(1)‎.' }])] },
  ],
  [
    'TXT-020 fragments textuels multiples',
    {
      blocks: [
        para([
          { t: 'fr' },
          { t: 'ag', b: true },
          { t: 'm', b: true },
          { t: 'en' },
          { t: 'ts', i: true },
          { t: ' ' },
          { field: ' AUTHOR ', result: [{ t: 'mul' }, { t: 'tiples' }] },
        ]),
      ],
    },
  ],
];

describe('CORPUS-011 — 20 variantes textuelles (CRIT-037 à 047)', () => {
  test.each(TEXT_VARIANTS)('%s', async (_name, spec) => {
    await withSandbox(async (sandbox) => {
      const { directory, report } = await importSpec(sandbox, spec);
      const streams = streamsFromPackage(directory, 'final');
      expect(streams.main).toEqual(oracleOf(spec).main);
      expect(report.activationAllowed).toBe(true);
    });
  });
});

describe('CORPUS-012 — héritage des styles (CRIT-078 à 081)', () => {
  test('5 documents, 50 styles, profondeur 5, 30 mises en forme directes, 30 surcharges', async () => {
    await withSandbox(async (sandbox) => {
      for (let documentIndex = 0; documentIndex < 5; documentIndex += 1) {
        const text = new Text(120 + documentIndex);
        const chain: SStyle[] = [
          { id: 'N1', name: 'Niveau 1', type: 'paragraph', custom: true, fmt: { b: true } },
          {
            id: 'N2',
            name: 'Niveau 2',
            type: 'paragraph',
            custom: true,
            basedOn: 'N1',
            fmt: { i: true },
          },
          {
            id: 'N3',
            name: 'Niveau 3',
            type: 'paragraph',
            custom: true,
            basedOn: 'N2',
            fmt: { b: false },
          },
          {
            id: 'N4',
            name: 'Niveau 4',
            type: 'paragraph',
            custom: true,
            basedOn: 'N3',
            fmt: { u: true },
          },
          {
            id: 'N5',
            name: 'Niveau 5',
            type: 'paragraph',
            custom: true,
            basedOn: 'N4',
            fmt: { hl: 'green' },
          },
          { id: 'C1', name: 'Car 1', type: 'character', custom: true, fmt: { s: true } },
          {
            id: 'C2',
            name: 'Car 2',
            type: 'character',
            custom: true,
            basedOn: 'C1',
            fmt: { sup: true },
          },
          {
            id: 'C3',
            name: 'Car 3',
            type: 'character',
            custom: true,
            basedOn: 'C2',
            fmt: { s: false },
          },
          {
            id: 'C4',
            name: 'Car 4',
            type: 'character',
            custom: true,
            basedOn: 'C3',
            fmt: { i: false },
          },
          {
            id: 'C5',
            name: 'Car 5',
            type: 'character',
            custom: true,
            basedOn: 'C4',
            fmt: { b: true },
          },
        ];
        const blocks: SPara[] = Array.from({ length: 6 }, (_, index) =>
          para(
            [
              { t: `${text.words(4)} ` },
              { t: `${text.words(3)} `, rStyle: `C${String((index % 5) + 1)}` },
              {
                t: `${text.words(2)} `,
                b: index % 2 === 0,
                i: index % 3 === 0 ? false : undefined,
              } as SRun,
              { t: text.words(3), u: false, rStyle: 'C5' } as SRun,
            ],
            { style: `N${String((index % 5) + 1)}` },
          ),
        );
        const spec: DocSpec = { blocks, styles: chain };
        const { directory, report } = await importSpec(
          sandbox,
          spec,
          `styles-${String(documentIndex)}.docx`,
        );
        const streams = streamsFromPackage(directory, 'final');
        const expand = (segments: { text: string; marks: string }[][]): string[] =>
          segments.flatMap((segment) =>
            segment.flatMap((item) =>
              [...item.text].map((character) => `${character}|${item.marks}`),
            ),
          );
        expect(expand(streams.marks)).toEqual(expand(oracleOf(spec).marks));
        expect(report.styles).toMatchObject({ custom: 10, cycles: 0 });
      }
    });
  });
});

const author = 'Relecteur fictif';
const REVISIONS: [string, DocSpec][] = [
  [
    'REV-001 insertion',
    { blocks: [para([{ t: 'Il ' }, { ins: [{ t: 'ne ' }], author }, { t: 'vint.' }])] },
  ],
  [
    'REV-002 suppression',
    { blocks: [para([{ t: 'Elle ' }, { del: [{ t: 'jamais ' }], author }, { t: 'partit.' }])] },
  ],
  [
    'REV-003 remplacement',
    {
      blocks: [
        para([
          { t: 'Le ' },
          { del: [{ t: 'chat' }], author },
          { ins: [{ t: 'héron' }], author },
          { t: ' vole.' },
        ]),
      ],
    },
  ],
  [
    'REV-004 modification de mise en forme',
    { blocks: [para([{ t: 'Texte reformaté', b: true, fmtChange: true }], { pPrChange: true })] },
  ],
  [
    'REV-005 déplacement',
    {
      blocks: [
        para([
          { moveFrom: [{ t: 'Plus tard, ' }], author },
          { t: 'il revint' },
          { moveTo: [{ t: ', plus tard' }], author },
          { t: '.' },
        ]),
      ],
    },
  ],
  [
    'REV-006 auteurs multiples',
    {
      blocks: [
        para([
          { ins: [{ t: 'A ' }], author: 'Auteur Un' },
          { del: [{ t: 'B ' }], author: 'Auteur Deux' },
          { ins: [{ t: 'C' }], author: 'Auteur Trois' },
        ]),
      ],
    },
  ],
  [
    'REV-007 révision dans un tableau',
    {
      blocks: [
        {
          table: true,
          grid: 2,
          rows: [
            {
              cells: [
                { content: [para([{ t: 'x' }, { ins: [{ t: 'y' }], author }])] },
                { content: [para([{ del: [{ t: 'z' }], author }])] },
              ],
            },
          ],
        },
      ],
    },
  ],
  [
    'REV-008 révision dans une note',
    {
      blocks: [para([{ t: 'Texte' }, { note: 'foot', id: 1 }])],
      footnotes: [
        {
          id: 1,
          paras: [
            para([
              { t: 'Note ' },
              { del: [{ t: 'ancienne' }], author },
              { ins: [{ t: 'nouvelle' }], author },
            ]),
          ],
        },
      ],
    },
  ],
  [
    'REV-009 révisions imbriquées',
    {
      blocks: [
        para([
          { t: 'a' },
          { ins: [{ t: 'b' }, { del: [{ t: 'c' }], author: 'Second' }], author: 'Premier' },
          { t: 'd' },
        ]),
      ],
    },
  ],
  [
    'REV-010 révisions combinées',
    {
      blocks: [
        para([
          { ins: [{ t: 'début ' }], author },
          { t: 'milieu' },
          { del: [{ t: ' fin' }], author },
        ]),
        para([
          { moveFrom: [{ t: 'x' }], author },
          { moveTo: [{ t: 'y' }], author },
          { t: 'z', fmtChange: true },
        ]),
      ],
    },
  ],
];

describe('CORPUS-013 — modifications suivies (CRIT-124 à 126)', () => {
  test.each(REVISIONS)('%s', async (name, spec) => {
    await withSandbox(async (sandbox) => {
      const { directory, report, importId } = await importSpec(sandbox, spec);
      expect(report.trackedChanges.present).toBe(true); // CRIT-124
      const formattingOnly = name.startsWith('REV-004');
      expect(report.trackedChanges.policyRequired).toBe(!formattingOnly);
      const final = streamsFromPackage(directory, 'final');
      expect(final.main).toEqual(oracleOf(spec, 'final').main);
      expect(final.cells).toEqual(oracleOf(spec, 'final').cells);
      if (formattingOnly) {
        await confirm(sandbox, importId);
        return;
      }
      const original = streamsFromPackage(directory, 'original');
      expect(original.main).toEqual(oracleOf(spec, 'original').main); // CRIT-125
      expect(original.cells).toEqual(oracleOf(spec, 'original').cells);
      if (name.startsWith('REV-008')) {
        expect(final.variant.annex.notes[0]?.text).toBe(oracleOf(spec, 'final').footnotes.get(1));
        expect(original.variant.annex.notes[0]?.text).toBe(
          oracleOf(spec, 'original').footnotes.get(1),
        );
      }
      // Aucune acceptation silencieuse (CRIT-126) : la politique est exigée.
      await expect(confirm(sandbox, importId)).rejects.toMatchObject({
        code: 'ACTIVATION_BLOCKED',
      });
      const result = await confirm(sandbox, importId, { revisionPolicy: 'reject' });
      expect(activated(sandbox.database, result.manuscriptId).streams.main).toEqual(
        oracleOf(spec, 'original').main,
      );
    });
  });
});

describe('CORPUS-014 — éléments complexes (CRIT-127 à 132)', () => {
  test('5 documents : 10 zones de texte, 20 formes, 20 équations, 5 OLE, 10 contrôles, 20 champs', async () => {
    const totals = {
      textBoxes: 0,
      shapes: 0,
      equations: 0,
      oleObjects: 0,
      contentControls: 0,
      fields: 0,
    };
    await withSandbox(async (sandbox) => {
      for (let index = 0; index < 5; index += 1) {
        const runs: SRun[] = [
          { t: 'Avant ' },
          { textbox: [para([{ t: `Zone A${String(index)}` }])] },
          { textbox: [para([{ t: `Zone B${String(index)}` }])] },
          ...Array.from({ length: 4 }, (): SRun => ({ shape: true })),
          ...Array.from({ length: 4 }, (_, item): SRun => ({
            math: `x${String(item)}+y=${String(index)}`,
          })),
          { ole: 'Package' },
          ...Array.from({ length: 4 }, (_, item): SRun => ({
            field: ` SEQ Figure \\* ARABIC ${String(item)} `,
            result: [{ t: String(item + 1) }],
          })),
          { t: ' après' },
        ];
        const spec: DocSpec = {
          blocks: [{ sdt: [para(runs)] }, { sdt: [para([{ t: 'Contrôle de contenu' }])] }],
        };
        const { directory, report } = await importSpec(
          sandbox,
          spec,
          `complexe-${String(index)}.docx`,
        );
        const oracle = oracleOf(spec);
        const final = streamsFromPackage(directory, 'final');
        expect(final.main).toEqual(oracle.main);
        expect(final.variant.annex.textboxes.map((box) => box.text)).toEqual(oracle.textboxes); // sans duplication du repli VML
        expect(final.variant.annex.equations.map((equation) => equation.text)).toEqual(
          oracle.equations,
        );
        for (const key of Object.keys(totals) as (keyof typeof totals)[]) {
          totals[key] += report.inventory.find((row) => row.element === key)?.detected ?? 0;
        }
        expect(report.anomalies.map((anomaly) => anomaly.code)).toContain('OLE_PRESENT');
      }
    });
    expect(totals).toEqual({
      textBoxes: 10,
      shapes: 20,
      equations: 20,
      oleObjects: 5,
      contentControls: 10,
      fields: 20,
    });
  });
});

describe('CORPUS-015 — relations et ressources (CRIT-100 à 103)', () => {
  test('5 documents : 50 ressources, 20 références multiples, 20 relations externes', async () => {
    let resources = 0;
    let references = 0;
    let external = 0;
    await withSandbox(async (sandbox) => {
      for (let index = 0; index < 5; index += 1) {
        const images = Array.from({ length: 10 }, (_, item) => ({
          part: `word/media/r${String(item)}.png`,
          bytes: png(5 + item, 5, index * 10 + item),
        }));
        const runs: SRun[] = [];
        for (let item = 0; item < 10; item += 1) runs.push({ image: item });
        for (let item = 0; item < 4; item += 1) runs.push({ image: item });
        for (let item = 0; item < 4; item += 1)
          runs.push({
            link: `https://exemple.invalid/${String(index)}/${String(item)}`,
            external: true,
            runs: [{ t: `lien ${String(item)}` }],
          });
        const { directory, report } = await importSpec(
          sandbox,
          { blocks: [para(runs)], images },
          `relations-${String(index)}.docx`,
        );
        const annex = streamsFromPackage(directory, 'final').variant.annex;
        expect(annex.images).toHaveLength(14);
        expect(new Set(annex.images.map((image) => image.file)).size).toBe(10);
        expect(readdirSync(join(directory, 'media'))).toHaveLength(10); // une seule copie par ressource
        resources += new Set(annex.images.map((image) => image.sha256)).size;
        references += annex.images.length - new Set(annex.images.map((image) => image.file)).size;
        external += annex.links.filter((link) => link.external).length;
        expect(report.archive.parts.length).toBeGreaterThan(10);
      }
    });
    expect({ resources, external }).toEqual({ resources: 50, external: 20 });
    expect(references).toBe(20);
  });
});

describe('CORPUS-016 — métadonnées (CRIT-021)', () => {
  test('5 documents : 10 propriétés principales, 20 personnalisées, 5 auteurs, 5 langues', async () => {
    const languages = ['fr-FR', 'en-GB', 'de-DE', 'es-ES', 'it-IT'];
    await withSandbox(async (sandbox) => {
      for (let index = 0; index < 5; index += 1) {
        const core = {
          title: `Titre fictif ${String(index)}`,
          subject: 'Sujet fictif',
          creator: `Auteur fictif ${String(index)}`,
          keywords: 'roman, fictif',
          description: 'Description fictive',
          lastModifiedBy: 'Relecteur fictif',
          revision: String(index + 1),
          created: '2026-01-01T00:00:00Z',
          modified: '2026-02-01T00:00:00Z',
          language: languages[index] ?? 'fr-FR',
        };
        const custom = Object.fromEntries(
          Array.from({ length: 4 }, (_, item) => [
            `Propriété ${String(item)}`,
            `valeur ${String(index)}.${String(item)}`,
          ]),
        );
        const { report } = await importSpec(
          sandbox,
          { blocks: [para([{ t: 'Texte' }])], core, custom, app: 'Générateur fictif' },
          `meta-${String(index)}.docx`,
        );
        expect(report.metadata.core).toEqual(core);
        expect(report.metadata.custom).toEqual(custom);
        expect(report.metadata.application).toBe('Générateur fictif');
        expect(report.metadata.languages).toEqual([languages[index]]);
      }
    });
  });
});

const STRUCTURES: [
  string,
  DocSpec,
  { chapters: string[]; potential: number; scenes: number; noChapter: boolean },
][] = [
  [
    'STR-001 titre de niveau 1',
    {
      styles: [{ id: 'Heading1', name: 'heading 1', type: 'paragraph', outline: 0 }],
      blocks: [para([{ t: 'Un' }], { style: 'Heading1' }), para([{ t: 'texte' }])],
    },
    { chapters: ['Un'], potential: 0, scenes: 0, noChapter: false },
  ],
  [
    'STR-002 style de titre personnalisé',
    {
      styles: [
        {
          id: 'TitreChapitre',
          name: 'Titre de chapitre',
          type: 'paragraph',
          outline: 0,
          custom: true,
        },
      ],
      blocks: [para([{ t: 'Départ' }], { style: 'TitreChapitre' }), para([{ t: 'texte' }])],
    },
    { chapters: ['Départ'], potential: 0, scenes: 0, noChapter: false },
  ],
  [
    'STR-003 numérotation romaine',
    { blocks: [para([{ t: 'IV' }], { align: 'center' }), para([{ t: 'texte' }])] },
    { chapters: [''], potential: 1, scenes: 0, noChapter: true },
  ],
  [
    'STR-004 chapitre numéroté',
    { blocks: [para([{ t: 'Chapitre 3' }]), para([{ t: 'texte' }])] },
    { chapters: [''], potential: 1, scenes: 0, noChapter: true },
  ],
  [
    'STR-005 chapitre non numéroté',
    {
      styles: [{ id: 'Heading1', name: 'heading 1', type: 'paragraph', outline: 0 }],
      blocks: [para([{ t: 'Prologue' }], { style: 'Heading1' }), para([{ t: 'texte' }])],
    },
    { chapters: ['Prologue'], potential: 0, scenes: 0, noChapter: false },
  ],
  [
    'STR-006 titre centré sans style',
    { blocks: [para([{ t: 'Le Retour' }], { align: 'center' }), para([{ t: 'texte.' }])] },
    { chapters: [''], potential: 1, scenes: 0, noChapter: true },
  ],
  [
    'STR-007 séparateur par astérisques',
    {
      blocks: [
        para([{ t: 'a' }]),
        para([{ t: '* * *' }]),
        para([{ t: 'b' }]),
        para([{ t: '***' }]),
        para([{ t: 'c' }]),
      ],
    },
    { chapters: [''], potential: 0, scenes: 2, noChapter: true },
  ],
  [
    'STR-008 séparateur ornemental',
    {
      blocks: [
        para([{ t: 'a' }]),
        para([{ t: '❧' }]),
        para([{ t: 'b' }]),
        para([{ t: '⁂' }]),
        para([{ t: 'c' }]),
      ],
    },
    { chapters: [''], potential: 0, scenes: 2, noChapter: true },
  ],
  [
    'STR-009 structure ambiguë',
    {
      styles: [{ id: 'Heading1', name: 'heading 1', type: 'paragraph', outline: 0 }],
      blocks: [
        para([{ t: 'Chapitre deux.' }], { align: 'center' }),
        para([{ t: 'Un' }], { style: 'Heading1' }),
        para([{ t: '* *' }]),
        para([{ t: 'texte' }]),
      ],
    },
    { chapters: ['', 'Un'], potential: 1, scenes: 0, noChapter: false },
  ],
  [
    'STR-010 document sans chapitre identifiable',
    { blocks: [para([{ t: 'Texte continu sans aucune structure.' }]), para([{ t: 'Suite.' }])] },
    { chapters: [''], potential: 0, scenes: 0, noChapter: true },
  ],
];

describe('CORPUS-017 — détection structurelle (CRIT-052, 062, 063)', () => {
  test.each(STRUCTURES)('%s', async (_name, spec, expected) => {
    await withSandbox(async (sandbox) => {
      const { report } = await importSpec(sandbox, spec);
      expect(report.structure.chapters.map((chapter) => chapter.title)).toEqual(expected.chapters);
      expect(report.structure.potentialChapters).toBe(expected.potential); // signalées, jamais imposées
      expect(report.structure.sceneBreaks).toBe(expected.scenes);
      expect(report.structure.noChapter).toBe(expected.noChapter);
      if (expected.potential > 0)
        expect(report.anomalies.some((anomaly) => anomaly.code === 'STRUCTURE_AMBIGUOUS')).toBe(
          true,
        );
    });
  });
});

const soffice = (() => {
  try {
    execFileSync('soffice', ['--version'], { stdio: 'ignore', timeout: 30_000 });
    return true;
  } catch {
    return false;
  }
})();
const WORD_DIRECTORY = fileURLToPath(new URL('../fixtures/generated/word/', import.meta.url));
const wordFiles = (): string[] =>
  existsSync(WORD_DIRECTORY)
    ? readdirSync(WORD_DIRECTORY).filter((name) => name.endsWith('.docx'))
    : [];

describe('CORPUS-018 — origines documentaires', () => {
  const seeds = [181, 182, 183, 184, 185];

  test('5 documents OOXML locaux', async () => {
    await withSandbox(async (sandbox) => {
      for (const seed of seeds) {
        const spec = corpusStructured(seed, 2, 2, 3, 15);
        const { directory } = await importSpec(sandbox, spec, `local-${String(seed)}.docx`);
        expect(streamsFromPackage(directory, 'final').main).toEqual(oracleOf(spec).main);
      }
    });
  });

  test('5 documents issus d’une bibliothèque de génération (docx)', async () => {
    await withSandbox(async (sandbox) => {
      for (const seed of seeds) {
        const text = new Text(seed);
        const lines = Array.from({ length: 6 }, () => text.words(12));
        const document = new Document({
          sections: [
            {
              children: [
                new Paragraph({
                  text: `Chapitre ${String(seed)}`,
                  heading: HeadingLevel.HEADING_1,
                }),
                ...lines.map(
                  (line, index) =>
                    new Paragraph({
                      children: [new TextRun({ text: line, bold: index % 2 === 0 })],
                    }),
                ),
              ],
            },
          ],
        });
        const { directory, report } = await importSpec(
          sandbox,
          (await Packer.toBuffer(document)) as unknown as DocSpec,
          `lib-${String(seed)}.docx`,
        );
        expect(streamsFromPackage(directory, 'final').main).toEqual([
          `Chapitre ${String(seed)}`,
          ...lines,
        ]);
        expect(report.structure.chapters.map((chapter) => chapter.title)).toEqual([
          `Chapitre ${String(seed)}`,
        ]);
      }
    });
  });

  test.skipIf(!soffice)(
    '5 documents réenregistrés par LibreOffice',
    async () => {
      await withSandbox(async (sandbox) => {
        const out = join(sandbox.root, 'libreoffice');
        mkdirSync(out);
        for (const seed of seeds) {
          const spec = corpusStructured(seed, 2, 2, 3, 15);
          const source = writeDocument(sandbox, `lo-${String(seed)}.docx`, spec);
          execFileSync(
            'soffice',
            [
              '--headless',
              `-env:UserInstallation=file://${join(sandbox.root, 'lo-profile')}`,
              '--convert-to',
              'docx:MS Word 2007 XML',
              '--outdir',
              out,
              source,
            ],
            { stdio: 'ignore', timeout: 120_000 },
          );
          const prepared = await prepare(sandbox, join(out, `lo-${String(seed)}.docx`));
          expect(prepared.report.metadata.application ?? '').toMatch(/LibreOffice/u);
          expect(streamsFromPackage(prepared.directory, 'final').main).toEqual(oracleOf(spec).main);
        }
      });
    },
    300_000,
  );

  test.skipIf(wordFiles().length === 0)(
    '5 documents réenregistrés par Microsoft Word (PC de référence)',
    async () => {
      await withSandbox(async (sandbox) => {
        const files = wordFiles();
        expect(files.length).toBeGreaterThanOrEqual(5);
        for (const name of files) {
          const seed = Number(/(\d+)/u.exec(name)?.[1]);
          const prepared = await prepare(sandbox, join(WORD_DIRECTORY, name));
          expect(prepared.report.metadata.application ?? '').toMatch(/Microsoft/u);
          expect(streamsFromPackage(prepared.directory, 'final').main).toEqual(
            oracleOf(corpusStructured(seed, 2, 2, 3, 15)).main,
          );
        }
      });
    },
  );
});

describe('CORPUS-029 — reproductibilité (CRIT-226)', () => {
  test('5 graines × 3 générations × 3 importations', async () => {
    await withSandbox(async (sandbox) => {
      for (const seed of [291, 292, 293, 294, 295]) {
        const generations = Array.from({ length: 3 }, () =>
          buildDocx(corpusStructured(seed, 2, 3, 4, 20)),
        );
        expect(new Set(generations.map((bytes) => sha256(bytes))).size).toBe(1); // reproductibilité binaire
        const logical = new Set<string>();
        for (let run = 0; run < 3; run += 1) {
          const prepared = await prepare(
            sandbox,
            writeDocument(
              sandbox,
              `repro-${String(seed)}-${String(run)}.docx`,
              generations[run] ?? Buffer.alloc(0),
            ),
          );
          const streams = streamsFromPackage(prepared.directory, 'final');
          const {
            importId: _id,
            createdAt: _at,
            metrics: _metrics,
            anomalies,
            source,
            ...stable
          } = prepared.report;
          expect(source.sha256).toBe(sha256(generations[run] ?? Buffer.alloc(0)));
          logical.add(
            JSON.stringify({
              main: streams.main,
              cells: streams.cells,
              stable,
              anomalies: anomalies.map((anomaly) => [anomaly.code, anomaly.severity]),
            }),
          );
        }
        expect(logical.size).toBe(1); // reproductibilité logique (identifiants exclus)
      }
    });
  });
});
