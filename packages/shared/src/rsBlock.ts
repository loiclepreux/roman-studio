import { z } from 'zod';

/**
 * Format documentaire RS-DOC — niveau bloc, versions 1 et 2.
 *
 * Version 1 : référence reprise à l'identique des règles de POC-03A
 * (décision de l'auteur du 2026-12-13, L03.01) : même liste fermée de
 * nœuds, de marques et d'attributs, mêmes bornes, même JSON canonique.
 *
 * Version 2 (L04.01c ; ARB-07, D14) : ajoute le tableau, l'image
 * (référencée par l'empreinte de son actif, jamais par un chemin ni une
 * adresse) et la note de bas de page ou de fin. Un bloc n'est écrit en
 * version 2 que s'il utilise l'un de ces éléments : les blocs existants
 * gardent leur forme et leur empreinte. Commentaires, liens et champs
 * restent dans l'annexe d'importation (D14).
 *
 * Ce module ne dépend ni de Node.js ni de l'interface : il peut valider
 * les données dans le processus principal comme dans la fenêtre
 * (REQ-FUN-007.03, REQ-FUN-013.01). Le calcul d'empreinte SHA-256 reste
 * côté processus principal.
 */

export const RS_BLOCK_SCHEMA = 'rs-block';
/** Version des blocs qui n'utilisent que les éléments d'origine. */
export const RS_BLOCK_VERSION = 1;
/** Version des blocs qui utilisent un tableau, une image ou une note. */
export const RS_BLOCK_VERSION_2 = 2;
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

// --- Version 2 : tableau, image, note ---------------------------------------

/** Note de bas de page ou de fin, placée là où elle est appelée. */
const noteSchema = z.strictObject({
  type: z.literal('note'),
  attrs: z.strictObject({ kind: z.enum(['footnote', 'endnote']) }),
  // Paragraphes simples : pas de note dans une note.
  content: z.array(paragraphSchema).min(1).max(50),
});

const inlineV2Schema = z.discriminatedUnion('type', [textNodeSchema, hardBreakSchema, noteSchema]);

const paragraphV2Schema = z.strictObject({
  type: z.literal('paragraph'),
  attrs: paragraphAttrs.optional(),
  content: z.array(inlineV2Schema).optional(),
});

const tableCellSchema = z.strictObject({
  type: z.literal('tableCell'),
  attrs: z
    .strictObject({
      colspan: z.number().int().min(1).max(100).optional(),
      rowspan: z.number().int().min(1).max(1000).optional(),
    })
    .optional(),
  // Paragraphes seulement : un tableau ne contient jamais de tableau.
  content: z.array(paragraphV2Schema).min(1).max(100),
});

const tableSchema = z.strictObject({
  type: z.literal('table'),
  attrs: z.strictObject({ headerRow: z.boolean().optional() }).optional(),
  content: z
    .array(
      z.strictObject({
        type: z.literal('tableRow'),
        content: z.array(tableCellSchema).min(1).max(100),
      }),
    )
    .min(1)
    .max(1000),
});

/** Image : référence à un actif par son empreinte SHA-256 (L04.03). */
const imageSchema = z.strictObject({
  type: z.literal('image'),
  attrs: z.strictObject({
    asset: z.string().regex(/^[0-9a-f]{64}$/u),
    alt: z.string().max(1000),
    caption: z.string().max(2000).optional(),
    width: z.number().int().min(1).max(100).optional(),
  }),
});

/** Tous les nœuds de bloc admis par la version 2 (sur-ensemble de la version 1). */
export const anyBlockNodeSchema = z
  .discriminatedUnion('type', [
    paragraphV2Schema,
    headingSchema,
    blockquoteSchema,
    bulletListSchema,
    orderedListSchema,
    sceneBreakSchema,
    pageBreakSchema,
    tableSchema,
    imageSchema,
  ])
  .superRefine((node, context) => {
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

/** Nœud de la version 1 seule (référence POC-03A). */
export type BlockNodeV1 = z.infer<typeof blockNodeSchema>;

export type BlockNode = z.infer<typeof anyBlockNodeSchema>;
export type InlineNode = z.infer<typeof inlineV2Schema>;

/** Vrai si le nœud utilise un élément propre à la version 2. */
export function usesVersion2(node: BlockNode): boolean {
  return (
    node.type === 'table' ||
    node.type === 'image' ||
    (node.type === 'paragraph' && (node.content ?? []).some((inline) => inline.type === 'note'))
  );
}

const rsBlockV1Schema = z.strictObject({
  schema: z.literal(RS_BLOCK_SCHEMA),
  version: z.literal(RS_BLOCK_VERSION),
  id: uuid,
  node: blockNodeSchema,
});

const rsBlockV2Schema = z
  .strictObject({
    schema: z.literal(RS_BLOCK_SCHEMA),
    version: z.literal(RS_BLOCK_VERSION_2),
    id: uuid,
    node: anyBlockNodeSchema,
  })
  .refine((block) => usesVersion2(block.node), {
    // Forme unique : un bloc sans élément v2 s'écrit en version 1.
    message: 'Un bloc en version 2 doit contenir un tableau, une image ou une note.',
    path: ['version'],
  });

export const rsBlockSchema = z.union([rsBlockV1Schema, rsBlockV2Schema]);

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

/** Crée un bloc dans la plus petite version qui le représente. */
export function createRsBlock(id: string, node: BlockNode): RsBlock {
  const version = usesVersion2(node) ? RS_BLOCK_VERSION_2 : RS_BLOCK_VERSION;
  return parseRsBlock({ schema: RS_BLOCK_SCHEMA, version, id, node }, id);
}

/** Texte du fil, sans les notes ; les notes sont ajoutées après le paragraphe. */
function inlineText(content: readonly InlineNode[] | undefined): string {
  const flow = (content ?? [])
    .map((inline) => (inline.type === 'text' ? inline.text : inline.type === 'note' ? '' : '\n'))
    .join('');
  const notes = (content ?? []).flatMap((inline) =>
    inline.type === 'note'
      ? [inline.content.map((paragraph) => inlineText(paragraph.content)).join('\n')]
      : [],
  );

  return [flow, ...notes].join('\n');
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
    case 'table':
      return node.content
        .map((row) =>
          row.content
            .map((cell) =>
              cell.content.map((paragraph) => inlineText(paragraph.content)).join('\n'),
            )
            .join('\t'),
        )
        .join('\n');
    case 'image':
      return node.attrs.caption ?? '';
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
