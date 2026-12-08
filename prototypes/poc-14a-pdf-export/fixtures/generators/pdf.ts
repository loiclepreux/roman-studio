/**
 * Corpus POC-14A (§ 17.3) : manuscrits fictifs NAT-001 à NAT-010 et
 * outils de construction des variantes.
 *
 * Réutilise le constructeur RS-DOC natif de POC-01B (blocs, annexe,
 * oracle). Les images PNG et JPEG sont ici réellement décodables
 * (pixels dessinés puis encodés) : le moteur PDF les incorpore et le
 * validateur les compte. Tous les textes sont synthétiques.
 */
import { createHash } from 'node:crypto';

import { createCanvas } from '@napi-rs/canvas';

import { UNICODE_FAMILIES } from '../../../poc-01a-docx-import/fixtures/generators/corpus.ts';
import { manifestDigest } from '../../../poc-01b-docx-export/src/source.ts';
import {
  canonicalJson,
  createRsBlock,
  type BlockNode,
} from '../../../poc-03a-sqlite/src/domain/rsBlock.ts';
import {
  NativeBuilder,
  type NativeDocument,
} from '../../../poc-01b-docx-export/fixtures/generators/native.ts';

export { NativeBuilder, type NativeDocument };

const sha = (bytes: Buffer): string => createHash('sha256').update(bytes).digest('hex');

/** Image décodable, déterministe (dégradé et motif dépendant de la graine). */
export function picture(
  format: 'png' | 'jpeg',
  width: number,
  height: number,
  seed: number,
  options: { transparent?: boolean } = {},
): Buffer {
  const canvas = createCanvas(width, height);
  const context = canvas.getContext('2d');
  if (!options.transparent) {
    const gradient = context.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, `hsl(${String((seed * 47) % 360)}, 60%, 70%)`);
    gradient.addColorStop(1, `hsl(${String((seed * 47 + 120) % 360)}, 60%, 40%)`);
    context.fillStyle = gradient;
    context.fillRect(0, 0, width, height);
  }
  context.fillStyle = options.transparent ? 'rgba(20, 60, 160, 0.6)' : 'rgba(255, 255, 255, 0.8)';
  const size = Math.max(1, Math.min(width, height) / 3);
  context.fillRect(
    (seed * 13) % Math.max(1, width - size),
    (seed * 7) % Math.max(1, height - size),
    size,
    size,
  );
  return format === 'png' ? canvas.encodeSync('png') : canvas.encodeSync('jpeg', 85);
}

/**
 * Remplace les octets des images PNG et JPEG du document par des images
 * décodables de mêmes dimensions ; empreintes et tailles mises à jour
 * dans l'annexe, les ressources et l'oracle.
 */
export function withRealImages(
  document: NativeDocument,
  transparent: readonly number[] = [],
): NativeDocument {
  const images = document.source.annex?.images ?? [];
  images.forEach((entry, index) => {
    const image = entry as unknown as {
      format: string;
      assetId?: string;
      width?: number;
      height?: number;
      sha256: string;
      size: number;
    };
    const format = image.format;
    if (format !== 'png' && format !== 'jpeg') return;
    const resource = document.source.resources?.find((entry) => entry.id === image.assetId);
    const file = resource
      ? document.files.find((entry) => entry.path === resource.path)
      : undefined;
    if (!resource || !file) return;
    const bytes = picture(format, image.width ?? 16, image.height ?? 16, index + 1, {
      transparent: transparent.includes(index),
    });
    const previous = file.bytes;
    file.bytes = bytes;
    const digest = sha(bytes);
    image.sha256 = digest;
    image.size = bytes.length;
    resource.sha256 = digest;
    resource.size = bytes.length;
    const position = document.oracle.images.indexOf(sha(previous));
    if (position >= 0) document.oracle.images[position] = digest;
  });
  return document;
}

/** Paragraphes de `perParagraph` mots jusqu'à `words` mots. */
export function prose(builder: NativeBuilder, words: number, perParagraph: number): string[] {
  const ids: string[] = [];
  let remaining = words;
  while (remaining > 0) {
    const count = Math.min(perParagraph, remaining);
    ids.push(builder.paragraph(builder.text.words(count)));
    remaining -= count;
  }
  return ids;
}

