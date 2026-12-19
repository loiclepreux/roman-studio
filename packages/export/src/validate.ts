/**
 * Validation indépendante d'un document exporté (L09.01, repris du
 * POC-01B ; REQ-FUN-064.01, 064.04).
 *
 * Le document produit est relu par l'importateur de l'application
 * (@roman-studio/import, L07), dans son processus isolé : un lecteur
 * écrit séparément du générateur. On compare ensuite, dans l'ordre :
 * - chaque titre de chapitre et de scène, et chaque texte non vide
 *   (paragraphes, titres, listes, cases de tableau, légendes, notes) ;
 * - les séparateurs de scène ;
 * - les images (empreinte et texte alternatif), tableaux et notes.
 * Puis l'enveloppe du fichier : aucune macro, aucun objet intégré, aucune
 * relation externe, aucun auteur ni « modifié par ».
 *
 * Les écarts sont rendus sous forme de codes, jamais avec le texte.
 */
import yauzl from 'yauzl';

import { blockPlainText, type BlockNode } from '@roman-studio/shared';
import type { ManuscriptState } from '@roman-studio/writing';

import { DEFAULT_STYLE, EXPORT_MAX_BYTES, type ExportStyle } from './config.ts';
import { exportPlan } from './plan.ts';

/** Vue minimale d'un manuscrit relu par l'importateur. */
export interface ReadManuscript {
  readonly chapters: readonly {
    readonly title: string;
    readonly scenes: readonly {
      readonly title: string;
      readonly blocks: readonly { readonly node: unknown }[];
    }[];
  }[];
}

/** Vue minimale du rapport de l'importateur. */
export interface ReadReport {
  readonly excluded: readonly { readonly kind: string }[];
  readonly textChecks: readonly { readonly equal: boolean }[];
  readonly activationAllowed: boolean;
}

const SCENE_BREAK = '\u0000scène';

interface Outline {
  readonly tokens: string[];
  readonly images: string[];
  tables: number;
}

const paragraphText = (content: unknown): string =>
  blockPlainText({ type: 'paragraph', ...(content === undefined ? {} : { content }) } as BlockNode);

/** Textes d'un bloc, dans l'ordre ; vides exclus. */
function blockTokens(node: BlockNode, outline: Outline): void {
  const push = (text: string) => {
    if (text !== '') {
      outline.tokens.push(text);
    }
  };

  switch (node.type) {
    case 'paragraph':
    case 'heading':
      push(blockPlainText(node));
      return;
    case 'blockquote':
      for (const paragraph of node.content) push(paragraphText(paragraph.content));
      return;
    case 'bulletList':
    case 'orderedList':
      for (const item of node.content) {
        for (const paragraph of item.content) push(paragraphText(paragraph.content));
      }
      return;
    case 'table':
      outline.tables += 1;
      for (const row of node.content) {
        for (const cell of row.content) {
          push(
            cell.content
              .map((paragraph) => paragraphText(paragraph.content))
              .filter((text) => text !== '')
              .join('\n'),
          );
        }
      }
      return;
    case 'image':
      outline.images.push(`${node.attrs.asset} ${node.attrs.alt}`);
      push(node.attrs.caption ?? '');
      return;
    case 'sceneBreak':
      outline.tokens.push(SCENE_BREAK);
      return;
    case 'pageBreak':
      // Sauts de page : présentation seulement (Word en ajoute avant les chapitres).
      return;
  }
}

/** Ce que le document doit contenir, d'après le roman et la mise en page. */
export function expectedOutline(state: ManuscriptState): Outline {
  const outline: Outline = { tokens: [], images: [], tables: 0 };

  // Titres relus comme l'importateur les nomme : espaces regroupés, 200 caractères.
  const title = (value: string) => value.replace(/\s+/gu, ' ').trim().slice(0, 200);

  for (const item of exportPlan(state)) {
    if (item.kind === 'chapter') outline.tokens.push(`#1 ${title(item.title)}`);
    else if (item.kind === 'scene') outline.tokens.push(`#2 ${title(item.title)}`);
    else if (item.kind === 'separator') outline.tokens.push(SCENE_BREAK);
    else blockTokens(item.node, outline);
  }

  return outline;
}

/** Ce que le document contient, d'après sa relecture par l'importateur. */
export function readOutline(manuscript: ReadManuscript, separator?: string): Outline {
  const outline: Outline = { tokens: [], images: [], tables: 0 };

  for (const chapter of manuscript.chapters) {
    outline.tokens.push(`#1 ${chapter.title}`);

    for (const scene of chapter.scenes) {
      if (scene.title !== '') outline.tokens.push(`#2 ${scene.title}`);
      for (const block of scene.blocks) blockTokens(block.node as BlockNode, outline);
    }
  }

  // Un séparateur que l'importateur ne reconnaît pas (« # ») est relu comme
  // un paragraphe : il compte comme une séparation de scènes.
  if (separator !== undefined) {
    outline.tokens.forEach((token, index) => {
      if (token === separator) outline.tokens[index] = SCENE_BREAK;
    });
  }

  return outline;
}

