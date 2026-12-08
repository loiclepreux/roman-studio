/**
 * Familles de corpus fictifs (§ 17), générées de façon déterministe.
 * Tous les textes sont synthétiques ; aucun manuscrit réel.
 */
import type { DocSpec, SBlock, SImage, SPara, SRun, SStyle, STable } from './docxSpec.ts';
import { gif, jpeg, png, svg } from './media.ts';

export function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const WORDS = (
  'le la les un une des du de et en à au dans sur sous vers avec sans pour par entre ville rivière forêt lanterne ' +
  'marée héron brume clocher étoile phare caravane océan sentier jardin cuivre ivoire château pont archipel ' +
  'voyageuse capitaine cartographe horloger libraire messagère sentinelle ' +
  'avançait murmurait regardait traversa attendait découvrit écrivait oubliait espérait chantait ' +
  'lente ancienne brûlante légère sombre dorée fragile éternelle étrange froide ' +
  'déjà toujours jamais encore peut-être soudain longtemps ici là-bas ' +
  'œuvre cœur sœur nœud fête forêt naïve île hôtel çà où été'
).split(' ');

export class Text {
  private readonly next: () => number;

  constructor(seed: number) {
    this.next = random(seed);
  }

  pick<T>(items: readonly T[]): T {
    return items[Math.floor(this.next() * items.length)] as T;
  }

  int(min: number, max: number): number {
    return min + Math.floor(this.next() * (max - min + 1));
  }

  /** Exactement `count` mots, ponctués en phrases. */
  words(count: number): string {
    const out: string[] = [];
    let sentence = 0;
    for (let index = 0; index < count; index += 1) {
      let word = this.pick(WORDS);
      if (sentence === 0) word = word.charAt(0).toUpperCase() + word.slice(1);
      sentence += 1;
      const end = sentence >= this.int(6, 14) || index === count - 1;
      if (end) {
        word += this.pick(['.', '.', '.', '\u202F!', '\u202F?', '…']);
        sentence = 0;
      } else if (this.next() < 0.08) {
        word += ',';
      }
      out.push(word);
    }
    return out.join(' ');
  }

  dialogue(count: number): string {
    return `— « ${this.words(count)} »`;
  }
}

export const HEADING_STYLES: SStyle[] = [
  { id: 'Heading1', name: 'heading 1', type: 'paragraph', outline: 0 },
  { id: 'Heading2', name: 'heading 2', type: 'paragraph', outline: 1 },
  { id: 'Heading3', name: 'heading 3', type: 'paragraph', outline: 2 },
  { id: 'Caption', name: 'caption', type: 'paragraph' },
];

const p = (text: string, extra: Partial<SPara> = {}): SPara => ({
  runs: text === '' ? [] : [{ t: text }],
  ...extra,
});

/** CORPUS-001 : 1 paragraphe, 100 mots. */
export function corpusMinimal(seed = 1): DocSpec {
  return {
    blocks: [p(new Text(seed).words(100))],
    core: { title: 'Document minimal fictif', creator: 'Générateur' },
    app: 'Roman Studio OOXML local',
  };
}

export const UNICODE_FAMILIES: Record<string, string> = {
  accents: 'Élise, Ève, Noël, Zoë, Ôtez, Où, Çà, à â ä é è ê ë î ï ô ö ù û ü ÿ ç',
  ligatures: 'œuvre Œdipe æther Æsope ﬁn ﬂeur',
  guillemets: '« Bonjour » “quoted” ‹ x ›',
  apostrophes: "l’éclat l'ombre aujourd’hui ‘simple’",
  dashes: 'tiret – demi — cadratin ‑ insécable',
  ellipsis: 'Attendez… vraiment ?',
  spaces: 'a b c d ; ! espaces fines',
  supplementary: '𝄞 𝔄𝔅 😀 𐐷',
  combining: 'é ä ñ ô',
  emoji: '👩‍👩‍👧 🏳️‍🌈 👍🏽',
  bidi: 'שלום עולם · مرحبا بالعالم · mixte עברית et français',
  symbols: '€ £ ¥ © ® ™ ° ± × ÷ ¹ ² ³ ½ ‰ § ¶ † ‡',
};

