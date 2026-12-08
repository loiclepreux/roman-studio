/**
 * Parcours des « histoires » OOXML (corps, cellules, notes, commentaires,
 * en-têtes, pieds de page, zones de texte) vers un modèle intermédiaire.
 *
 * Deux représentations des modifications suivies (TECH-018) :
 * - « final » : insertions incluses, suppressions exclues ;
 * - « original » : suppressions incluses, insertions exclues.
 * Aucune n'est choisie silencieusement : la politique est décidée à
 * l'activation (CRIT-125, CRIT-126).
 *
 * mc:AlternateContent : seul le premier mc:Choice est parcouru (le
 * mc:Fallback VML est une copie de repli) — pas de duplication du texte.
 */
import { NS, REL } from '../config.ts';
import {
  attr,
  child,
  children,
  descendants,
  isElement,
  textContent,
  type XmlElement,
} from '../xml/tree.ts';
import type { OoxmlPackage, PackageAnomaly, Relationship } from './package.ts';
import {
  readParaProps,
  readRunProps,
  type Numbering,
  type ParaProps,
  type RunProps,
  type StyleSheet,
} from './styles.ts';

const { w: W, r: R, wp: WP, a: A, m: M, v: V, o: O, mc: MC, wps: WPS } = NS;
const SVG_EXT = 'http://schemas.microsoft.com/office/drawing/2016/SVG/main';

export type Mode = 'final' | 'original';

export type Anchor =
  | { type: 'footnote' | 'endnote'; id: string }
  | { type: 'commentStart' | 'commentEnd' | 'commentRef'; id: string }
  | { type: 'bookmark'; name: string }
  | { type: 'image' | 'textbox' | 'equation' | 'ole' | 'shape' | 'link' | 'field'; index: number };

export type Inline =
  | { kind: 'text'; text: string; props: RunProps; styleId?: string }
  | { kind: 'break'; type: 'line' | 'column' }
  | { kind: 'page' }
  | { kind: 'anchor'; anchor: Anchor };

export type Container =
  { kind: 'flow' } | { kind: 'cell'; table: number; row: number; cell: number };

export interface WalkParagraph {
  index: number;
  styleId?: string;
  props: ParaProps;
  inlines: Inline[];
  container: Container;
  sectionBreak?: string;
  toc: boolean;
  hidden: boolean;
}

export interface WalkCell {
  gridSpan: number;
  vMerge?: 'restart' | 'continue';
  paragraphs: number[];
  tables: number[];
}

export interface WalkTable {
  index: number;
  parent?: { table: number; row: number; cell: number };
  styleId?: string;
  grid: number;
  rows: { cells: WalkCell[] }[];
}

export interface Story {
  name: string;
  paragraphs: WalkParagraph[];
  tables: WalkTable[];
}

export interface ImageRecord {
  story: string;
  relId?: string;
  relationship?: Relationship;
  linked: boolean;
  svgRelationship?: Relationship;
  name: string;
  alt: string;
  title: string;
  extentCx?: number;
  extentCy?: number;
  vml: boolean;
}

export interface LinkRecord {
  story: string;
  target: string;
  external: boolean;
  anchor?: string;
  text: string;
}

export interface FieldRecord {
  story: string;
  type: string;
  instruction: string;
  result: string;
}

export interface Collected {
  images: ImageRecord[];
  textboxes: Story[];
  equations: { story: string; text: string }[];
  links: LinkRecord[];
  fields: FieldRecord[];
  oles: { story: string; progId: string; relationship?: Relationship }[];
  shapes: number;
  bookmarks: { story: string; name: string }[];
  contentControls: number;
  revisions: {
    insertions: number;
    deletions: number;
    moves: number;
    formatting: number;
    authors: Set<string>;
  };
  hiddenRuns: number;
  symbols: number;
  columnBreaks: number;
  sections: {
    type: string;
    headers: { type: string; relId: string }[];
    footers: { type: string; relId: string }[];
  }[];
  anomalies: PackageAnomaly[];
}

