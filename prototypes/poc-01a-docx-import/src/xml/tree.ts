/**
 * Analyse XML sous politique restrictive (saxes).
 *
 * - DTD interdite (donc aucune entité externe ni expansion d'entités) ;
 * - seules les cinq entités prédéfinies et les références numériques ;
 * - encodage UTF-8 ou UTF-16 (BOM) strict, décodage sans remplacement ;
 * - profondeur et nombre de nœuds bornés ;
 * - caractères interdits par XML 1.0 refusés par l'analyseur.
 */
import { SaxesParser } from 'saxes';

import type { ImportLimits } from '../config.ts';
import { ImportError } from '../errors.ts';

export interface XmlElement {
  uri: string;
  local: string;
  /** Attributs indexés par « uri|local » ; sans espace de noms : « |local ». */
  attrs: Map<string, string>;
  children: XmlNode[];
}

export type XmlNode = XmlElement | string;

export function isElement(node: XmlNode | undefined): node is XmlElement {
  return typeof node === 'object';
}

export function attr(element: XmlElement, uri: string, local: string): string | undefined {
  return element.attrs.get(`${uri}|${local}`);
}

export function children(element: XmlElement, uri?: string, local?: string): XmlElement[] {
  const result: XmlElement[] = [];
  for (const child of element.children) {
    if (
      isElement(child) &&
      (uri === undefined || child.uri === uri) &&
      (local === undefined || child.local === local)
    ) {
      result.push(child);
    }
  }
  return result;
}

export function child(element: XmlElement, uri: string, local: string): XmlElement | undefined {
  for (const node of element.children) {
    if (isElement(node) && node.uri === uri && node.local === local) {
      return node;
    }
  }
  return undefined;
}

export function textContent(element: XmlElement): string {
  let text = '';
  for (const node of element.children) {
    text += isElement(node) ? textContent(node) : node;
  }
  return text;
}

/** Parcours en profondeur (itératif : aucune récursion profonde). */
export function* descendants(element: XmlElement): Generator<XmlElement> {
  const stack: XmlElement[] = [element];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) {
      break;
    }
    yield current;
    for (let index = current.children.length - 1; index >= 0; index -= 1) {
      const node = current.children[index];
      if (isElement(node)) {
        stack.push(node);
      }
    }
  }
}

function invalid(part: string, message: string, cause?: unknown): ImportError {
  return new ImportError('INVALID_XML', `XML invalide (${part}) : ${message}.`, { cause });
}

/** Décodage strict (XML-017). */
export function decodeXml(bytes: Buffer, part: string): string {
  let encoding: 'utf-8' | 'utf-16le' | 'utf-16be' = 'utf-8';
  let offset = 0;

  if (bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf) {
    offset = 3;
  } else if (bytes[0] === 0xff && bytes[1] === 0xfe) {
    encoding = 'utf-16le';
    offset = 2;
  } else if (bytes[0] === 0xfe && bytes[1] === 0xff) {
    encoding = 'utf-16be';
    offset = 2;
  }

  let text: string;
  try {
    text = new TextDecoder(encoding, { fatal: true }).decode(bytes.subarray(offset));
  } catch (error) {
    throw invalid(part, 'encodage invalide', error);
  }

  const declaration = /^<\?xml[^>]*encoding\s*=\s*["']([^"']+)["']/u.exec(text);
  const declared = declaration?.[1]?.toLowerCase();

  if (
    declared !== undefined &&
    !['utf-8', 'utf8', 'utf-16', 'utf-16le', 'utf-16be'].includes(declared)
  ) {
    throw invalid(part, 'encodage déclaré non pris en charge');
  }

  if (declared?.startsWith('utf-16') && encoding === 'utf-8') {
    throw invalid(part, 'encodage déclaré incohérent');
  }

  return text;
}

export function parseXml(bytes: Buffer, part: string, limits: ImportLimits): XmlElement {
  const text = decodeXml(bytes, part);
  const parser = new SaxesParser({ xmlns: true, position: false });
  const stack: XmlElement[] = [];
  let root: XmlElement | undefined;
  let nodes = 0;
  let failure: ImportError | undefined;

  const fail = (error: ImportError): void => {
    failure ??= error;
  };

  parser.on('doctype', () => {
    fail(new ImportError('UNSAFE_XML', `Déclaration DTD interdite (${part}).`));
  });

  parser.on('opentag', (tag) => {
    nodes += 1;
    if (nodes > limits.maxXmlNodes) {
      fail(new ImportError('LIMIT_EXCEEDED', `Nombre de nœuds XML excessif (${part}).`));
    }
    if (stack.length + 1 > limits.maxXmlDepth) {
      fail(new ImportError('LIMIT_EXCEEDED', `Profondeur XML excessive (${part}).`));
    }

    const attrs = new Map<string, string>();
    for (const attribute of Object.values(tag.attributes)) {
      if (
        typeof attribute === 'object' &&
        attribute.prefix !== 'xmlns' &&
        attribute.name !== 'xmlns'
      ) {
        attrs.set(`${attribute.uri}|${attribute.local}`, attribute.value);
      }
    }

    const element: XmlElement = {
      uri: tag.uri ?? '',
      local: tag.local ?? tag.name,
      attrs,
      children: [],
    };
    const parent = stack.at(-1);

    if (parent) {
      parent.children.push(element);
    } else if (root) {
      fail(invalid(part, 'plusieurs racines'));
    } else {
      root = element;
    }

    stack.push(element);
  });

  parser.on('closetag', () => {
    stack.pop();
  });

  parser.on('text', (value) => {
    const parent = stack.at(-1);
    if (parent) {
      nodes += 1;
      parent.children.push(value);
    }
  });

  parser.on('cdata', (value) => {
    stack.at(-1)?.children.push(value);
  });

  parser.on('error', (error) => {
    fail(invalid(part, 'document mal formé', error));
  });

  // Analyse par tranches : un échec de politique interrompt au plus tôt.
  const slice = 1 << 20;
  for (let index = 0; index < text.length && !failure; index += slice) {
    try {
      parser.write(text.slice(index, index + slice));
    } catch (error) {
      fail(invalid(part, 'document mal formé', error));
    }
  }

  if (!failure) {
    try {
      parser.close();
    } catch (error) {
      fail(invalid(part, 'document mal formé', error));
    }
  }

  if (failure) {
    throw failure;
  }

  if (!root) {
    throw invalid(part, 'racine absente');
  }

  pruneWhitespace(root);
  return root;
}

/** Supprime les blancs de mise en page entre éléments (contenu mixte conservé ailleurs). */
function pruneWhitespace(root: XmlElement): void {
  for (const element of descendants(root)) {
    if (element.children.some((node) => isElement(node))) {
      element.children = element.children.filter((node) => isElement(node) || node.trim() !== '');
    }
  }
}
