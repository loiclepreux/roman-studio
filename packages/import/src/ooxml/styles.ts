/**
 * Styles (héritage basedOn, détection de cycles) et numérotation.
 * Résolution par surcharge : valeurs par défaut ← chaîne de styles
 * (du plus général au plus spécifique) ← mise en forme directe.
 */
import { NS } from '../config.ts';
import { attr, child, children, type XmlElement } from '../xml/tree.ts';
import type { PackageAnomaly } from './package.ts';

const W = NS.w;

export interface RunProps {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strike?: boolean;
  doubleStrike?: boolean;
  vertAlign?: 'superscript' | 'subscript';
  font?: string;
  size?: number;
  color?: string;
  highlight?: string;
  hidden?: boolean;
  caps?: boolean;
  smallCaps?: boolean;
}

export interface ParaProps {
  align?: string;
  indentLeft?: number;
  indentFirstLine?: number;
  indentHanging?: number;
  spacingBefore?: number;
  spacingAfter?: number;
  line?: number;
  outlineLevel?: number;
  numId?: string;
  ilvl?: number;
  pageBreakBefore?: boolean;
  keepNext?: boolean;
}

export interface StyleDefinition {
  id: string;
  type: string;
  name: string;
  basedOn?: string;
  paragraph: ParaProps;
  run: RunProps;
  custom: boolean;
}

export interface StyleSheet {
  styles: Map<string, StyleDefinition>;
  defaultParagraphStyle?: string;
  defaults: { paragraph: ParaProps; run: RunProps };
  /** Chaîne d'héritage résolue (du plus général au plus spécifique). */
  chain(id: string | undefined): StyleDefinition[];
  cycles: string[];
}

function onOff(element: XmlElement | undefined): boolean | undefined {
  if (!element) {
    return undefined;
  }
  const value = attr(element, W, 'val');
  return value === undefined || !['0', 'false', 'off', 'none'].includes(value);
}

function int(value: string | undefined): number | undefined {
  if (value === undefined) {
    return undefined;
  }
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : undefined;
}

export function readRunProps(rPr: XmlElement | undefined): RunProps {
  const props: RunProps = {};
  if (!rPr) {
    return props;
  }
  const set = <K extends keyof RunProps>(key: K, value: RunProps[K] | undefined): void => {
    if (value !== undefined) {
      props[key] = value;
    }
  };
  set('bold', onOff(child(rPr, W, 'b')));
  set('italic', onOff(child(rPr, W, 'i')));
  const underline = child(rPr, W, 'u');
  if (underline) {
    props.underline = (attr(underline, W, 'val') ?? 'single') !== 'none';
  }
  set('strike', onOff(child(rPr, W, 'strike')));
  set('doubleStrike', onOff(child(rPr, W, 'dstrike')));
  const vert = child(rPr, W, 'vertAlign');
  const vertValue = vert ? attr(vert, W, 'val') : undefined;
  if (vertValue === 'superscript' || vertValue === 'subscript') {
    props.vertAlign = vertValue;
  }
  const fonts = child(rPr, W, 'rFonts');
  if (fonts) {
    set('font', attr(fonts, W, 'ascii') ?? attr(fonts, W, 'hAnsi') ?? attr(fonts, W, 'cs'));
  }
  const size = child(rPr, W, 'sz');
  set('size', size ? int(attr(size, W, 'val')) : undefined);
  const color = child(rPr, W, 'color');
  const colorValue = color ? attr(color, W, 'val') : undefined;
  if (colorValue && colorValue !== 'auto') {
    props.color = colorValue.toUpperCase();
  }
  const highlight = child(rPr, W, 'highlight');
  const highlightValue = highlight ? attr(highlight, W, 'val') : undefined;
  if (highlightValue && highlightValue !== 'none') {
    props.highlight = highlightValue;
  }
  set('hidden', onOff(child(rPr, W, 'vanish')));
  set('caps', onOff(child(rPr, W, 'caps')));
  set('smallCaps', onOff(child(rPr, W, 'smallCaps')));
  return props;
}