export function emptyCollected(): Collected {
  return {
    images: [],
    textboxes: [],
    equations: [],
    links: [],
    fields: [],
    oles: [],
    shapes: 0,
    bookmarks: [],
    contentControls: 0,
    revisions: { insertions: 0, deletions: 0, moves: 0, formatting: 0, authors: new Set() },
    hiddenRuns: 0,
    symbols: 0,
    columnBreaks: 0,
    sections: [],
    anomalies: [],
  };
}

interface FieldFrame {
  instruction: string;
  phase: 'instr' | 'result';
  result: string;
  index?: number;
}

function fieldType(instruction: string): string {
  return /^\s*([A-Za-z]+)/u.exec(instruction)?.[1]?.toUpperCase() ?? 'UNKNOWN';
}

function mergeProps<T extends object>(...layers: T[]): T {
  return Object.assign({}, ...layers) as T;
}

/** Contexte de parcours d'une histoire. */
class StoryWalker {
  private readonly story: Story;
  private readonly fields: FieldFrame[] = [];
  private readonly tocDepth = { value: 0 };
  private current: WalkParagraph | undefined;
  private readonly linkStack: number[] = [];

  private readonly ctx: WalkContext & { rels: Map<string, Relationship> };

  constructor(ctx: WalkContext & { rels: Map<string, Relationship> }, name: string) {
    this.ctx = ctx;
    this.story = { name, paragraphs: [], tables: [] };
  }

  walkBlocks(elements: readonly XmlElement[], container: Container): Story {
    for (const element of elements) {
      this.block(element, container);
    }
    return this.story;
  }

  private block(element: XmlElement, container: Container): void {
    if (element.uri === W) {
      switch (element.local) {
        case 'p':
          this.paragraph(element, container);
          return;
        case 'tbl':
          this.table(element, container);
          return;
        case 'sdt': {
          this.ctx.collected.contentControls += 1;
          const toc = this.isTocSdt(element);
          if (toc) this.tocDepth.value += 1;
          for (const item of children(child(element, W, 'sdtContent') ?? element)) {
            this.block(item, container);
          }
          if (toc) this.tocDepth.value -= 1;
          return;
        }
        case 'customXml':
        case 'smartTag':
          for (const item of children(element)) this.block(item, container);
          return;
        case 'ins':
        case 'moveTo':
          if (
            this.revision(element, element.local === 'ins' ? 'insertions' : 'moves') &&
            this.ctx.mode === 'final'
          ) {
            for (const item of children(element)) this.block(item, container);
          }
          return;
        case 'del':
        case 'moveFrom':
          if (
            this.revision(element, element.local === 'del' ? 'deletions' : 'moves') &&
            this.ctx.mode === 'original'
          ) {
            for (const item of children(element)) this.block(item, container);
          }
          return;
        case 'bookmarkStart':
          this.bookmark(element);
          return;
        case 'sectPr':
          this.section(element);
          return;
        default:
          return;
      }
    }
    if (element.uri === MC && element.local === 'AlternateContent') {
      const choice = child(element, MC, 'Choice');
      for (const item of children(choice ?? element)) this.block(item, container);
      return;
    }
    if (element.uri === M && element.local === 'oMathPara') {
      // Équation de niveau bloc : paragraphe porteur implicite.
      this.paragraphFromInlines([element], container);
    }
  }

  private isTocSdt(element: XmlElement): boolean {
    const props = child(element, W, 'sdtPr');
    if (!props) return false;
    for (const item of descendants(props)) {
      if (
        item.local === 'docPartGallery' &&
        /table of contents/iu.test(attr(item, W, 'val') ?? '')
      ) {
        return true;
      }
    }
    return false;
  }

  private revision(
    element: XmlElement,
    kind: 'insertions' | 'deletions' | 'moves' | 'formatting',
  ): boolean {
    if (this.ctx.track) {
      this.ctx.collected.revisions[kind] += 1;
      const author = attr(element, W, 'author');
      if (author) this.ctx.collected.revisions.authors.add(author);
    }
    return true;
  }

  private section(sectPr: XmlElement): string {
    const typeElement = child(sectPr, W, 'type');
    const type = (typeElement ? attr(typeElement, W, 'val') : undefined) ?? 'nextPage';
    if (this.ctx.track && this.story.name === 'document') {
      const refs = (local: string): { type: string; relId: string }[] =>
        children(sectPr, W, local).map((reference) => ({
          type: attr(reference, W, 'type') ?? 'default',
          relId: attr(reference, R, 'id') ?? '',
        }));
      this.ctx.collected.sections.push({
        type,
        headers: refs('headerReference'),
        footers: refs('footerReference'),
      });
    }
    return type;
  }

