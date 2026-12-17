import { randomUUID } from 'node:crypto';

import { blockPlainText, createRsBlock, type BlockNode } from '@roman-studio/shared';

import type { Annex } from './analyze.ts';
import type { ConvertedBlock } from './convert/rsdoc.ts';

/**
 * Passage du résultat du prototype (RS-DOC v1 + annexe) à RS-DOC v2
 * (L07.01 ; REQ-FUN-002.02, 031.01) : les tableaux, les notes et les
 * images PNG ou JPEG deviennent des blocs du texte. Ce qui ne peut pas
 * l'être reste dans l'annexe et compte parmi les pertes : jamais perdu
 * en silence.
 */

/** Formats d'image que l'application sait stocker et afficher (L04.03). */
export const IMPORTABLE_IMAGES: Readonly<Record<string, 'image/png' | 'image/jpeg'>> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
};

/** Limites RS-DOC v2 (packages/shared/src/rsBlock.ts). */
const MAX_ROWS = 1000;
const MAX_CELLS = 100;
const MAX_CELL_PARAGRAPHS = 100;
const MAX_NOTE_PARAGRAPHS = 50;

export interface UpgradedBlock {
  readonly id: string;
  readonly node: BlockNode;
}

export interface Upgrade {
  readonly blocks: UpgradedBlock[];
  /** Pertes dues au passage en v2, par code (ajoutées à celles de la conversion). */
  readonly losses: Map<string, number>;
  readonly counts: { tables: number; notes: number; images: number };
}

type Json = Record<string, unknown>;
type Inline = Json & { type: string; text?: string };
type Paragraph = Json & { type: 'paragraph'; attrs?: Json; content?: Inline[] };

function bump(losses: Map<string, number>, key: string, by = 1): void {
  losses.set(key, (losses.get(key) ?? 0) + by);
}

/** Paragraphes simples d'un bloc v1 (pour une case de tableau ou une note). */
function paragraphsOf(node: BlockNode, losses: Map<string, number>, where: string): Paragraph[] {
  const value = node as unknown as Json & { content?: Json[] };

  switch (node.type) {
    case 'paragraph':
      return [value as Paragraph];
    case 'heading':
      bump(losses, `${where}-heading`);
      return [
        {
          type: 'paragraph',
          ...(value.content === undefined ? {} : { content: value.content as Inline[] }),
        },
      ];
    case 'blockquote':
      return (value.content ?? []) as Paragraph[];
    case 'bulletList':
    case 'orderedList':
      bump(losses, `${where}-list`);
      return (value.content ?? []).flatMap((item) => (item['content'] ?? []) as Paragraph[]);
    default:
      bump(losses, `${where}-break`);
      return [];
  }
}

/** Longueur d'un élément en ligne dans le texte brut RS-DOC. */
function inlineLength(inline: Inline): number {
  return inline.type === 'text' ? (inline.text ?? '').length : inline.type === 'hardBreak' ? 1 : 0;
}

/** Insère une note dans un paragraphe, à la position de son appel dans le texte. */
function insertNote(paragraph: Paragraph, offset: number, note: Inline): void {
  const content = [...(paragraph.content ?? [])];
  let remaining = offset;
  let index = 0;

  while (index < content.length) {
    const inline = content[index];

    if (inline === undefined) {
      break;
    }

    const length = inlineLength(inline);

    if (remaining < length && inline.type === 'text') {
      const text = inline.text ?? '';
      content.splice(index, 1, { ...inline, text: text.slice(0, remaining) }, note, {
        ...inline,
        text: text.slice(remaining),
      });
      paragraph.content = content.filter((item) => item.type !== 'text' || item.text !== '');
      return;
    }

    if (remaining < length) {
      break;
    }

    remaining -= length;
    index += 1;
  }

  content.splice(index, 0, note);
  paragraph.content = content;
}