/** CORPUS-002 : 50 paragraphes, 2 000 mots, 12 familles de caractères. */
export function corpusUnicode(seed = 2): DocSpec {
  const text = new Text(seed);
  const families = Object.values(UNICODE_FAMILIES);
  const blocks: SBlock[] = [];
  for (let index = 0; index < 50; index += 1) {
    const family = families[index % families.length] ?? '';
    const words = 40 - family.split(' ').length;
    blocks.push(p(`${text.words(Math.max(5, words))} ${family}`));
  }
  return { blocks, core: { title: 'Texte français et Unicode', language: 'fr-FR' } };
}

/** CORPUS-003 : 10 chapitres, 50 scènes, 500 paragraphes, 20 000 mots, 3 niveaux de titres. */
export function corpusStructured(
  seed = 3,
  chapters = 10,
  scenesPerChapter = 5,
  paragraphsPerScene = 9,
  wordsPerParagraph = 40,
): DocSpec {
  const text = new Text(seed);
  const blocks: SBlock[] = [];
  for (let chapter = 1; chapter <= chapters; chapter += 1) {
    blocks.push(
      p(`Chapitre ${String(chapter)} — ${text.words(3).replace(/[.!?…]$/u, '')}`, {
        style: 'Heading1',
      }),
    );
    for (let scene = 1; scene <= scenesPerChapter; scene += 1) {
      if (scene > 1) blocks.push(p('* * *', { align: 'center' }));
      if (scene === 1)
        blocks.push(p(`Partie ${String(chapter)}.${String(scene)}`, { style: 'Heading2' }));
      if (scene === 3) blocks.push(p(`Interlude ${String(chapter)}`, { style: 'Heading3' }));
      for (let index = 0; index < paragraphsPerScene; index += 1) {
        blocks.push(
          index % 4 === 3
            ? p(text.dialogue(wordsPerParagraph - 2))
            : p(text.words(wordsPerParagraph)),
        );
      }
    }
  }
  return { blocks, styles: HEADING_STYLES, core: { title: 'Manuscrit structuré fictif' } };
}

/** CORPUS-004 : typographie (12 styles de paragraphes, 8 de caractères, 6 polices, 10 tailles). */
export function corpusTypography(seed = 4): DocSpec {
  const text = new Text(seed);
  const fonts = ['Garamond', 'Georgia', 'Times New Roman', 'Arial', 'Courier New', 'Verdana'];
  const sizes = [16, 18, 20, 22, 24, 26, 28, 32, 36, 40];
  const paragraphStyles: SStyle[] = Array.from({ length: 12 }, (_, index) => ({
    id: `Para${String(index + 1)}`,
    name: `Style roman ${String(index + 1)}`,
    type: 'paragraph' as const,
    custom: true,
    fmt:
      index % 3 === 0
        ? { i: true }
        : index % 3 === 1
          ? { font: fonts[index % fonts.length] ?? 'Arial' }
          : {},
    align: ['left', 'center', 'right', 'both'][index % 4] ?? 'left',
  }));
  const characterFmts = [
    { b: true },
    { i: true },
    { u: true },
    { s: true },
    { sup: true },
    { sub: true },
    { hl: 'yellow' },
    { b: true, i: true },
  ];
  const characterStyles: SStyle[] = characterFmts.map((fmt, index) => ({
    id: `Car${String(index + 1)}`,
    name: `Caractère ${String(index + 1)}`,
    type: 'character' as const,
    custom: true,
    fmt,
  }));
  const blocks: SBlock[] = [];
  for (let index = 0; index < 100; index += 1) {
    const runs: SRun[] = [
      { t: `${text.words(15)} ` },
      { t: `${text.words(5)} `, rStyle: `Car${String((index % 8) + 1)}` },
      {
        t: `${text.words(10)} `,
        ...characterFmts[(index + 3) % 8],
        font: fonts[index % 6] ?? 'Arial',
        size: sizes[index % 10] ?? 24,
        color: index % 5 === 0 ? 'AA3300' : undefined,
      } as SRun,
      { t: text.words(10) },
    ];
    blocks.push({
      style: `Para${String((index % 12) + 1)}`,
      runs,
      indLeft: index % 7 === 0 ? 720 : undefined,
      spacing: index % 9 === 0 ? { before: 120, after: 240, line: 360 } : undefined,
    } as SPara);
  }
  return { blocks, styles: [...paragraphStyles, ...characterStyles] };
}