  private bookmark(element: XmlElement): void {
    const name = attr(element, W, 'name');
    if (name !== undefined) {
      if (this.ctx.track) this.ctx.collected.bookmarks.push({ story: this.story.name, name });
      this.anchor({ type: 'bookmark', name });
    }
  }

  private paragraphFromInlines(elements: readonly XmlElement[], container: Container): void {
    const paragraph = this.open(undefined, container);
    for (const element of elements) this.inline(element, {}, false);
    this.close(paragraph);
  }

  private open(pPr: XmlElement | undefined, container: Container): WalkParagraph {
    const styleElement = pPr ? child(pPr, W, 'pStyle') : undefined;
    const styleId =
      (styleElement ? attr(styleElement, W, 'val') : undefined) ??
      this.ctx.styles.defaultParagraphStyle;
    const chain = this.ctx.styles.chain(styleId);
    const props = mergeProps<ParaProps>(
      this.ctx.styles.defaults.paragraph,
      ...chain.map((style) => style.paragraph),
      readParaProps(pPr),
    );
    if (styleId !== undefined && !this.ctx.styles.styles.has(styleId) && this.ctx.track) {
      this.ctx.collected.anomalies.push({
        code: 'STYLE_MISSING',
        severity: 'minor',
        part: this.story.name,
        message: 'Style de paragraphe référencé mais non défini.',
      });
    }
    const paragraph: WalkParagraph = {
      index: this.story.paragraphs.length,
      props,
      inlines: [],
      container,
      toc:
        this.tocDepth.value > 0 ||
        this.fields.some((field) => fieldType(field.instruction) === 'TOC'),
      hidden: false,
    };
    if (styleId !== undefined) paragraph.styleId = styleId;
    this.current = paragraph;
    return paragraph;
  }

  private close(paragraph: WalkParagraph): void {
    if (this.fields.some((field) => fieldType(field.instruction) === 'TOC')) {
      paragraph.toc = true;
    }
    this.story.paragraphs.push(paragraph);
    this.current = undefined;
  }

  private paragraph(element: XmlElement, container: Container): void {
    const pPr = child(element, W, 'pPr');
    const paragraph = this.open(pPr, container);
    const baseRun = mergeProps<RunProps>(
      this.ctx.styles.defaults.run,
      ...this.ctx.styles.chain(paragraph.styleId).map((style) => style.run),
    );
    if (pPr) {
      const markRevision =
        child(child(pPr, W, 'rPr') ?? pPr, W, 'ins') ??
        child(child(pPr, W, 'rPr') ?? pPr, W, 'del');
      if (markRevision) this.revision(markRevision, 'formatting');
      if (child(pPr, W, 'pPrChange'))
        this.revision(child(pPr, W, 'pPrChange') as XmlElement, 'formatting');
    }
    for (const item of children(element)) {
      if (item.uri === W && item.local === 'pPr') continue;
      this.inline(item, baseRun, false);
    }
    const sectPr = pPr ? child(pPr, W, 'sectPr') : undefined;
    if (sectPr) paragraph.sectionBreak = this.section(sectPr);
    this.close(paragraph);
  }

  private anchor(anchor: Anchor): void {
    this.current?.inlines.push({ kind: 'anchor', anchor });
  }

  private visible(): boolean {
    return this.fields.every((field) => field.phase === 'result');
  }

  private emitText(text: string, props: RunProps, styleId: string | undefined): void {
    if (text.length === 0 || !this.current) return;
    if (!this.visible()) {
      const field = this.fields.at(-1);
      if (field) field.instruction += text;
      return;
    }
    for (const field of this.fields) field.result += text;
    for (const link of this.linkStack) {
      const record = this.ctx.collected.links[link];
      if (record) record.text += text;
    }
    if (props.hidden) {
      this.current.hidden = true;
      if (this.ctx.track) this.ctx.collected.hiddenRuns += 1;
    }
    const inline: Inline = { kind: 'text', text, props };
    if (styleId !== undefined) inline.styleId = styleId;
    this.current.inlines.push(inline);
  }

