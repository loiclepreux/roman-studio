import { z } from 'zod';

/**
 * Format documentaire RS-DOC — niveau bloc, version 1.
 *
 * Référence unique, reprise à l'identique des règles de POC-03A
 * (décision de l'auteur du 2026-12-13, L03.01) : même liste fermée de
 * nœuds, de marques et d'attributs, mêmes bornes, même JSON canonique.
 *
 * Ce module ne dépend ni de Node.js ni de l'interface : il peut valider
 * les données dans le processus principal comme dans la fenêtre
 * (REQ-FUN-007.03, REQ-FUN-013.01). Le calcul d'empreinte SHA-256 reste
 * côté processus principal.
 */

export const RS_BLOCK_SCHEMA = 'rs-block';
export const RS_BLOCK_VERSION = 1;
export const RS_BLOCK_MAX_BYTES = 1024 * 1024;

/** Erreur de validation RS-DOC (code commun INVALID de l'annexe A13). */
export class RsDocError extends Error {
  override readonly name = 'RsDocError';

  readonly code = 'INVALID';

  constructor(message: string, options: { cause?: unknown } = {}) {
    super(message, options.cause === undefined ? undefined : { cause: options.cause });
  }
}

const uuid = z.string().regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/u);

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/u);

const markSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('bold') }),
  z.strictObject({ type: z.literal('italic') }),
  z.strictObject({ type: z.literal('underline') }),
  z.strictObject({ type: z.literal('strike') }),
  z.strictObject({ type: z.literal('superscript') }),
  z.strictObject({ type: z.literal('subscript') }),
  z.strictObject({
    type: z.literal('highlight'),
    attrs: z.strictObject({ color: color.nullable() }).optional(),
  }),
]);

const textNodeSchema = z.strictObject({
  type: z.literal('text'),
  text: z.string().min(1),
  marks: z.array(markSchema).max(16).optional(),
});

const hardBreakSchema = z.strictObject({ type: z.literal('hardBreak') });

const inlineSchema = z.discriminatedUnion('type', [textNodeSchema, hardBreakSchema]);

const textAlign = z.enum(['left', 'center', 'right', 'justify']);

const paragraphAttrs = z.strictObject({
  textAlign: textAlign.optional(),
  indent: z.number().int().min(0).max(10).optional(),
  keepWithNext: z.boolean().optional(),
});

const paragraphSchema = z.strictObject({
  type: z.literal('paragraph'),
  attrs: paragraphAttrs.optional(),
  content: z.array(inlineSchema).optional(),
});

const headingSchema = z.strictObject({
  type: z.literal('heading'),
  attrs: z.strictObject({
    level: z.number().int().min(1).max(6),
    textAlign: textAlign.optional(),
    keepWithNext: z.boolean().optional(),
  }),
  content: z.array(inlineSchema).optional(),
});

const blockquoteSchema = z.strictObject({
  type: z.literal('blockquote'),
  content: z.array(paragraphSchema).min(1),
});

const listItemSchema = z.strictObject({
  type: z.literal('listItem'),
  content: z.array(paragraphSchema).min(1),
});

const bulletListSchema = z.strictObject({
  type: z.literal('bulletList'),
  content: z.array(listItemSchema).min(1),
});

const orderedListSchema = z.strictObject({
  type: z.literal('orderedList'),
  attrs: z.strictObject({ start: z.number().int().min(1).max(100000) }).optional(),
  content: z.array(listItemSchema).min(1),
});

const sceneBreakSchema = z.strictObject({ type: z.literal('sceneBreak') });

const pageBreakSchema = z.strictObject({ type: z.literal('pageBreak') });

export const blockNodeSchema = z
  .discriminatedUnion('type', [
    paragraphSchema,
    headingSchema,
    blockquoteSchema,
    bulletListSchema,
    orderedListSchema,
    sceneBreakSchema,
    pageBreakSchema,
  ])
  .superRefine((node, context) => {
    // Règle métier : un titre ne peut pas être vide.
    if (node.type === 'heading') {
      const text = (node.content ?? [])
        .map((inline) => (inline.type === 'text' ? inline.text : ''))
        .join('');

      if (text.trim() === '') {
        context.addIssue({
          code: 'custom',
          message: 'Un titre ne peut pas être vide.',
          path: ['content'],
        });
      }
    }
  });