/** CORPUS-005 : 10 listes à puces, 10 numérotées, 10 imbriquées, 300 éléments, profondeur 5. */
export function corpusLists(seed = 5): DocSpec {
  const text = new Text(seed);
  const blocks: SBlock[] = [];
  const numbering: DocSpec['numbering'] = [];
  let id = 0;
  const add = (kind: 'bullet' | 'decimal' | 'nested', items: number): void => {
    id += 1;
    const levels = Array.from({ length: 5 }, (_, level) => ({
      fmt:
        kind === 'bullet'
          ? 'bullet'
          : kind === 'nested' && level % 2 === 1
            ? 'lowerLetter'
            : 'decimal',
      start: kind === 'decimal' && id % 4 === 0 ? 3 : 1,
    }));
    numbering.push({ id, abstract: id, levels });
    blocks.push(p(`Liste ${String(id)} : ${text.words(6)}`));
    for (let item = 0; item < items; item += 1) {
      const lvl = kind === 'nested' ? ([0, 1, 2, 3, 4, 3, 2, 1, 0, 1][item % 10] ?? 0) : 0;
      blocks.push(p(text.words(8), { num: { id, lvl } }));
    }
  };
  for (let index = 0; index < 10; index += 1) add('bullet', 10);
  for (let index = 0; index < 10; index += 1) add('decimal', 10);
  for (let index = 0; index < 10; index += 1) add('nested', 10);
  // Reprise de numérotation : même modèle, nouvelle instance (startOverride).
  id += 1;
  numbering.push({ id, abstract: 11, levels: [{ fmt: 'decimal' }], restart: 1 });
  blocks.push(p('Reprise de numérotation'));
  blocks.push(p(text.words(5), { num: { id, lvl: 0 } }));
  return { blocks, numbering };
}

function simpleTable(text: Text, rows: number, columns: number): STable {
  return {
    table: true,
    grid: columns,
    style: 'TableGrid',
    rows: Array.from({ length: rows }, () => ({
      cells: Array.from({ length: columns }, () => ({ content: [p(text.words(3))] })),
    })),
  };
}

/** CORPUS-006 : 10 tableaux simples, 5 fusionnés, 5 imbriqués, 500 cellules physiques. */
export function corpusTables(seed = 6): DocSpec {
  const text = new Text(seed);
  const blocks: SBlock[] = [];
  for (let index = 0; index < 10; index += 1) {
    blocks.push(p(`Tableau simple ${String(index + 1)}`));
    blocks.push(simpleTable(text, 5, 6));
  }
  for (let index = 0; index < 5; index += 1) {
    blocks.push(p(`Tableau fusionné ${String(index + 1)}`));
    const table = simpleTable(text, 6, 6);
    const first = table.rows[0];
    if (first) first.cells = [{ content: [p(text.words(2))], span: 2 }, ...first.cells.slice(2)];
    table.rows.forEach((row, rowIndex) => {
      const cell = row.cells.at(-1);
      if (cell && rowIndex > 0) {
        cell.vmerge = rowIndex === 1 ? 'restart' : 'continue';
        if (rowIndex > 1) cell.content = [];
      }
    });
    blocks.push(table);
  }
  for (let index = 0; index < 5; index += 1) {
    blocks.push(p(`Tableau imbriqué ${String(index + 1)}`));
    const outer = simpleTable(text, 4, 4);
    const inner = simpleTable(text, 2, 2);
    const host = outer.rows[1]?.cells[1];
    if (host) host.content = [p(text.words(2)), inner];
    blocks.push(outer);
  }
  return { blocks, styles: [{ id: 'TableGrid', name: 'Table Grid', type: 'table' }] };
}