  private inline(element: XmlElement, baseRun: RunProps, deleted: boolean): void {
    if (element.uri === MC && element.local === 'AlternateContent') {
      const choice = child(element, MC, 'Choice');
      for (const item of children(choice ?? element)) this.inline(item, baseRun, deleted);
      return;
    }
    if (element.uri === M && (element.local === 'oMath' || element.local === 'oMathPara')) {
      const text = [...descendants(element)]
        .filter((item) => item.uri === M && item.local === 't')
        .map((item) => textContent(item))
        .join('');
      if (this.ctx.track) this.ctx.collected.equations.push({ story: this.story.name, text });
      this.anchor({ type: 'equation', index: this.ctx.collected.equations.length - 1 });
      return;
    }
    if (element.uri !== W) return;

    switch (element.local) {
      case 'r':
        this.run(element, baseRun, deleted);
        return;
      case 'hyperlink': {
        const relId = attr(element, R, 'id');
        const anchorName = attr(element, W, 'anchor');
        const relationship = relId ? this.ctx.rels.get(relId) : undefined;
        const record: LinkRecord = {
          story: this.story.name,
          target: relationship?.target ?? (anchorName !== undefined ? `#${anchorName}` : ''),
          external: relationship?.external ?? false,
          text: '',
        };
        if (anchorName !== undefined) record.anchor = anchorName;
        let index = -1;
        if (this.ctx.track) {
          this.ctx.collected.links.push(record);
          index = this.ctx.collected.links.length - 1;
          this.anchor({ type: 'link', index });
          this.linkStack.push(index);
        }
        for (const item of children(element)) this.inline(item, baseRun, deleted);
        if (index >= 0) this.linkStack.pop();
        return;
      }
      case 'ins':
      case 'moveTo':
        this.revision(element, element.local === 'ins' ? 'insertions' : 'moves');
        if (this.ctx.mode === 'final')
          for (const item of children(element)) this.inline(item, baseRun, deleted);
        return;
      case 'del':
      case 'moveFrom':
        this.revision(element, element.local === 'del' ? 'deletions' : 'moves');
        if (this.ctx.mode === 'original')
          for (const item of children(element)) this.inline(item, baseRun, true);
        return;
      case 'fldSimple': {
        const instruction = attr(element, W, 'instr') ?? '';
        const frame: FieldFrame = { instruction, phase: 'result', result: '' };
        this.fields.push(frame);
        if (this.current && fieldType(instruction) === 'TOC') this.current.toc = true;
        for (const item of children(element)) this.inline(item, baseRun, deleted);
        this.fields.pop();
        this.recordField(frame);
        return;
      }
      case 'smartTag':
      case 'customXml':
        for (const item of children(element)) this.inline(item, baseRun, deleted);
        return;
      case 'sdt':
        this.ctx.collected.contentControls += this.ctx.track ? 1 : 0;
        for (const item of children(child(element, W, 'sdtContent') ?? element))
          this.inline(item, baseRun, deleted);
        return;
      case 'bookmarkStart':
        this.bookmark(element);
        return;
      case 'commentRangeStart':
        this.anchor({ type: 'commentStart', id: attr(element, W, 'id') ?? '' });
        return;
      case 'commentRangeEnd':
        this.anchor({ type: 'commentEnd', id: attr(element, W, 'id') ?? '' });
        return;
      default:
        return;
    }
  }

  private recordField(frame: FieldFrame): void {
    if (!this.ctx.track) return;
    this.ctx.collected.fields.push({
      story: this.story.name,
      type: fieldType(frame.instruction),
      instruction: frame.instruction.trim(),
      result: frame.result,
    });
    this.anchor({ type: 'field', index: this.ctx.collected.fields.length - 1 });
  }