export function readParaProps(pPr: XmlElement | undefined): ParaProps {
  const props: ParaProps = {};
  if (!pPr) {
    return props;
  }
  const jc = child(pPr, W, 'jc');
  const align = jc ? attr(jc, W, 'val') : undefined;
  if (align) {
    props.align = align;
  }
  const ind = child(pPr, W, 'ind');
  if (ind) {
    const left = int(attr(ind, W, 'left') ?? attr(ind, W, 'start'));
    const first = int(attr(ind, W, 'firstLine'));
    const hanging = int(attr(ind, W, 'hanging'));
    if (left !== undefined) props.indentLeft = left;
    if (first !== undefined) props.indentFirstLine = first;
    if (hanging !== undefined) props.indentHanging = hanging;
  }
  const spacing = child(pPr, W, 'spacing');
  if (spacing) {
    const before = int(attr(spacing, W, 'before'));
    const after = int(attr(spacing, W, 'after'));
    const line = int(attr(spacing, W, 'line'));
    if (before !== undefined) props.spacingBefore = before;
    if (after !== undefined) props.spacingAfter = after;
    if (line !== undefined) props.line = line;
  }
  const outline = child(pPr, W, 'outlineLvl');
  const outlineValue = outline ? int(attr(outline, W, 'val')) : undefined;
  if (outlineValue !== undefined && outlineValue >= 0 && outlineValue <= 8) {
    props.outlineLevel = outlineValue;
  }
  const numPr = child(pPr, W, 'numPr');
  if (numPr) {
    const numId = child(numPr, W, 'numId');
    const ilvl = child(numPr, W, 'ilvl');
    const id = numId ? attr(numId, W, 'val') : undefined;
    if (id !== undefined) props.numId = id;
    const level = ilvl ? int(attr(ilvl, W, 'val')) : undefined;
    if (level !== undefined) props.ilvl = level;
  }
  const pageBreakBefore = onOff(child(pPr, W, 'pageBreakBefore'));
  if (pageBreakBefore !== undefined) props.pageBreakBefore = pageBreakBefore;
  const keepNext = onOff(child(pPr, W, 'keepNext'));
  if (keepNext !== undefined) props.keepNext = keepNext;
  return props;
}

const BUILT_IN =
  /^(normal|heading \d|title|subtitle|quote|intense quote|caption|list paragraph|toc \d|footnote text|endnote text|comment text|header|footer|default paragraph font|hyperlink|table normal|no list|table grid|footnote reference|endnote reference|annotation reference|annotation text|balloon text)$/iu;

export function readStyles(
  root: XmlElement | undefined,
  part: string,
  anomalies: PackageAnomaly[],
): StyleSheet {
  const styles = new Map<string, StyleDefinition>();
  const defaults = { paragraph: {} as ParaProps, run: {} as RunProps };
  let defaultParagraphStyle: string | undefined;

  if (root) {
    const docDefaults = child(root, W, 'docDefaults');
    if (docDefaults) {
      defaults.run = readRunProps(
        child(child(docDefaults, W, 'rPrDefault') ?? docDefaults, W, 'rPr'),
      );
      defaults.paragraph = readParaProps(
        child(child(docDefaults, W, 'pPrDefault') ?? docDefaults, W, 'pPr'),
      );
    }
    for (const style of children(root, W, 'style')) {
      const id = attr(style, W, 'styleId');
      if (!id) {
        continue;
      }
      const nameElement = child(style, W, 'name');
      const name = (nameElement ? attr(nameElement, W, 'val') : undefined) ?? id;
      const basedOnElement = child(style, W, 'basedOn');
      const definition: StyleDefinition = {
        id,
        type: attr(style, W, 'type') ?? 'paragraph',
        name,
        paragraph: readParaProps(child(style, W, 'pPr')),
        run: readRunProps(child(style, W, 'rPr')),
        custom: attr(style, W, 'customStyle') === '1' || !BUILT_IN.test(name),
      };
      const basedOn = basedOnElement ? attr(basedOnElement, W, 'val') : undefined;
      if (basedOn !== undefined) {
        definition.basedOn = basedOn;
      }
      styles.set(id, definition);
      if (definition.type === 'paragraph' && attr(style, W, 'default') === '1') {
        defaultParagraphStyle = id;
      }
    }
  }

  // Détection des cycles d'héritage (XML-020) : l'héritage est coupé.
  const cycles: string[] = [];
  for (const style of styles.values()) {
    const seen = new Set<string>([style.id]);
    let current = style.basedOn;
    while (current !== undefined) {
      if (seen.has(current)) {
        cycles.push(style.id);
        break;
      }
      seen.add(current);
      current = styles.get(current)?.basedOn;
    }
  }
  if (cycles.length > 0) {
    anomalies.push({
      code: 'STYLE_INHERITANCE_CYCLE',
      severity: 'minor',
      part,
      message: `Héritage cyclique de styles : héritage coupé (${String(cycles.length)} styles).`,
    });
  }
  const cyclic = new Set(cycles);

  const chain = (id: string | undefined): StyleDefinition[] => {
    const result: StyleDefinition[] = [];
    const seen = new Set<string>();
    let current = id;
    while (current !== undefined && !seen.has(current)) {
      seen.add(current);
      const style = styles.get(current);
      if (!style) {
        break;
      }
      result.unshift(style);
      current = cyclic.has(style.id) ? undefined : style.basedOn;
    }
    return result;
  };

  const sheet: StyleSheet = { styles, defaults, chain, cycles };
  if (defaultParagraphStyle !== undefined) {
    sheet.defaultParagraphStyle = defaultParagraphStyle;
  }
  return sheet;
}

