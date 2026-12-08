/**
 * Flux textuels reconstruits à partir du RS-DOC et de l'annexe
 * (représentation explicite du § 19.4), pour comparaison exacte.
 */
import type { BlockNode } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import type { Variant } from './analyze.ts';

type Inline = { type: 'text'; text: string; marks?: { type: string }[] } | { type: 'hardBreak' };

function inlineText(content: readonly Inline[] | undefined): string {
  return (content ?? []).map((inline) => (inline.type === 'text' ? inline.text : '\n')).join('');
}

export interface MarkedChar {
  text: string;
  marks: string;
}

function inlineMarks(content: readonly Inline[] | undefined): MarkedChar[] {
  return (content ?? []).map((inline) =>
    inline.type === 'text'
      ? { text: inline.text, marks: (inline.marks ?? []).map((mark) => mark.type).join(',') }
      : { text: '\n', marks: '' },
  );
}

/** Jetons d'un bloc : un par paragraphe (les listes produisent un jeton par élément). */
export function blockTokens(
  node: BlockNode,
  sourceText?: string,
  sectionType?: string,
  kind?: string,
): { tokens: string[]; marks: MarkedChar[][] } {
  switch (node.type) {
    case 'paragraph':
    case 'heading':
      return {
        tokens: [inlineText(node.content as Inline[] | undefined)],
        marks: [inlineMarks(node.content as Inline[] | undefined)],
      };
    case 'blockquote':
      return {
        tokens: node.content.map((paragraph) =>
          inlineText(paragraph.content as Inline[] | undefined),
        ),
        marks: node.content.map((paragraph) =>
          inlineMarks(paragraph.content as Inline[] | undefined),
        ),
      };
    case 'bulletList':
    case 'orderedList':
      return {
        tokens: node.content.map((item) =>
          item.content
            .map((paragraph) => inlineText(paragraph.content as Inline[] | undefined))
            .join('\n'),
        ),
        marks: node.content.map((item) =>
          item.content.flatMap((paragraph) =>
            inlineMarks(paragraph.content as Inline[] | undefined),
          ),
        ),
      };
    case 'sceneBreak':
      return { tokens: [sourceText ?? ''], marks: [[{ text: sourceText ?? '', marks: '' }]] };
    case 'pageBreak':
      return {
        tokens: [kind === 'section' ? `⟨SECTION:${sectionType ?? 'nextPage'}⟩` : '⟨PAGE⟩'],
        marks: [[]],
      };
  }
}

export interface Streams {
  main: string[];
  marks: MarkedChar[][];
  cells: string[][];
}

export function streamsOf(variant: Variant): Streams {
  const main: string[] = [];
  const marks: MarkedChar[][] = [];
  const continuous = new Map<string | null, number>();
  for (const section of variant.annex.sections.continuous) {
    continuous.set(section.afterBlockId, (continuous.get(section.afterBlockId) ?? 0) + 1);
  }
  const byId = new Map(variant.blocks.map((block) => [block.id, block]));

  for (const block of variant.blocks) {
    if (block.provenance.source !== 'flow') continue;
    const provenance = block.provenance;
    const result = blockTokens(
      block.node,
      provenance.sourceText,
      provenance.sectionType,
      provenance.kind,
    );
    main.push(...result.tokens);
    marks.push(...result.marks);
    for (let index = 0; index < (continuous.get(block.id) ?? 0); index += 1) {
      main.push('⟨SECTION:continuous⟩');
      marks.push([]);
    }
  }

  const cells = variant.annex.tables.map((table) =>
    table.rows.flatMap((row) =>
      row.cells.map((cell) =>
        cell.blockIds
          .map((id) => {
            const block = byId.get(id);
            return block ? blockTokens(block.node).tokens.join('\n') : '';
          })
          .join('\n'),
      ),
    ),
  );

  return { main, marks, cells };
}