export const rsBlockSchema = z.strictObject({
  schema: z.literal(RS_BLOCK_SCHEMA),
  version: z.literal(RS_BLOCK_VERSION),
  id: uuid,
  node: blockNodeSchema,
});

export type BlockNode = z.infer<typeof blockNodeSchema>;
export type InlineNode = z.infer<typeof inlineSchema>;
export type RsBlock = z.infer<typeof rsBlockSchema>;

const encoder = new TextEncoder();

/** Taille en octets UTF-8, calculée sans dépendre de Node.js. */
export function utf8ByteLength(value: string): number {
  return encoder.encode(value).byteLength;
}

function describeIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 3)
    .map((issue) => `${issue.path.join('.') || '(racine)'} : ${issue.message}`)
    .join(' ; ');
}

/** Valide un bloc déjà désérialisé. */
export function parseRsBlock(value: unknown, expectedBlockId?: string): RsBlock {
  const result = rsBlockSchema.safeParse(value);

  if (!result.success) {
    throw new RsDocError(`Bloc RS-DOC invalide — ${describeIssues(result.error)}`, {
      cause: result.error,
    });
  }

  if (expectedBlockId !== undefined && result.data.id !== expectedBlockId) {
    throw new RsDocError('Le bloc référence un autre identifiant.');
  }

  return result.data;
}

/** Désérialise et valide un bloc JSON (syntaxe, taille, schéma). */
export function deserializeRsBlock(serialized: string, expectedBlockId?: string): RsBlock {
  if (utf8ByteLength(serialized) > RS_BLOCK_MAX_BYTES) {
    throw new RsDocError('Bloc RS-DOC trop volumineux.');
  }

  let value: unknown;

  try {
    value = JSON.parse(serialized);
  } catch (error) {
    throw new RsDocError('JSON syntaxiquement invalide.', { cause: error });
  }

  return parseRsBlock(value, expectedBlockId);
}

/** Sérialisation canonique : clés triées, sans espaces. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalJson(item)).join(',')}]`;
  }

  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, item]) => item !== undefined)
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));

    return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(',')}}`;
  }

  return JSON.stringify(value);
}

export function createRsBlock(id: string, node: BlockNode): RsBlock {
  return parseRsBlock({ schema: RS_BLOCK_SCHEMA, version: RS_BLOCK_VERSION, id, node }, id);
}

function inlineText(content: readonly InlineNode[] | undefined): string {
  return (content ?? []).map((inline) => (inline.type === 'text' ? inline.text : '\n')).join('');
}

/** Texte brut d'un bloc (recherche, statistiques, ancres). */
export function blockPlainText(node: BlockNode): string {
  switch (node.type) {
    case 'paragraph':
    case 'heading':
      return inlineText(node.content);
    case 'blockquote':
      return node.content.map((paragraph) => inlineText(paragraph.content)).join('\n');
    case 'bulletList':
    case 'orderedList':
      return node.content
        .map((item) => item.content.map((paragraph) => inlineText(paragraph.content)).join('\n'))
        .join('\n');
    case 'sceneBreak':
    case 'pageBreak':
      return '';
  }
}

export interface CanonicalBlock {
  block: RsBlock;
  json: string;
  text: string;
}

/** Forme canonique d'un bloc ; l'empreinte est calculée par le processus principal. */
export function canonicalizeBlock(block: RsBlock): CanonicalBlock {
  const json = canonicalJson(block);

  if (utf8ByteLength(json) > RS_BLOCK_MAX_BYTES) {
    throw new RsDocError('Bloc RS-DOC trop volumineux.');
  }

  return { block, json, text: blockPlainText(block.node) };
}
