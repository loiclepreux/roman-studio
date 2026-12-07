export interface RichTextNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichTextNode[];
  marks?: {
    type: string;
    attrs?: Record<string, unknown>;
  }[];
  text?: string;
}

export interface RichDocument extends RichTextNode {
  type: 'doc';
  content: RichTextNode[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateNode(value: unknown, depth = 0): void {
  if (depth > 100) {
    throw new Error('Document trop profondément imbriqué.');
  }

  if (!isObject(value) || typeof value.type !== 'string' || value.type.trim() === '') {
    throw new Error('Nœud de texte enrichi invalide.');
  }

  if (value.attrs !== undefined && !isObject(value.attrs)) {
    throw new Error('Attributs invalides.');
  }

  if (value.text !== undefined && typeof value.text !== 'string') {
    throw new Error('Texte invalide.');
  }

  if (value.type === 'text') {
    if (typeof value.text !== 'string' || value.text.length === 0 || value.content !== undefined) {
      throw new Error('Nœud texte invalide.');
    }
  }

  if (value.marks !== undefined) {
    if (!Array.isArray(value.marks)) {
      throw new Error('Marques invalides.');
    }

    for (const mark of value.marks) {
      if (
        !isObject(mark) ||
        typeof mark.type !== 'string' ||
        mark.type.trim() === '' ||
        (mark.attrs !== undefined && !isObject(mark.attrs))
      ) {
        throw new Error('Marque invalide.');
      }
    }
  }

  if (value.content !== undefined) {
    if (!Array.isArray(value.content)) {
      throw new Error('Contenu enrichi invalide.');
    }

    for (const child of value.content) {
      validateNode(child, depth + 1);
    }
  }
}

export function validateRichDocument(value: unknown): asserts value is RichDocument {
  if (!isObject(value) || value.type !== 'doc' || !Array.isArray(value.content)) {
    throw new Error('Document enrichi invalide.');
  }

  validateNode(value);
}

export function serializeRichDocument(document: RichDocument): string {
  validateRichDocument(document);

  const serialized = JSON.stringify(document);

  validateRichDocument(JSON.parse(serialized));

  return serialized;
}

export function deserializeRichDocument(serialized: string): RichDocument {
  const document: unknown = JSON.parse(serialized);

  validateRichDocument(document);

  return document;
}
