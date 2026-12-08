/**
 * Conversion comparative Mammoth (TECH-003) et assainissement du HTML
 * intermédiaire (IMP-157, TECH-008).
 *
 * Mammoth n'est ni le convertisseur principal ni un oracle (§ 14.4) :
 * l'essai préliminaire a montré qu'il accepte silencieusement les
 * modifications suivies et ignore les sauts de page (ARB-06). Son
 * résultat est comparé au texte converti à titre informatif.
 * Le HTML n'est jamais rendu ni exécuté : il est analysé par parse5,
 * filtré par liste blanche, puis seul son texte est utilisé.
 */
import mammoth from 'mammoth';
import { parseFragment, serialize, type DefaultTreeAdapterMap } from 'parse5';

type Node = DefaultTreeAdapterMap['childNode'];
type Element = DefaultTreeAdapterMap['element'];
type ParentNode = DefaultTreeAdapterMap['parentNode'];

const ALLOWED = new Set([
  'p',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'strong',
  'em',
  'u',
  's',
  'sup',
  'sub',
  'ul',
  'ol',
  'li',
  'table',
  'thead',
  'tbody',
  'tr',
  'td',
  'th',
  'br',
  'a',
  'blockquote',
]);
const DROPPED_WITH_CONTENT = new Set([
  'script',
  'style',
  'iframe',
  'object',
  'embed',
  'link',
  'meta',
  'base',
  'form',
  'input',
  'button',
  'svg',
  'math',
  'template',
  'noscript',
  'frame',
  'frameset',
  'img',
  'video',
  'audio',
  'source',
  'textarea',
  'select',
]);

export interface SanitizeResult {
  html: string;
  text: string;
  removedElements: number;
  removedAttributes: number;
}

function isElement(node: Node): node is Element {
  return 'tagName' in node;
}

function safeHref(value: string): boolean {
  return /^(?:https?:|mailto:|#)/iu.test(value.trim());
}

/** Assainissement par liste blanche : éléments, attributs et schémas d'URL. */
export function sanitizeHtml(html: string): SanitizeResult {
  const fragment = parseFragment(html);
  let removedElements = 0;
  let removedAttributes = 0;

  const clean = (parent: ParentNode): void => {
    const next: Node[] = [];
    for (const node of parent.childNodes) {
      if (!isElement(node)) {
        if (node.nodeName === '#text') next.push(node);
        else removedElements += 1; // commentaires, instructions
        continue;
      }
      if (DROPPED_WITH_CONTENT.has(node.tagName)) {
        removedElements += 1;
        continue;
      }
      clean(node);
      if (!ALLOWED.has(node.tagName)) {
        removedElements += 1;
        for (const child of node.childNodes) {
          child.parentNode = parent;
          next.push(child);
        }
        continue;
      }
      const attrs = node.attrs.filter((attribute) => {
        const keep =
          (node.tagName === 'a' && attribute.name === 'href' && safeHref(attribute.value)) ||
          (attribute.name === 'id' && /^[A-Za-z][\w-]{0,63}$/u.test(attribute.value));
        if (!keep) removedAttributes += 1;
        return keep;
      });
      node.attrs = attrs;
      next.push(node);
    }
    parent.childNodes = next;
  };

  clean(fragment);

  let text = '';
  const collect = (parent: ParentNode): void => {
    for (const node of parent.childNodes) {
      if (node.nodeName === '#text' && 'value' in node) text += node.value;
      else if (isElement(node)) collect(node);
    }
  };
  collect(fragment);

  return { html: serialize(fragment), text, removedElements, removedAttributes };
}

export interface MammothComparison {
  available: boolean;
  missing: number;
  extra: number;
}

/** Compare le multiensemble de caractères Mammoth au texte converti (informatif). */
export async function compareWithMammoth(
  buffer: Buffer,
  converted: string,
): Promise<MammothComparison> {
  let html: string;
  try {
    const result = await mammoth.convertToHtml({ buffer }, {
      ignoreEmptyParagraphs: false,
      externalFileAccess: false,
    } as Parameters<typeof mammoth.convertToHtml>[1]);
    html = result.value;
  } catch {
    return { available: false, missing: 0, extra: 0 };
  }
  const { text } = sanitizeHtml(html);
  const counts = new Map<string, number>();
  const strip = (value: string): string => value.replace(/[\s­↑]/gu, '');
  for (const character of strip(text)) counts.set(character, (counts.get(character) ?? 0) + 1);
  for (const character of strip(converted)) counts.set(character, (counts.get(character) ?? 0) - 1);
  let missing = 0;
  let extra = 0;
  for (const value of counts.values()) {
    if (value > 0) extra += value;
    if (value < 0) missing -= value;
  }
  return { available: true, missing, extra };
}