/** Notes appelées dans le texte (une note sans appel ne compte pas). */
function countNotes(tree: unknown): { footnotes: number; endnotes: number } {
  const json = JSON.stringify(tree);
  return {
    footnotes: json.split('"kind":"footnote"').length - 1,
    endnotes: json.split('"kind":"endnote"').length - 1,
  };
}

/**
 * Écarts entre le roman et le document relu (liste vide : conforme). Codes
 * seulement : la position du premier écart, jamais le texte.
 */
export function compareExport(
  state: ManuscriptState,
  read: { readonly report: ReadReport; readonly manuscript: ReadManuscript },
  style: ExportStyle = DEFAULT_STYLE,
): string[] {
  const problems: string[] = [];
  const expected = expectedOutline(state);
  const actual = readOutline(read.manuscript, style.sceneSeparator);

  const length = Math.max(expected.tokens.length, actual.tokens.length);

  for (let index = 0; index < length; index += 1) {
    if (expected.tokens[index] !== actual.tokens[index]) {
      problems.push(`TEXT_MISMATCH:${String(index)}`);
      break;
    }
  }

  if (expected.images.join('\n') !== actual.images.join('\n')) problems.push('IMAGES_MISMATCH');
  if (expected.tables !== actual.tables) problems.push('TABLES_MISMATCH');

  const notes = countNotes(state);
  const readNotes = countNotes(read.manuscript);

  if (notes.footnotes !== readNotes.footnotes || notes.endnotes !== readNotes.endnotes) {
    problems.push('NOTES_MISMATCH');
  }

  if (!read.report.activationAllowed || read.report.textChecks.some((check) => !check.equal)) {
    problems.push('READER_INCONSISTENT');
  }

  // Seuls les numéros de page (pied de page) sont admis hors du texte.
  for (const excluded of read.report.excluded) {
    if (excluded.kind !== 'headers-footers') problems.push(`UNEXPECTED_${excluded.kind}`);
  }

  return problems;
}

const FORBIDDEN_PART = /vbaProject|vbaData|oleObject|activeX|embeddings\/|\.bin$/iu;

function readZip(bytes: Buffer): Promise<Map<string, Buffer>> {
  return new Promise((resolve, reject) => {
    yauzl.fromBuffer(bytes, { lazyEntries: true }, (error, zip) => {
      if (error !== null) {
        reject(error);
        return;
      }

      const entries = new Map<string, Buffer>();
      let total = 0;
      zip.on('error', reject);
      zip.on('end', () => resolve(entries));
      zip.on('entry', (entry: yauzl.Entry) => {
        total += entry.uncompressedSize;

        if (total > EXPORT_MAX_BYTES || entry.fileName.endsWith('/')) {
          if (total > EXPORT_MAX_BYTES) {
            reject(new Error('archive trop grande'));
            return;
          }
          zip.readEntry();
          return;
        }

        // Seules les petites parties XML sont lues ; les images sont seulement nommées.
        if (!/\.(xml|rels)$/u.test(entry.fileName)) {
          entries.set(entry.fileName, Buffer.alloc(0));
          zip.readEntry();
          return;
        }

        zip.openReadStream(entry, (streamError, stream) => {
          if (streamError !== null) {
            reject(streamError);
            return;
          }

          const chunks: Buffer[] = [];
          stream.on('data', (chunk: Buffer) => chunks.push(chunk));
          stream.on('error', reject);
          stream.on('end', () => {
            entries.set(entry.fileName, Buffer.concat(chunks));
            zip.readEntry();
          });
        });
      });
      zip.readEntry();
    });
  });
}

/** Enveloppe du fichier : aucun contenu actif, aucune relation externe, aucune donnée privée. */
export async function inspectPackage(bytes: Buffer): Promise<string[]> {
  let entries: Map<string, Buffer>;

  try {
    entries = await readZip(bytes);
  } catch {
    return ['PACKAGE_UNREADABLE'];
  }

  const problems: string[] = [];

  if (!entries.has('word/document.xml') || !entries.has('[Content_Types].xml')) {
    problems.push('PACKAGE_INCOMPLETE');
  }

  for (const [name, content] of entries) {
    if (FORBIDDEN_PART.test(name)) problems.push('ACTIVE_CONTENT');

    const xml = content.toString('utf8');

    if (name.endsWith('.rels') && /TargetMode\s*=\s*["']External["']/u.test(xml)) {
      problems.push('EXTERNAL_RELATIONSHIP');
    }

    if (name === 'docProps/core.xml' && /<(dc:creator|cp:lastModifiedBy)>[^<]/u.test(xml)) {
      problems.push('PRIVATE_METADATA');
    }

    if (name === 'docProps/custom.xml' && /<property\b/u.test(xml)) {
      problems.push('PRIVATE_METADATA');
    }
  }

  return [...new Set(problems)];
}