/** Document d'une seule scène construit par `fill` (variantes). */
export function single(
  id: string,
  fill: (builder: NativeBuilder) => void,
  options: { seed?: number; title?: string; chapter?: string } = {},
): NativeDocument {
  const builder = new NativeBuilder(options.seed ?? 401, options.title ?? 'Variante fictive');
  builder.chapter(options.chapter ?? 'Chapitre premier');
  fill(builder);
  return withRealImages(builder.build(id));
}

// ─── NAT-001 à NAT-010 (définitions POC-14A) ─────────────────────────────

export function nat001(seed = 1401): NativeDocument {
  const builder = new NativeBuilder(seed, 'Le phare fictif');
  builder.chapter('Chapitre unique');
  builder.paragraph(builder.text.words(98));
  return builder.build('NAT-001');
}

export function nat002(seed = 1402): NativeDocument {
  const builder = new NativeBuilder(seed, 'Nouvelle courte');
  builder.chapter('Premier');
  prose(builder, 496, 62);
  builder.chapter('Second');
  prose(builder, 496, 62);
  return builder.build('NAT-002');
}

const SPEAKERS = ['dit Lise', 'répondit Marc', 'murmura Anaïs', 'lança Hugo'];

export function nat003(seed = 1403): NativeDocument {
  const builder = new NativeBuilder(seed, 'Conversations fictives');
  for (let chapter = 1; chapter <= 5; chapter += 1) {
    builder.chapter(`Chapitre ${String(chapter)}`);
    for (let line = 0; line < 30; line += 1) {
      const speaker = SPEAKERS[line % SPEAKERS.length] ?? '';
      const text = builder.text.words(10);
      builder.paragraph(
        line % 3 === 2
          ? `« ${text} », ${speaker}.`
          : line % 3 === 1
            ? `– ${text}`
            : `— ${text}, ${speaker}.`,
      );
    }
    prose(builder, 158, 53);
  }
  return builder.build('NAT-003');
}

export function nat004(seed = 1404): NativeDocument {
  const builder = new NativeBuilder(seed, 'Épreuves typographiques');
  const families = Object.values(UNICODE_FAMILIES);
  const aligns = ['left', 'center', 'right', 'justify'] as const;
  for (let chapter = 1; chapter <= 4; chapter += 1) {
    builder.chapter(`Typographie ${String(chapter)}`);
    for (let index = 0; index < 30; index += 1) {
      const family = families[(chapter * 30 + index) % families.length] ?? '';
      builder.paragraph(
        [
          `${builder.text.words(16)} `,
          { text: builder.text.words(3), marks: [{ type: 'bold' }] },
          ' ',
          { text: builder.text.words(3), marks: [{ type: 'italic' }] },
          ' ',
          { text: builder.text.words(2), marks: [{ type: 'underline' }] },
          ' ',
          { text: builder.text.words(2), marks: [{ type: 'strike' }] },
          ` ${builder.text.words(10)}\u00A0: ${family}`,
        ],
        { textAlign: aligns[index % aligns.length] ?? 'left' },
      );
    }
  }
  return builder.build('NAT-004');
}

export function nat005(seed = 1405): NativeDocument {
  const builder = new NativeBuilder(seed, 'Carnet illustré');
  const shapes = [
    [120, 80],
    [60, 90],
    [70, 70],
    [400, 60],
    [40, 300],
  ] as const;
  for (let chapter = 1; chapter <= 10; chapter += 1) {
    builder.chapter(`Planche ${String(chapter)}`);
    const ids = prose(builder, 990, 55);
    for (let figure = 0; figure < 2; figure += 1) {
      const anchor = ids[figure * 8] ?? ids[0] ?? '';
      const [width, height] = shapes[(chapter + figure) % shapes.length] ?? [60, 40];
      builder.image(
        anchor,
        0,
        (chapter + figure) % 2 === 0 ? 'png' : 'jpeg',
        width,
        height,
        `Figure ${String(chapter)}.${String(figure + 1)}`,
      );
    }
  }
  return withRealImages(builder.build('NAT-005'), [0]);
}