/** CORPUS-007 : 10 PNG, 10 JPEG, 5 GIF, 5 SVG (repli PNG), 20 légendes, 30 textes alternatifs. */
export function corpusImages(seed = 7): DocSpec {
  const text = new Text(seed);
  const images: SImage[] = [];
  const blocks: SBlock[] = [];
  const add = (image: SImage, caption: boolean): void => {
    images.push(image);
    blocks.push(p(text.words(8)));
    blocks.push({ runs: [{ image: images.length - 1 }], align: 'center' });
    if (caption)
      blocks.push(p(`Figure ${String(images.length)} — ${text.words(4)}`, { style: 'Caption' }));
  };
  for (let index = 0; index < 10; index += 1)
    add(
      {
        part: `word/media/image${String(images.length + 1)}.png`,
        bytes: png(10 + index, 8 + index, seed + index),
        alt: `Illustration fictive ${String(index + 1)}`,
        title: `PNG ${String(index + 1)}`,
      },
      index < 8,
    );
  for (let index = 0; index < 10; index += 1)
    add(
      {
        part: `word/media/image${String(images.length + 1)}.jpeg`,
        bytes: jpeg(320 + index, 200 + index, seed + index),
        alt: `Photographie fictive ${String(index + 1)}`,
      },
      index < 6,
    );
  for (let index = 0; index < 5; index += 1)
    add(
      {
        part: `word/media/image${String(images.length + 1)}.gif`,
        bytes: gif(16 + index, 16 + index, seed + index),
        alt: `Animation fictive ${String(index + 1)}`,
      },
      index < 3,
    );
  for (let index = 0; index < 5; index += 1) {
    add(
      {
        part: `word/media/image${String(images.length + 1)}.png`,
        bytes: png(24, 24, 100 + index),
        svgPart: `word/media/image${String(images.length + 1)}.svg`,
        svgBytes: svg(24 + index, 24),
        alt: `Vecteur fictif ${String(index + 1)}`,
      },
      index < 3,
    );
  }
  return { blocks, images, styles: HEADING_STYLES };
}

/** CORPUS-008 : 30 notes de bas de page, 20 de fin, 30 commentaires, 5 auteurs, 20 signets, 20 références. */
export function corpusNotes(seed = 8): DocSpec {
  const text = new Text(seed);
  const authors = ['Auteur Alpha', 'Auteur Bêta', 'Auteur Gamma', 'Auteur Delta', 'Auteur Epsilon'];
  const blocks: SBlock[] = [];
  const footnotes: DocSpec['footnotes'] = [];
  const endnotes: DocSpec['endnotes'] = [];
  const comments: DocSpec['comments'] = [];
  for (let index = 1; index <= 30; index += 1) {
    footnotes.push({ id: index, paras: [p(text.words(12))] });
    comments.push({
      id: index,
      author: authors[index % 5] ?? 'Auteur',
      initials: `A${String(index % 5)}`,
      paras: [p(text.words(7))],
    });
    const runs: SRun[] = [
      { commentStart: index },
      { t: `${text.words(10)} ` },
      { commentEnd: index },
      { commentRef: index },
      { note: 'foot', id: index },
      { t: ` ${text.words(6)}` },
    ];
    if (index <= 20) {
      endnotes.push({ id: index, paras: [p(text.words(9))] });
      runs.push(
        { note: 'end', id: index },
        { bookmark: `signet_${String(index)}`, id: 500 + index },
      );
    }
    blocks.push({ runs });
  }
  for (let index = 1; index <= 20; index += 1) {
    blocks.push({
      runs: [
        { t: 'Voir ' },
        index % 2 === 0
          ? {
              field: ` REF signet_${String(index)} \\h `,
              result: [{ t: `renvoi ${String(index)}` }],
            }
          : {
              link: `signet_${String(index)}`,
              external: false,
              runs: [{ t: `lien interne ${String(index)}` }],
            },
        { t: '.' },
      ],
    });
  }
  return { blocks, footnotes, endnotes, comments };
}