  private run(element: XmlElement, baseRun: RunProps, deleted: boolean): void {
    const rPr = child(element, W, 'rPr');
    const styleElement = rPr ? child(rPr, W, 'rStyle') : undefined;
    const styleId = styleElement ? attr(styleElement, W, 'val') : undefined;
    if (rPr && child(rPr, W, 'rPrChange'))
      this.revision(child(rPr, W, 'rPrChange') as XmlElement, 'formatting');
    const props = mergeProps<RunProps>(
      baseRun,
      ...this.ctx.styles.chain(styleId).map((style) => style.run),
      readRunProps(rPr),
    );

    for (const item of children(element)) {
      if (item.uri === MC && item.local === 'AlternateContent') {
        const choice = child(item, MC, 'Choice');
        for (const inner of children(choice ?? item))
          this.runContent(inner, props, styleId, deleted);
        continue;
      }
      this.runContent(item, props, styleId, deleted);
    }
  }

  private runContent(
    item: XmlElement,
    props: RunProps,
    styleId: string | undefined,
    deleted: boolean,
  ): void {
    if (item.uri !== W) return;
    switch (item.local) {
      case 't':
        if (!deleted) this.emitText(textContent(item), props, styleId);
        return;
      case 'delText':
        if (deleted) this.emitText(textContent(item), props, styleId);
        return;
      case 'instrText':
      case 'delInstrText': {
        const field = this.fields.at(-1);
        if (field && field.phase === 'instr') field.instruction += textContent(item);
        return;
      }
      case 'tab':
      case 'ptab':
        this.emitText('\t', props, styleId);
        return;
      case 'noBreakHyphen':
        this.emitText('‑', props, styleId);
        return;
      case 'softHyphen':
        this.emitText('­', props, styleId);
        return;
      case 'sym': {
        const code = Number.parseInt(attr(item, W, 'char') ?? '', 16);
        if (Number.isFinite(code)) {
          if (this.ctx.track) this.ctx.collected.symbols += 1;
          this.emitText(String.fromCodePoint(code), props, styleId);
        }
        return;
      }
      case 'cr':
        if (this.visible()) this.current?.inlines.push({ kind: 'break', type: 'line' });
        return;
      case 'br': {
        if (!this.visible()) return;
        const type = attr(item, W, 'type') ?? 'textWrapping';
        if (type === 'page') {
          this.current?.inlines.push({ kind: 'page' });
        } else {
          if (type === 'column' && this.ctx.track) this.ctx.collected.columnBreaks += 1;
          this.current?.inlines.push({
            kind: 'break',
            type: type === 'column' ? 'column' : 'line',
          });
        }
        return;
      }
      case 'fldChar': {
        const type = attr(item, W, 'fldCharType');
        if (type === 'begin') {
          this.fields.push({ instruction: '', phase: 'instr', result: '' });
        } else if (type === 'separate') {
          const field = this.fields.at(-1);
          if (field) {
            field.phase = 'result';
            if (this.current && fieldType(field.instruction) === 'TOC') this.current.toc = true;
          }
        } else if (type === 'end') {
          const field = this.fields.pop();
          if (field) {
            field.phase = 'result';
            this.recordField(field);
          }
        }
        return;
      }
      case 'pgNum':
        if (this.ctx.track) {
          this.ctx.collected.fields.push({
            story: this.story.name,
            type: 'PAGE',
            instruction: 'PAGE',
            result: '',
          });
        }
        return;
      case 'footnoteReference':
      case 'endnoteReference':
        this.anchor({
          type: item.local === 'footnoteReference' ? 'footnote' : 'endnote',
          id: attr(item, W, 'id') ?? '',
        });
        return;
      case 'commentReference':
        this.anchor({ type: 'commentRef', id: attr(item, W, 'id') ?? '' });
        return;
      case 'drawing':
        this.drawing(item);
        return;
      case 'pict':
        this.vml(item);
        return;
      case 'object':
        this.object(item);
        return;
      default:
        return;
    }
  }

  private image(record: ImageRecord): void {
    if (!this.ctx.track) return;
    this.ctx.collected.images.push(record);
    this.anchor({ type: 'image', index: this.ctx.collected.images.length - 1 });
  }

  private textbox(content: XmlElement): void {
    const walker = new StoryWalker(this.ctx, `${this.story.name}#textbox`);
    const story = walker.walkBlocks(children(content), { kind: 'flow' });
    if (!this.ctx.track) return;
    this.ctx.collected.textboxes.push(story);
    this.anchor({ type: 'textbox', index: this.ctx.collected.textboxes.length - 1 });
  }