export function nat006(seed = 1406): NativeDocument {
  const builder = new NativeBuilder(seed, 'Listes et tableaux');
  const words = (count: number): string => builder.text.words(count);
  for (let chapter = 1; chapter <= 10; chapter += 1) {
    builder.chapter(`Inventaire ${String(chapter)}`);
    prose(builder, 600, 60);
    builder.list(chapter % 2 === 0, [
      { text: words(8), level: 0 },
      { text: words(8), level: 1 },
      { text: words(8), level: 2 },
      { text: words(8), level: 0 },
    ]);
    builder.table([
      [{ paragraphs: [words(4)] }, { paragraphs: [words(4)] }, { paragraphs: [words(4)] }],
      [{ paragraphs: [words(20)] }, { paragraphs: [] }, { paragraphs: [words(6), words(6)] }],
      [{ paragraphs: [words(4)] }, { paragraphs: [words(4)] }, { paragraphs: [words(4)] }],
    ]);
    prose(builder, 310, 62);
  }
  return builder.build('NAT-006');
}

export function nat007(seed = 1407): NativeDocument {
  const builder = new NativeBuilder(seed, 'Chapitres et scènes');
  for (let chapter = 1; chapter <= 20; chapter += 1) {
    builder.chapter(`Chapitre ${String(chapter)}`);
    for (let scene = 1; scene <= 4; scene += 1) {
      if (scene > 1) builder.newScene();
      if (scene === 2) builder.heading(2, `Interlude ${String(chapter)}`);
      prose(builder, scene === 2 ? 247 : 249, 50);
    }
  }
  return builder.build('NAT-007');
}

function novel(
  id: string,
  seed: number,
  title: string,
  chapters: number,
  words: number,
  scenes: number,
): NativeDocument {
  const builder = new NativeBuilder(seed, title);
  const perScene = Math.round(words / chapters / scenes) - 2;
  for (let chapter = 1; chapter <= chapters; chapter += 1) {
    builder.chapter(`Chapitre ${String(chapter)}`);
    for (let scene = 1; scene <= scenes; scene += 1) {
      if (scene > 1) builder.newScene();
      prose(builder, perScene, 60);
    }
  }
  return builder.build(id);
}

export const nat008 = (seed = 1408): NativeDocument =>
  novel('NAT-008', seed, 'Roman court fictif', 25, 50000, 4);
export const nat009 = (seed = 1409): NativeDocument =>
  novel('NAT-009', seed, 'Roman standard fictif', 40, 100000, 3);

export function nat010(seed = 1410): NativeDocument {
  const builder = new NativeBuilder(seed, 'Roman composite volumineux');
  const families = Object.values(UNICODE_FAMILIES);
  let figures = 0;
  for (let chapter = 1; chapter <= 50; chapter += 1) {
    builder.chapter(`Chapitre ${String(chapter)}`);
    for (let scene = 1; scene <= 5; scene += 1) {
      if (scene > 1) builder.newScene();
      const ids = prose(builder, 996, 66);
      const first = ids[0] ?? '';
      if (scene === 1) {
        builder.note('footnote', first, 0, builder.text.words(6));
        builder.comment(first, 0, 5, 'Relectrice A', builder.text.words(4));
        builder.paragraph(`${builder.text.words(8)} ${families[chapter % families.length] ?? ''}`);
      }
      if (scene === 3) {
        builder.image(
          first,
          0,
          figures % 2 === 0 ? 'png' : 'jpeg',
          90,
          60,
          `Figure ${String(figures + 1)}`,
        );
        figures += 1;
      }
    }
    if (chapter % 5 === 0)
      builder.table([
        [{ paragraphs: [builder.text.words(3)] }, { paragraphs: [builder.text.words(3)] }],
        [{ paragraphs: [builder.text.words(3)] }, { paragraphs: [builder.text.words(3)] }],
      ]);
    if (chapter % 10 === 0)
      builder.list(false, [
        { text: builder.text.words(4), level: 0 },
        { text: builder.text.words(4), level: 1 },
      ]);
  }
  return withRealImages(builder.build('NAT-010'));
}