/** CORPUS-009 : 10 sections, 5 en-têtes, 5 pieds, 20 sauts de page, 30 champs, 20 liens, 1 table des matières. */
export function corpusAdvanced(seed = 9): DocSpec {
  const text = new Text(seed);
  const blocks: SBlock[] = [
    {
      sdt: [
        p('Sommaire', { style: 'Heading1' }),
        ...Array.from({ length: 5 }, (_, index) =>
          p(`Chapitre ${String(index + 1)}\t${String(index * 3 + 1)}`),
        ),
      ],
      toc: true,
    },
  ];
  for (let section = 1; section <= 10; section += 1) {
    blocks.push(p(`Section ${String(section)}`, { style: 'Heading1' }));
    for (let index = 0; index < 3; index += 1) {
      const runs: SRun[] = [{ t: `${text.words(8)} ` }];
      const fieldIndex = (section - 1) * 3 + index;
      runs.push(
        fieldIndex % 3 === 0
          ? { field: ' DATE \\@ "dd/MM/yyyy" ', result: [{ t: '01/01/2026' }] }
          : fieldIndex % 3 === 1
            ? { field: ' AUTHOR ', result: [{ t: 'Auteur fictif' }], simple: true }
            : { field: ' NUMPAGES ', result: [{ t: '42' }] },
      );
      if (index < 2)
        runs.push(
          { t: ' ' },
          {
            link: `https://exemple.invalid/page-${String(section)}-${String(index)}`,
            external: true,
            runs: [{ t: `lien ${String(section)}.${String(index)}` }],
          },
        );
      if (index >= 1) runs.push({ page: true }, { t: text.words(4) });
      blocks.push({ runs });
    }
    blocks.push(
      p(
        text.words(10),
        section < 10
          ? {
              section:
                section % 3 === 0 ? 'continuous' : section % 3 === 1 ? 'nextPage' : 'oddPage',
            }
          : {},
      ),
    );
  }
  blocks.push(p(text.words(6), { pageBreakBefore: true }));
  const header = (index: number): { type: string; paras: SPara[] } => ({
    type: ['default', 'first', 'even', 'default', 'first'][index] ?? 'default',
    paras: [
      { runs: [{ t: `En-tête ${String(index + 1)} ` }, { field: ' PAGE ', result: [{ t: '1' }] }] },
    ],
  });
  return {
    blocks,
    styles: HEADING_STYLES,
    headers: Array.from({ length: 5 }, (_, index) => header(index)),
    footers: Array.from({ length: 5 }, (_, index) => ({
      type: ['default', 'first', 'even', 'default', 'first'][index] ?? 'default',
      paras: [
        {
          runs: [
            { t: `Pied ${String(index + 1)} — page ` },
            { field: ' PAGE ', result: [{ t: '1' }] },
          ],
        },
      ],
    })),
  };
}