export interface NumberingLevel {
  format: string;
  start: number;
  text: string;
}

export interface Numbering {
  /** numId → niveaux (après surcharges). */
  levels(numId: string, ilvl: number): NumberingLevel | undefined;
  abstractOf(numId: string): string | undefined;
  /** numId déclarant une reprise de numérotation (startOverride). */
  restarts(numId: string): boolean;
  known(numId: string): boolean;
}

export function readNumbering(root: XmlElement | undefined): Numbering {
  const abstracts = new Map<string, Map<number, NumberingLevel>>();
  const nums = new Map<string, { abstract: string; overrides: Map<number, number> }>();

  if (root) {
    for (const abstract of children(root, W, 'abstractNum')) {
      const id = attr(abstract, W, 'abstractNumId');
      if (id === undefined) {
        continue;
      }
      const levels = new Map<number, NumberingLevel>();
      for (const level of children(abstract, W, 'lvl')) {
        const ilvl = int(attr(level, W, 'ilvl')) ?? 0;
        const format = child(level, W, 'numFmt');
        const start = child(level, W, 'start');
        const text = child(level, W, 'lvlText');
        levels.set(ilvl, {
          format: (format ? attr(format, W, 'val') : undefined) ?? 'decimal',
          start: (start ? int(attr(start, W, 'val')) : undefined) ?? 1,
          text: (text ? attr(text, W, 'val') : undefined) ?? '',
        });
      }
      abstracts.set(id, levels);
    }
    for (const num of children(root, W, 'num')) {
      const id = attr(num, W, 'numId');
      const abstract = child(num, W, 'abstractNumId');
      const abstractId = abstract ? attr(abstract, W, 'val') : undefined;
      if (id === undefined || abstractId === undefined) {
        continue;
      }
      const overrides = new Map<number, number>();
      for (const override of children(num, W, 'lvlOverride')) {
        const ilvl = int(attr(override, W, 'ilvl')) ?? 0;
        const start = child(override, W, 'startOverride');
        const value = start ? int(attr(start, W, 'val')) : undefined;
        if (value !== undefined) {
          overrides.set(ilvl, value);
        }
      }
      nums.set(id, { abstract: abstractId, overrides });
    }
  }

  return {
    levels(numId, ilvl) {
      const num = nums.get(numId);
      const level = num ? abstracts.get(num.abstract)?.get(ilvl) : undefined;
      if (!num || !level) {
        return undefined;
      }
      const start = num.overrides.get(ilvl);
      return start === undefined ? level : { ...level, start };
    },
    abstractOf: (numId) => nums.get(numId)?.abstract,
    restarts: (numId) => (nums.get(numId)?.overrides.size ?? 0) > 0,
    known: (numId) => nums.has(numId),
  };
}