  private shape(): void {
    if (!this.ctx.track) return;
    this.ctx.collected.shapes += 1;
    this.anchor({ type: 'shape', index: this.ctx.collected.shapes - 1 });
  }

  private drawing(drawing: XmlElement): void {
    const holder = child(drawing, WP, 'inline') ?? child(drawing, WP, 'anchor');
    if (!holder) return;
    const docPr = child(holder, WP, 'docPr');
    const extent = child(holder, WP, 'extent');
    let found = false;

    for (const item of descendants(holder)) {
      if (item.uri === A && item.local === 'blip') {
        found = true;
        const embed = attr(item, R, 'embed');
        const link = attr(item, R, 'link');
        const relId = embed ?? link;
        const record: ImageRecord = {
          story: this.story.name,
          linked: embed === undefined && link !== undefined,
          name: docPr ? (attr(docPr, '', 'name') ?? '') : '',
          alt: docPr ? (attr(docPr, '', 'descr') ?? '') : '',
          title: docPr ? (attr(docPr, '', 'title') ?? '') : '',
          vml: false,
        };
        if (relId !== undefined) {
          record.relId = relId;
          const relationship = this.ctx.rels.get(relId);
          if (relationship) record.relationship = relationship;
        }
        const svg = [...descendants(item)].find(
          (node) => node.local === 'svgBlip' && node.uri.startsWith(SVG_EXT),
        );
        const svgId = svg ? attr(svg, R, 'embed') : undefined;
        const svgRelationship = svgId ? this.ctx.rels.get(svgId) : undefined;
        if (svgRelationship) record.svgRelationship = svgRelationship;
        if (extent) {
          record.extentCx = Number(attr(extent, '', 'cx') ?? 0);
          record.extentCy = Number(attr(extent, '', 'cy') ?? 0);
        }
        this.image(record);
      } else if (item.uri === WPS && item.local === 'txbx') {
        found = true;
        const content = child(item, W, 'txbxContent');
        if (content) this.textbox(content);
      } else if (item.uri === WPS && item.local === 'wsp' && !child(item, WPS, 'txbx')) {
        found = true;
        this.shape();
      }
    }
    if (!found) this.shape();
  }

  private vml(pict: XmlElement): void {
    let found = false;
    for (const item of descendants(pict)) {
      if (item.uri === V && item.local === 'textbox') {
        const content = child(item, W, 'txbxContent');
        if (content) {
          found = true;
          this.textbox(content);
        }
      } else if (item.uri === V && item.local === 'imagedata') {
        const relId = attr(item, R, 'id');
        if (relId !== undefined) {
          found = true;
          const record: ImageRecord = {
            story: this.story.name,
            relId,
            linked: false,
            name: '',
            alt: attr(item, O, 'title') ?? '',
            title: '',
            vml: true,
          };
          const relationship = this.ctx.rels.get(relId);
          if (relationship) record.relationship = relationship;
          this.image(record);
        }
      }
    }
    if (!found) this.shape();
  }

  private object(object: XmlElement): void {
    for (const item of descendants(object)) {
      if (item.uri === O && item.local === 'OLEObject') {
        const relId = attr(item, R, 'id');
        const record: Collected['oles'][number] = {
          story: this.story.name,
          progId: attr(item, '', 'ProgID') ?? '',
        };
        const relationship = relId ? this.ctx.rels.get(relId) : undefined;
        if (relationship) record.relationship = relationship;
        if (this.ctx.track) {
          this.ctx.collected.oles.push(record);
          this.anchor({ type: 'ole', index: this.ctx.collected.oles.length - 1 });
        }
        return;
      }
    }
    this.shape();
  }