/** CORPUS-010 : roman fictif complet (100 000 mots, 40 chapitres, 200 scènes…). */
export function corpusNovel(seed = 10, scale = 1): DocSpec {
  const text = new Text(seed);
  const chapters = Math.max(2, Math.round(40 * scale));
  const paragraphs = Math.round(5000 * scale);
  const perChapter = Math.ceil(paragraphs / chapters);
  const words = Math.max(8, Math.round(100_000 / 5000));
  const styles: SStyle[] = [
    ...HEADING_STYLES,
    ...Array.from({ length: 26 }, (_, index) => ({
      id: `Roman${String(index)}`,
      name: `Roman ${String(index)}`,
      type: 'paragraph' as const,
      custom: true,
      fmt: index % 2 ? { i: true } : {},
    })),
  ];
  const images: SImage[] = [];
  const footnotes: DocSpec['footnotes'] = [];
  const comments: DocSpec['comments'] = [];
  const blocks: SBlock[] = [];
  const target = {
    images: Math.round(50 * scale),
    tables: Math.round(20 * scale),
    notes: Math.round(100 * scale),
    comments: Math.round(50 * scale),
    sections: Math.round(10 * scale),
  };
  let produced = { images: 0, tables: 0, notes: 0, comments: 0, sections: 0 };
  for (let chapter = 1; chapter <= chapters; chapter += 1) {
    blocks.push(p(`Chapitre ${String(chapter)}`, { style: 'Heading1' }));
    for (let index = 0; index < perChapter; index += 1) {
      if (index > 0 && index % Math.ceil(perChapter / 5) === 0) {
        blocks.push(p('* * *', { align: 'center' }));
        continue;
      }
      const runs: SRun[] = [{ t: index % 5 === 0 ? text.dialogue(words - 2) : text.words(words) }];
      const slot = (chapter - 1) * perChapter + index;
      if (produced.notes < target.notes && slot % 40 === 5) {
        produced = { ...produced, notes: produced.notes + 1 };
        footnotes.push({ id: produced.notes, paras: [p(text.words(10))] });
        runs.push({ note: 'foot', id: produced.notes });
      }
      if (produced.comments < target.comments && slot % 80 === 11) {
        produced = { ...produced, comments: produced.comments + 1 };
        comments.push({
          id: produced.comments,
          author: `Relecteur ${String(produced.comments % 3)}`,
          paras: [p(text.words(6))],
        });
        runs.unshift({ commentStart: produced.comments });
        runs.push({ commentEnd: produced.comments }, { commentRef: produced.comments });
      }
      blocks.push({
        runs,
        style: slot % 11 === 0 ? `Roman${String(slot % 26)}` : undefined,
      } as SPara);
      if (produced.images < target.images && slot % 80 === 50) {
        produced = { ...produced, images: produced.images + 1 };
        images.push({
          part: `word/media/image${String(produced.images)}.png`,
          bytes: png(12, 12, produced.images),
          alt: `Carte ${String(produced.images)}`,
        });
        blocks.push({ runs: [{ image: produced.images - 1 }] });
      }
      if (produced.tables < target.tables && slot % 200 === 120) {
        produced = { ...produced, tables: produced.tables + 1 };
        blocks.push(simpleTable(text, 3, 3));
      }
    }
    if (
      produced.sections < target.sections &&
      chapter % Math.max(1, Math.floor(chapters / target.sections)) === 0 &&
      chapter < chapters
    ) {
      produced = { ...produced, sections: produced.sections + 1 };
      const last = blocks.at(-1);
      if (last && !('table' in last) && !('sdt' in last)) last.section = 'nextPage';
    }
  }
  return {
    blocks,
    styles,
    images,
    footnotes,
    comments,
    core: { title: 'Roman fictif complet', creator: 'Générateur Roman Studio' },
  };
}

/** CORPUS-026 : manuscrit de N mots (performance progressive). */
export function corpusOfWords(words: number, seed = 26): DocSpec {
  const paragraphs = Math.max(1, Math.round(words / 40));
  const chapters = Math.max(1, Math.round(paragraphs / 100));
  return corpusStructured(
    seed,
    chapters,
    5,
    Math.max(1, Math.round(paragraphs / chapters / 5)),
    Math.round(words / paragraphs),
  );
}

/** Les dix documents de référence (§ 17.14). */
export const REFERENCE_DOCUMENTS: Record<string, () => DocSpec> = {
  'CORPUS-001': () => corpusMinimal(),
  'CORPUS-002': () => corpusUnicode(),
  'CORPUS-003': () => corpusStructured(),
  'CORPUS-004': () => corpusTypography(),
  'CORPUS-005': () => corpusLists(),
  'CORPUS-006': () => corpusTables(),
  'CORPUS-007': () => corpusImages(),
  'CORPUS-008': () => corpusNotes(),
  'CORPUS-009': () => corpusAdvanced(),
  'CORPUS-010': () => corpusNovel(),
};
