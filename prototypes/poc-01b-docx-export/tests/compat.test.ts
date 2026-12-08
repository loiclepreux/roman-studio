/**
 * TXT-001 à TXT-024 : texte obligatoire exact (distance d'édition nulle).
 * CMP-001 à CMP-016 : classification préalable exacte, limitation
 * déclarée, blocage si perte obligatoire.
 * PROF-001 à PROF-010 : profil appliqué sans modifier le texte.
 */
import { createHash } from 'node:crypto';

import { describe, expect, it } from 'vitest';

import { analyzeDocx } from '../../poc-01a-docx-import/src/analyze.ts';
import { DEFAULT_LIMITS as IMPORT_LIMITS } from '../../poc-01a-docx-import/src/config.ts';
import { streamsOf } from '../../poc-01a-docx-import/src/streams.ts';
import { openDocxArchive } from '../../poc-01a-docx-import/src/zip/archive.ts';
import { gif } from '../../poc-01a-docx-import/fixtures/generators/media.ts';
import {
  NativeBuilder,
  nat006,
  nat007,
  nat009,
  type InlineSpec,
} from '../fixtures/generators/native.ts';
import type { ProfileInput } from '../src/config.ts';
import { installNative, produce, withBench } from './helpers.ts';

function digest(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

async function part(path: string, name: string): Promise<string> {
  const archive = await openDocxArchive(path, IMPORT_LIMITS);
  try {
    return (await archive.read(name, 64 * 1024 * 1024)).toString('utf8');
  } catch {
    return '';
  } finally {
    archive.close();
  }
}

function single(paragraphs: readonly (readonly InlineSpec[] | string)[]): NativeBuilder {
  const builder = new NativeBuilder(7, 'Essai textuel');
  builder.chapter('Texte');
  for (const paragraph of paragraphs) builder.paragraph(paragraph);
  return builder;
}

const TEXTS: [string, (readonly InlineSpec[] | string)[]][] = [
  ['TXT-001', ['Élise, Ève, Noël, Zoë ; à â ä é è ê ë î ï ô ö ù û ü ÿ ç Œ œ Æ æ']],
  ['TXT-002', ['é ä ñ ô — combinés', 'Z̧͑à́̂']],
  ['TXT-003', ['𝄞 𝔄𝔅 😀 𐐷 𠜎 𓀀']],
  ['TXT-004', ['ﬁn ﬂeur ﬀ ﬃ ﬄ œuvre Æsope']],
  ['TXT-005', ["l'ombre d'un chat qu'il n'aime pas"]],
  ['TXT-006', ['l’éclat d’aujourd’hui ‘simple’']],
  ['TXT-007', ['« Bonjour » «\u202Favec espace fine\u202F» ‹ simple ›']],
  ['TXT-008', ['“quoted” and “nested ‘inner’ quote”']],
  ['TXT-009', ['— Viens, dit-elle.', '– Non, répondit-il.', '― Peut-être.']],
  ['TXT-010', ['Quoi ?! Vraiment… (oui) [non] {peut-être} ; enfin : fin. ¿¡ ‽']],
  ['TXT-011', ['deux  espaces   trois    quatre']],
  ['TXT-012', ['   trois espaces initiaux']],
  ['TXT-013', ['trois espaces finaux   ']],
  ['TXT-014', ['Monsieur\u00A0Dupont, 10\u00A0000\u00A0km']],
  ['TXT-015', ['Vraiment\u202F? Oui\u202F! Prix\u202F: 3\u2009€']],
  ['TXT-016', ['colonne\tcolonne\t\tdouble', '\tdébut et fin\t']],
  [
    'TXT-017',
    [
      [
        'première ligne',
        { break: true },
        'deuxième ligne',
        { break: true },
        { break: true },
        'après ligne vide',
      ],
    ],
  ],
  ['TXT-018', ['avant', '', 'après']],
  ['TXT-019', ['avant', '', '', '', 'après']],
  ['TXT-020', ['שלום עולם · مرحبا بالعالم · mixte עברית et français 123']],
  [
    'TXT-021',
    [
      [
        'frag',
        { text: 'ment', marks: [{ type: 'bold' }] },
        's',
        { text: ' suc', marks: [{ type: 'italic' }] },
        { text: 'cessifs', marks: [{ type: 'italic' }, { type: 'underline' }] },
        '.',
      ],
    ],
  ],
  ['TXT-022', ['日本語のテキスト 中文文本 한국어 Ελληνικά Русский текст ქართული हिन्दी']],
  ['TXT-023', Array.from({ length: 200 }, () => 'La même phrase revient, encore et encore.')],
  [
    'TXT-024',
    [
      [
        `  « Élise » — l’œuvre\u00A0: 𝄞 😀\tשלום`,
        { break: true },
        { text: 'ﬁn…  ', marks: [{ type: 'bold' }] },
        'é\u202F?',
      ],
      '',
      'Fin  ',
    ],
  ],
];

describe('Texte obligatoire', () => {
  for (const [rule, paragraphs] of TEXTS) {
    it(`${rule} : texte exact`, async () => {
      await withBench(async (bench) => {
        const document = single(paragraphs).build(rule);
        const produced = await produce(bench, installNative(bench, document));
        expect(produced.analysis.report.blockingReasons).toEqual([]);
        expect(produced.validation.findings).toEqual([]);
        const streams = streamsOf((await analyzeDocx(produced.path, IMPORT_LIMITS)).variants.final);
        expect(streams.main).toEqual(document.oracle.main);
      });
    });
  }

  it('caractère interdit par XML : exportation bloquée (aucune perte silencieuse)', async () => {
    await withBench(async (bench) => {
      const document = single(['avant\u0001après']).build('TXT-X');
      const produced = await produce(bench, installNative(bench, document));
      expect(produced.analysis.report.blockingReasons).toEqual(['TEXT_FORBIDDEN_CHARACTER']);
      expect(produced.analysis.report.exportAllowed).toBe(false);
    });
  });
});

type Annexed = Record<string, unknown> & {
  toc: string[];
  fields: unknown[];
  textboxes: unknown[];
  shapes: number;
  links: { anchor?: string }[];
};

const COMPAT: [
  string,
  string | null,
  () => { document: ReturnType<NativeBuilder['build']>; profile?: ProfileInput },
][] = [
  [
    'CMP-001',
    'BLOCKQUOTE_ADAPTED',
    () => {
      const builder = single(['texte']);
      builder.blockquote(['citation fictive en retrait', 'seconde ligne']);
      return { document: builder.build('CMP-001') };
    },
  ],
  [
    'CMP-002',
    'FONT_UNAVAILABLE',
    () => ({
      document: single(['texte']).build('CMP-002'),
      profile: { bodyFont: 'Police Fictive Introuvable' },
    }),
  ],
  [
    'CMP-003',
    'HIGHLIGHT_ADAPTED',
    () => ({
      document: single([
        [
          'avant ',
          { text: 'surligné', marks: [{ type: 'highlight', attrs: { color: '#123456' } }] },
          ' après',
        ],
      ]).build('CMP-003'),
    }),
  ],
  [
    'CMP-004',
    null,
    () => {
      const builder = new NativeBuilder(8, 'Héritage');
      builder.chapter('Héritage');
      builder.paragraph(
        [
          {
            text: 'tout',
            marks: [
              { type: 'bold' },
              { type: 'italic' },
              { type: 'underline' },
              { type: 'strike' },
            ],
          },
          { text: '2', marks: [{ type: 'superscript' }, { type: 'bold' }] },
        ],
        { textAlign: 'justify', indent: 2, keepWithNext: true },
      );
      builder.list(true, [
        { text: 'niveau 0', level: 0 },
        { text: 'niveau 3', level: 3 },
      ]);
      return { document: builder.build('CMP-004') };
    },
  ],
  ['CMP-005', 'NESTED_TABLES', () => ({ document: nat006() })],
  ['CMP-006', 'MERGED_CELLS', () => ({ document: nat006() })],
  [
    'CMP-007',
    null,
    () => {
      const builder = single(['texte']);
      builder.list(
        true,
        [
          { text: 'cinquième', level: 0 },
          { text: 'sous-élément', level: 1 },
        ],
        5,
      );
      return { document: builder.build('CMP-007') };
    },
  ],
  ['CMP-008', 'CONTINUOUS_SECTIONS', () => ({ document: nat009() })],
  [
    'CMP-009',
    'FIELDS_AS_TEXT',
    () => {
      const document = single(['Date : 01/01/2026']).build('CMP-009');
      (document.source.annex as unknown as Annexed).fields.push({
        type: 'DATE',
        instruction: 'DATE',
        result: '01/01/2026',
        story: 'document',
      });
      return { document };
    },
  ],
  [
    'CMP-010',
    'TOC_NOT_EXPORTED',
    () => {
      const document = single(['texte']).build('CMP-010');
      (document.source.annex as unknown as Annexed).toc.push('Chapitre 1 ..... 3');
      return { document };
    },
  ],
  [
    'CMP-011',
    'GIF_ANIMATED',
    () => {
      const builder = single([]);
      const id = builder.paragraph('figure animée');
      builder.image(id, 0, 'gif', 20, 20, 'animation fictive');
      const document = builder.build('CMP-011');
      const file = document.files[0];
      if (file) {
        // Deux images dans le flux GIF : animation.
        const frame = Buffer.from([0x2c, 0, 0, 0, 0, 20, 0, 20, 0, 0, 2, 2, 0x44, 0x01, 0]);
        file.bytes = Buffer.concat([
          gif(20, 20, 1).subarray(0, 13),
          frame,
          frame,
          Buffer.from([0x3b]),
        ]);
        const resource = document.source.resources[0];
        if (resource) {
          resource.size = file.bytes.length;
          resource.sha256 = digest(file.bytes);
        }
        const image = (
          document.source.annex as unknown as { images: { sha256: string; size: number }[] }
        ).images[0];
        if (image) {
          image.sha256 = digest(file.bytes);
          image.size = file.bytes.length;
        }
        document.oracle.images[0] = digest(file.bytes);
      }
      return { document };
    },
  ],
  ['CMP-012', 'SVG_FALLBACK', () => ({ document: nat007() })],
  [
    'CMP-013',
    'SHAPE_NOT_EXPORTED',
    () => {
      const document = single(['texte']).build('CMP-013');
      (document.source.annex as unknown as Annexed).shapes = 3;
      return { document };
    },
  ],
  [
    'CMP-014',
    'TEXTBOX_NOT_EXPORTED',
    () => {
      const document = single(['texte']).build('CMP-014');
      (document.source.annex as unknown as Annexed).textboxes.push({ text: 'encadré fictif' });
      return { document };
    },
  ],
  [
    'CMP-015',
    'REFERENCE_UNRESOLVED',
    () => {
      const builder = single([]);
      const id = builder.paragraph('voir plus loin');
      builder.link(id, 5, 10, { anchor: 'ancre_absente' });
      const document = builder.build('CMP-015');
      document.oracle.links = [];
      return { document };
    },
  ],
];

describe('Classification de compatibilité', () => {
  for (const [rule, code, make] of COMPAT) {
    it(`${rule} : ${code ?? 'aucune limitation'}`, async () => {
      await withBench(async (bench) => {
        const { document, profile } = make();
        const produced = await produce(bench, installNative(bench, document), profile ?? {});
        const codes = produced.analysis.report.limitations.map((limitation) => limitation.code);
        if (code) expect(codes).toContain(code);
        else expect(codes).toEqual([]);
        expect(produced.analysis.report.exportAllowed).toBe(true);
        expect(produced.validation.findings).toEqual([]);
      });
    });
  }

  it('CMP-016 : combinaison de limitations et blocage d’une perte obligatoire', async () => {
    await withBench(async (bench) => {
      const builder = single([
        [
          'texte ',
          { text: 'surligné', marks: [{ type: 'highlight', attrs: { color: '#123456' } }] },
        ],
        'perte\u0002interdite',
      ]);
      builder.blockquote(['citation']);
      const document = builder.build('CMP-016');
      const annex = document.source.annex as unknown as Annexed;
      annex.toc.push('Sommaire');
      annex.shapes = 1;
      const produced = await produce(bench, installNative(bench, document), {
        bodyFont: 'Police Fictive',
      });
      const codes = produced.analysis.report.limitations.map((limitation) => limitation.code);
      for (const expected of [
        'HIGHLIGHT_ADAPTED',
        'BLOCKQUOTE_ADAPTED',
        'TOC_NOT_EXPORTED',
        'SHAPE_NOT_EXPORTED',
        'FONT_UNAVAILABLE',
        'TEXT_FORBIDDEN_CHARACTER',
      ])
        expect(codes).toContain(expected);
      expect(produced.analysis.report.exportAllowed).toBe(false);
      expect(produced.analysis.report.blockingReasons).toEqual(['TEXT_FORBIDDEN_CHARACTER']);
    });
  });
});

const PROFILES: [
  string,
  ProfileInput,
  (document: string, styles: string, header: string, core: string) => void,
][] = [
  [
    'PROF-001',
    { paper: 'A4' },
    (document) =>
      expect(document).toMatch(/<w:pgSz w:w="11906" w:h="16838"[^>]*w:orient="portrait"/u),
  ],
  [
    'PROF-002',
    { paper: 'A4', orientation: 'landscape' },
    (document) =>
      expect(document).toMatch(/<w:pgSz w:w="16838" w:h="11906"[^>]*w:orient="landscape"/u),
  ],
  [
    'PROF-003',
    { paper: 'A5' },
    (document) =>
      expect(document).toMatch(/<w:pgSz w:w="8391" w:h="11906"[^>]*w:orient="portrait"/u),
  ],
  [
    'PROF-004',
    { paper: 'A5', orientation: 'landscape' },
    (document) =>
      expect(document).toMatch(/<w:pgSz w:w="11906" w:h="8391"[^>]*w:orient="landscape"/u),
  ],
  [
    'PROF-005',
    { paper: 'Letter' },
    (document) =>
      expect(document).toMatch(/<w:pgSz w:w="12240" w:h="15840"[^>]*w:orient="portrait"/u),
  ],
  [
    'PROF-006',
    { paper: 'Letter', orientation: 'landscape' },
    (document) =>
      expect(document).toMatch(/<w:pgSz w:w="15840" w:h="12240"[^>]*w:orient="landscape"/u),
  ],
  [
    'PROF-007',
    { margins: { top: 30, right: 15, bottom: 25, left: 35 } },
    (document) =>
      expect(document).toMatch(
        /<w:pgMar w:top="1701" w:right="850" w:bottom="1417" w:left="1984"/u,
      ),
  ],
  [
    'PROF-008',
    { bodyFont: 'Georgia', headingFont: 'Arial', bodySize: 12, lineSpacing: 1.5 },
    (_document, styles) => {
      expect(styles).toContain('w:ascii="Georgia"');
      expect(styles).toContain('w:ascii="Arial"');
      expect(styles).toContain('<w:sz w:val="24"/>');
      expect(styles).toContain('w:line="360"');
    },
  ],
  [
    'PROF-009',
    { header: 'Roman fictif', footerPageNumbers: true },
    (_document, _styles, header) => {
      expect(header).toContain('Roman fictif');
    },
  ],
  [
    'PROF-010',
    {
      paper: 'Letter',
      orientation: 'landscape',
      margins: { top: 10, right: 10, bottom: 10, left: 10 },
      bodyFont: 'Cambria',
      language: 'en-US',
      header: 'Composite',
      includeAuthor: true,
      author: 'Autrice Fictive',
      title: 'Titre composite',
    },
    (document, styles, header, core) => {
      expect(document).toMatch(/w:orient="landscape"/u);
      expect(styles).toContain('w:val="en-US"');
      expect(header).toContain('Composite');
      expect(core).toContain('Autrice Fictive');
      expect(core).toContain('Titre composite');
    },
  ],
];

describe('Profils documentaires', () => {
  for (const [rule, profile, check] of PROFILES) {
    it(`${rule} : profil appliqué, texte inchangé`, async () => {
      await withBench(async (bench) => {
        const document = nat009();
        const produced = await produce(bench, installNative(bench, document), profile);
        expect(produced.validation.findings).toEqual([]);
        const files = await Promise.all(
          ['word/document.xml', 'word/styles.xml', 'word/header1.xml', 'docProps/core.xml'].map(
            (name) => part(produced.path, name),
          ),
        );
        const [documentXml = '', styles = '', header = '', core = ''] = files;
        check(documentXml, styles, header, core);
        if (profile.footerPageNumbers)
          expect(await part(produced.path, 'word/footer1.xml')).toContain('PAGE');
      });
    });
  }
});