  private table(element: XmlElement, container: Container): void {
    const index = this.story.tables.length;
    const tblPr = child(element, W, 'tblPr');
    const styleElement = tblPr ? child(tblPr, W, 'tblStyle') : undefined;
    const grid = children(child(element, W, 'tblGrid') ?? element, W, 'gridCol').length;
    const table: WalkTable = { index, grid, rows: [] };
    const styleId = styleElement ? attr(styleElement, W, 'val') : undefined;
    if (styleId !== undefined) table.styleId = styleId;
    if (container.kind === 'cell')
      table.parent = { table: container.table, row: container.row, cell: container.cell };
    this.story.tables.push(table);

    const rows = this.flatten(element, 'tr');
    rows.forEach((row, rowIndex) => {
      const cells: WalkCell[] = [];
      table.rows.push({ cells });
      this.flatten(row, 'tc').forEach((cell, cellIndex) => {
        const tcPr = child(cell, W, 'tcPr');
        const span = tcPr ? child(tcPr, W, 'gridSpan') : undefined;
        const merge = tcPr ? child(tcPr, W, 'vMerge') : undefined;
        const record: WalkCell = {
          gridSpan: Math.max(
            1,
            Number.parseInt((span ? attr(span, W, 'val') : undefined) ?? '1', 10) || 1,
          ),
          paragraphs: [],
          tables: [],
        };
        if (merge) record.vMerge = attr(merge, W, 'val') === 'restart' ? 'restart' : 'continue';
        cells.push(record);
        const cellContainer: Container = {
          kind: 'cell',
          table: index,
          row: rowIndex,
          cell: cellIndex,
        };
        const firstParagraph = this.story.paragraphs.length;
        const firstTable = this.story.tables.length;
        for (const item of children(cell)) {
          if (item.uri === W && item.local === 'tcPr') continue;
          this.block(item, cellContainer);
        }
        for (let p = firstParagraph; p < this.story.paragraphs.length; p += 1) {
          const paragraph = this.story.paragraphs[p];
          if (
            paragraph &&
            paragraph.container.kind === 'cell' &&
            paragraph.container.table === index
          ) {
            record.paragraphs.push(p);
          }
        }
        for (let t = firstTable; t < this.story.tables.length; t += 1) {
          if (this.story.tables[t]?.parent?.table === index) record.tables.push(t);
        }
      });
      const width = cells.reduce((sum, cell) => sum + cell.gridSpan, 0);
      if (grid > 0 && width !== grid && this.ctx.track) {
        this.ctx.collected.anomalies.push({
          code: 'TABLE_STRUCTURE_INCONSISTENT',
          severity: 'major',
          part: this.story.name,
          message: 'Ligne de tableau incohérente avec la grille déclarée.',
        });
      }
    });
  }

  /** Lignes ou cellules, y compris celles enveloppées (sdt, customXml, révisions). */
  private flatten(element: XmlElement, local: 'tr' | 'tc'): XmlElement[] {
    const result: XmlElement[] = [];
    for (const item of children(element)) {
      if (item.uri !== W) continue;
      if (item.local === local) {
        result.push(item);
      } else if (item.local === 'sdt') {
        result.push(...this.flatten(child(item, W, 'sdtContent') ?? item, local));
      } else if (item.local === 'customXml') {
        result.push(...this.flatten(item, local));
      } else if (
        item.local !== 'tblPr' &&
        item.local !== 'tblGrid' &&
        item.local !== 'trPr' &&
        item.local !== 'tcPr' &&
        item.local !== 'tblPrEx'
      ) {
        if (this.ctx.track) {
          this.ctx.collected.anomalies.push({
            code: 'TABLE_STRUCTURE_INCONSISTENT',
            severity: 'major',
            part: this.story.name,
            message: 'Élément inattendu dans la structure d’un tableau.',
          });
        }
      }
    }
    return result;
  }
}

export interface WalkContext {
  mode: Mode;
  styles: StyleSheet;
  numbering: Numbering;
  collected: Collected;
  track: boolean;
}

export async function walkStory(
  pkg: OoxmlPackage,
  part: string,
  name: string,
  blocks: readonly XmlElement[],
  context: WalkContext,
): Promise<Story> {
  const rels = await pkg.relationships(part);
  const walker = new StoryWalker({ ...context, rels }, name);
  return walker.walkBlocks(blocks, { kind: 'flow' });
}

/** Relations utiles du document principal, par type. */
export function relationshipsOfType(rels: Map<string, Relationship>, type: string): Relationship[] {
  return [...rels.values()].filter((relationship) => relationship.type === type);
}

export { REL, isElement };