function noteParagraphs(blocks: readonly BlockNode[], losses: Map<string, number>): Paragraph[] {
  const paragraphs = blocks.flatMap((block) => paragraphsOf(block, losses, 'note'));

  if (paragraphs.length > MAX_NOTE_PARAGRAPHS) {
    bump(losses, 'note-too-long');
    const kept = paragraphs.slice(0, MAX_NOTE_PARAGRAPHS - 1);
    const rest = paragraphs
      .slice(MAX_NOTE_PARAGRAPHS - 1)
      .flatMap((paragraph) => paragraph.content ?? []);
    return [...kept, { type: 'paragraph', ...(rest.length === 0 ? {} : { content: rest }) }];
  }

  return paragraphs.length === 0 ? [{ type: 'paragraph' }] : paragraphs;
}

export function upgradeToV2(
  blocks: readonly ConvertedBlock[],
  annex: Annex,
  media: ReadonlySet<string>,
): Upgrade {
  const losses = new Map<string, number>();
  const counts = { tables: 0, notes: 0, images: 0 };
  // Copie modifiable des nœuds, par identifiant de bloc.
  const nodes = new Map<string, BlockNode>(
    blocks.map((block) => [block.id, structuredClone(block.node)]),
  );

  // 1. Notes : insérées dans leur paragraphe (de premier niveau ou de case).
  for (const note of annex.notes) {
    if (note.position === undefined) {
      continue;
    }

    const node = nodes.get(note.position.blockId);

    if (node?.type !== 'paragraph') {
      bump(losses, 'note-outside-paragraph');
      continue;
    }

    insertNote(node as unknown as Paragraph, note.position.offset, {
      type: 'note',
      attrs: { kind: note.kind },
      content: noteParagraphs(note.blocks, losses),
    });
    counts.notes += 1;
  }

  // 2. Tableaux : les paragraphes des cases quittent le flux et forment le tableau.
  const replaced = new Map<string, UpgradedBlock | null>();
  // Copie : les fusions verticales modifient la liste des blocs des cases.
  const tables = structuredClone(annex.tables);
  const tablesByIndex = new Map(tables.map((table) => [table.index, table]));
  const cellBlocks = (tableIndex: number, depth: number): string[] => {
    const table = tablesByIndex.get(tableIndex);

    if (table === undefined) {
      return [];
    }

    if (depth > 0) {
      bump(losses, 'nested-table');
    }

    return table.rows.flatMap((row) =>
      row.cells.flatMap((cell) => [
        ...cell.blockIds,
        ...cell.tables.flatMap((nested) => cellBlocks(nested, depth + 1)),
      ]),
    );
  };

  for (const table of tables) {
    if (table.parent !== undefined) {
      continue;
    }

    const used = cellBlocks(table.index, 0);
    const tooBig =
      table.rows.length > MAX_ROWS ||
      table.rows.some((row) => row.cells.length > MAX_CELLS) ||
      table.rows.length === 0;

    if (tooBig) {
      bump(losses, 'table-too-large');
      continue;
    }

    // Colonnes de la grille occupées par chaque case, pour les fusions verticales.
    const grid = table.rows.map((row) => {
      let column = 0;
      return row.cells.map((cell) => {
        const start = column;
        column += Math.max(1, cell.gridSpan);
        return start;
      });
    });

    const rows = table.rows.map((row, rowIndex) => ({
      type: 'tableRow',
      content: row.cells.flatMap((cell, cellIndex) => {
        if (cell.vMerge === 'continue') {
          return [];
        }

        let rowspan = 1;

        if (cell.vMerge === 'restart') {
          const column = grid[rowIndex]?.[cellIndex];

          for (let below = rowIndex + 1; below < table.rows.length; below += 1) {
            const position = grid[below]?.indexOf(column ?? -1) ?? -1;
            const next = table.rows[below]?.cells[position];

            if (position < 0 || next?.vMerge !== 'continue') {
              break;
            }

            rowspan += 1;
            // Texte d'une case fusionnée : rejoint la case du haut.
            cell.blockIds.push(...next.blockIds);
          }
        }

        const ids = [...cell.blockIds, ...cell.tables.flatMap((nested) => cellBlocks(nested, 1))];
        let paragraphs = ids.flatMap((id) => {
          const node = nodes.get(id);
          return node === undefined ? [] : paragraphsOf(node, losses, 'cell');
        });

        if (paragraphs.length > MAX_CELL_PARAGRAPHS) {
          bump(losses, 'cell-too-long');
          const rest = paragraphs
            .slice(MAX_CELL_PARAGRAPHS - 1)
            .flatMap((paragraph) => paragraph.content ?? []);
          paragraphs = [
            ...paragraphs.slice(0, MAX_CELL_PARAGRAPHS - 1),
            { type: 'paragraph', ...(rest.length === 0 ? {} : { content: rest }) },
          ];
        }

        const attrs = {
          ...(cell.gridSpan > 1 ? { colspan: Math.min(100, cell.gridSpan) } : {}),
          ...(rowspan > 1 ? { rowspan } : {}),
        };

        return [
          {
            type: 'tableCell',
            ...(Object.keys(attrs).length === 0 ? {} : { attrs }),
            content: paragraphs.length === 0 ? [{ type: 'paragraph' }] : paragraphs,
          },
        ];
      }),
    }));

    const node = { type: 'table', content: rows } as unknown as BlockNode;
    const first = used.find((id) => nodes.has(id));

    if (first === undefined) {
      continue;
    }

    replaced.set(first, { id: randomUUID(), node });

    for (const id of used) {
      if (id !== first) {
        replaced.set(id, null);
      }
    }

    counts.tables += 1;
  }

  // 3. Images PNG et JPEG : un bloc image après le bloc où elles sont ancrées.
  const imagesAfter = new Map<string, UpgradedBlock[]>();
  const captions = new Set<string>();
  const blockIndex = new Map(blocks.map((block, index) => [block.id, index]));

  for (const image of annex.images) {
    const mediaType = image.format === undefined ? undefined : IMPORTABLE_IMAGES[image.format];

    if (image.status !== 'extracted' || mediaType === undefined || image.sha256 === undefined) {
      bump(losses, image.status === 'external' ? 'image-external' : 'image-format');
      continue;
    }

    if (!media.has(image.sha256)) {
      bump(losses, 'image-format');
      continue;
    }

    const anchor = image.position?.blockId;

    if (anchor === undefined || replaced.has(anchor)) {
      bump(losses, anchor === undefined ? 'image-unanchored' : 'image-in-table');
      continue;
    }

    const caption = image.caption?.trim();

    if (caption !== undefined && caption !== '') {
      // Le paragraphe de légende devient la légende de l'image.
      const next = blocks[(blockIndex.get(anchor) ?? -2) + 1];

      if (next !== undefined && blockPlainText(next.node).trim() === caption) {
        captions.add(next.id);
      }
    }

    const alt = image.alt.trim() === '' ? image.title.trim() : image.alt.trim();

    if (alt === '') {
      bump(losses, 'image-without-alt');
    }

    const node = {
      type: 'image',
      attrs: {
        asset: image.sha256,
        alt: alt.slice(0, 1000),
        ...(caption === undefined || caption === '' ? {} : { caption: caption.slice(0, 2000) }),
      },
    } as unknown as BlockNode;
    imagesAfter.set(anchor, [...(imagesAfter.get(anchor) ?? []), { id: randomUUID(), node }]);
    counts.images += 1;
  }

  // 4. Nouveau flux : chaque bloc validé par le schéma RS-DOC.
  const result: UpgradedBlock[] = [];
  const push = (block: UpgradedBlock) => {
    createRsBlock(block.id, block.node);
    result.push(block);
  };

  for (const block of blocks) {
    const replacement = replaced.get(block.id);

    if (replacement === null || captions.has(block.id)) {
      continue;
    }

    push(replacement ?? { id: block.id, node: nodes.get(block.id) ?? block.node });

    for (const image of imagesAfter.get(block.id) ?? []) {
      push(image);
    }
  }

  return { blocks: result, losses, counts };
}