export const PDF_NATIVE_DOCUMENTS: Record<string, () => NativeDocument> = {
  'NAT-001': nat001,
  'NAT-002': nat002,
  'NAT-003': nat003,
  'NAT-004': nat004,
  'NAT-005': nat005,
  'NAT-006': nat006,
  'NAT-007': nat007,
  'NAT-008': nat008,
  'NAT-009': nat009,
  'NAT-010': nat010,
};

/** Cibles de mots du protocole (§ 17.3). */
export const NAT_TARGETS: Record<string, number> = {
  'NAT-001': 100,
  'NAT-002': 1000,
  'NAT-003': 2500,
  'NAT-004': 5000,
  'NAT-005': 10000,
  'NAT-006': 10000,
  'NAT-007': 20000,
  'NAT-008': 50000,
  'NAT-009': 100000,
  'NAT-010': 250000,
};

/**
 * Applique des marques au premier bloc dont le texte vaut `text`
 * (cellules de tableau, que le constructeur produit sans marques) ;
 * empreinte du bloc et manifeste recalculés.
 */
export function restyle(
  document: NativeDocument,
  text: string,
  marks: { type: 'bold' | 'italic' | 'underline' | 'strike' }[],
): NativeDocument {
  const entry = document.source.blocks.find((block) => {
    const content = (block.block as { node: { content?: { type: string; text?: string }[] } }).node
      .content;
    return content?.length === 1 && content[0]?.text === text;
  });
  if (!entry) throw new Error('bloc introuvable');
  const node = structuredClone((entry.block as { node: unknown }).node) as {
    content: { type: string; text: string; marks?: unknown[] }[];
  };
  (node.content[0] as { marks?: unknown[] }).marks = marks;
  entry.block = createRsBlock(entry.id, node as unknown as BlockNode);
  entry.hash = sha(Buffer.from(canonicalJson(entry.block)));
  document.source.manifest = {
    blockCount: document.source.blocks.length,
    sha256: manifestDigest(document.source.blocks),
  };
  return document;
}

/**
 * Remplace les octets de l'illustration `index` (ressource déclarée
 * cohérente : empreinte et taille recalculées), avec chemin et type MIME
 * éventuellement modifiés (extension trompeuse).
 */
export function replaceImage(
  document: NativeDocument,
  index: number,
  bytes: Buffer,
  options: { extension?: string; mime?: string } = {},
): NativeDocument {
  const image = (document.source.annex?.images ?? [])[index] as unknown as
    { assetId?: string; sha256: string; size: number } | undefined;
  const resource = document.source.resources?.find((entry) => entry.id === image?.assetId);
  const file = resource ? document.files.find((entry) => entry.path === resource.path) : undefined;
  if (!image || !resource || !file) throw new Error('illustration introuvable');
  const digest = sha(bytes);
  file.bytes = bytes;
  if (options.extension) {
    const path = resource.path.replace(/\.[a-z]+$/u, `.${options.extension}`);
    file.path = path;
    resource.path = path;
  }
  if (options.mime) resource.mime = options.mime;
  image.sha256 = digest;
  image.size = bytes.length;
  resource.sha256 = digest;
  resource.size = bytes.length;
  return document;
}

/**
 * Seule entrée des scripts du prototype : un identifiant NAT-001 à
 * NAT-010. Tout chemin de fichier ou identifiant inconnu est refusé :
 * aucun manuscrit réel ne peut être exporté par les essais (CONF-015).
 */
export function corpus(id: string): NativeDocument {
  const make = PDF_NATIVE_DOCUMENTS[id];
  if (!make)
    throw new Error(
      `Corpus refusé : seuls les manuscrits fictifs NAT-001 à NAT-010 sont autorisés (reçu ${JSON.stringify(id.slice(0, 40))}).`,
    );
  return make();
}
