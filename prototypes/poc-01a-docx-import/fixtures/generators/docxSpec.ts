/**
 * Générateur OOXML local (origine « OOXML locaux », CORPUS-018).
 *
 * Totalement indépendant de l'importeur évalué : aucun import de src/.
 * Une spécification décrit le document ; elle sert à la fois à écrire
 * le DOCX et à calculer l'oracle (fixtures/generators/oracle.ts).
 * Sortie déterministe : mêmes parties, même ZIP octet pour octet.
 */
import { buildZip } from '../../../poc-05-backup/tests/zipBuilder.ts';

export const GENERATOR_VERSION = '1.0.0';

export interface Fmt {
  b?: boolean;
  i?: boolean;
  u?: boolean;
  s?: boolean;
  ds?: boolean;
  sup?: boolean;
  sub?: boolean;
  font?: string;
  size?: number;
  color?: string;
  hl?: string;
  hidden?: boolean;
  rStyle?: string;
}

export type SRun =
  | ({ t: string; fmtChange?: boolean } & Fmt)
  | { tab: true }
  | { br: true }
  | { cr: true }
  | { page: true }
  | { col: true }
  | { soft: true }
  | { nbh: true }
  | { sym: string }
  | { note: 'foot' | 'end'; id: number }
  | { image: number }
  | { commentStart: number }
  | { commentEnd: number }
  | { commentRef: number }
  | { bookmark: string; id: number }
  | { ins: SRun[]; author: string }
  | { del: SRun[]; author: string }
  | { moveFrom: SRun[]; author: string }
  | { moveTo: SRun[]; author: string }
  | { field: string; result: SRun[]; simple?: boolean }
  | { link: string; external: boolean; runs: SRun[] }
  | { textbox: SPara[] }
  | { math: string }
  | { shape: true }
  | { ole: string };

export interface SPara {
  style?: string;
  runs: SRun[];
  align?: string;
  indLeft?: number;
  firstLine?: number;
  spacing?: { before?: number; after?: number; line?: number };
  num?: { id: number; lvl: number };
  pageBreakBefore?: boolean;
  section?: 'nextPage' | 'continuous' | 'evenPage' | 'oddPage';
  keepNext?: boolean;
  /** Révision de la marque de paragraphe (formatage). */
  pPrChange?: boolean;
}

export interface STable {
  table: true;
  style?: string;
  grid: number;
  rows: { cells: { content: SBlock[]; span?: number; vmerge?: 'restart' | 'continue' }[] }[];
}

export interface SSdt {
  sdt: SBlock[];
  toc?: boolean;
}

export interface SBlockRevision {
  blockIns: SPara[];
  author: string;
}

export type SBlock = SPara | STable | SSdt;

export interface SStyle {
  id: string;
  name: string;
  type: 'paragraph' | 'character' | 'table';
  basedOn?: string;
  outline?: number;
  custom?: boolean;
  fmt?: Fmt;
  align?: string;
}

export interface SNumbering {
  id: number;
  abstract: number;
  levels: { fmt: string; start?: number }[];
  restart?: number;
}

export interface SImage {
  part: string;
  bytes: Buffer;
  alt?: string;
  title?: string;
  cx?: number;
  cy?: number;
  external?: string;
  /** Image SVG avec repli PNG (extension Office 2016). */
  svgPart?: string;
  svgBytes?: Buffer;
  /** Relation déclarée mais partie absente (XML-012). */
  omitPart?: boolean;
}

export interface DocSpec {
  blocks: SBlock[];
  styles?: SStyle[];
  numbering?: SNumbering[];
  footnotes?: { id: number; paras: SPara[] }[];
  endnotes?: { id: number; paras: SPara[] }[];
  comments?: { id: number; author: string; initials?: string; paras: SPara[] }[];
  headers?: { type?: string; paras: SPara[] }[];
  footers?: { type?: string; paras: SPara[] }[];
  images?: SImage[];
  core?: Record<string, string>;
  custom?: Record<string, string>;
  app?: string;
  settings?: { protection?: string; writeProtection?: boolean; trackRevisions?: boolean };
  macros?: boolean;
  oleParts?: string[];
}

const NS = {
  w: 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
  r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
  wp: 'http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing',
  a: 'http://schemas.openxmlformats.org/drawingml/2006/main',
  pic: 'http://schemas.openxmlformats.org/drawingml/2006/picture',
  m: 'http://schemas.openxmlformats.org/officeDocument/2006/math',
  v: 'urn:schemas-microsoft-com:vml',
  o: 'urn:schemas-microsoft-com:office:office',
  mc: 'http://schemas.openxmlformats.org/markup-compatibility/2006',
  wps: 'http://schemas.microsoft.com/office/word/2010/wordprocessingShape',
};
const DECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const ROOT_NS = Object.entries(NS)
  .map(([prefix, uri]) => `xmlns:${prefix}="${uri}"`)
  .join(' ');
const RELS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

export function escapeXml(text: string): string {
  return text
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;');
}

function rPr(fmt: Fmt, change?: boolean): string {
  const parts: string[] = [];
  if (fmt.rStyle) parts.push(`<w:rStyle w:val="${escapeXml(fmt.rStyle)}"/>`);
  if (fmt.font)
    parts.push(`<w:rFonts w:ascii="${escapeXml(fmt.font)}" w:hAnsi="${escapeXml(fmt.font)}"/>`);
  if (fmt.b) parts.push('<w:b/>');
  if (fmt.b === false) parts.push('<w:b w:val="0"/>');
  if (fmt.i) parts.push('<w:i/>');
  if (fmt.i === false) parts.push('<w:i w:val="0"/>');
  if (fmt.s) parts.push('<w:strike/>');
  if (fmt.s === false) parts.push('<w:strike w:val="0"/>');
  if (fmt.ds) parts.push('<w:dstrike/>');
  if (fmt.hidden) parts.push('<w:vanish/>');
  if (fmt.color) parts.push(`<w:color w:val="${fmt.color}"/>`);
  if (fmt.size) parts.push(`<w:sz w:val="${String(fmt.size)}"/>`);
  if (fmt.hl) parts.push(`<w:highlight w:val="${fmt.hl}"/>`);
  if (fmt.u) parts.push('<w:u w:val="single"/>');
  if (fmt.u === false) parts.push('<w:u w:val="none"/>');
  if (fmt.sup) parts.push('<w:vertAlign w:val="superscript"/>');
  if (fmt.sub) parts.push('<w:vertAlign w:val="subscript"/>');
  if (change)
    parts.push(
      '<w:rPrChange w:id="900" w:author="Relecteur fictif" w:date="2026-01-01T00:00:00Z"><w:rPr/></w:rPrChange>',
    );
  return parts.length > 0 ? `<w:rPr>${parts.join('')}</w:rPr>` : '';
}

function t(text: string, tag = 't'): string {
  return `<w:${tag} xml:space="preserve">${escapeXml(text)}</w:${tag}>`;
}

class Writer {
  readonly rels: { id: string; type: string; target: string; external?: boolean }[] = [];
  private relSeq = 0;
  private idSeq = 1000;
  private readonly imageRels = new Map<number, { id: string; svgId?: string }>();
  readonly spec: DocSpec;

  constructor(spec: DocSpec) {
    this.spec = spec;
  }

  rel(type: string, target: string, external = false): string {
    this.relSeq += 1;
    const id = `rId${String(this.relSeq)}`;
    const record: { id: string; type: string; target: string; external?: boolean } = {
      id,
      type,
      target,
    };
    if (external) record.external = true;
    this.rels.push(record);
    return id;
  }

  imageRel(index: number): { id: string; svgId?: string } {
    const existing = this.imageRels.get(index);
    if (existing) return existing;
    const image = this.spec.images?.[index];
    if (!image) throw new Error('image inconnue');
    const id = image.external
      ? this.rel(`${RELS}/image`, image.external, true)
      : this.rel(`${RELS}/image`, image.part.replace(/^word\//u, ''));
    const record: { id: string; svgId?: string } = { id };
    if (image.svgPart)
      record.svgId = this.rel(`${RELS}/image`, image.svgPart.replace(/^word\//u, ''));
    this.imageRels.set(index, record);
    return record;
  }

  run(run: SRun, deleted = false): string {
    if ('t' in run)
      return `<w:r>${rPr(run, run.fmtChange)}${t(run.t, deleted ? 'delText' : 't')}</w:r>`;
    if ('tab' in run) return '<w:r><w:tab/></w:r>';
    if ('br' in run) return '<w:r><w:br/></w:r>';
    if ('cr' in run) return '<w:r><w:cr/></w:r>';
    if ('page' in run) return '<w:r><w:br w:type="page"/></w:r>';
    if ('col' in run) return '<w:r><w:br w:type="column"/></w:r>';
    if ('soft' in run) return '<w:r><w:softHyphen/></w:r>';
    if ('nbh' in run) return '<w:r><w:noBreakHyphen/></w:r>';
    if ('sym' in run) return `<w:r><w:sym w:font="Symbol" w:char="${run.sym}"/></w:r>`;
    if ('note' in run)
      return run.note === 'foot'
        ? `<w:r><w:rPr><w:rStyle w:val="FootnoteReference"/></w:rPr><w:footnoteReference w:id="${String(run.id)}"/></w:r>`
        : `<w:r><w:endnoteReference w:id="${String(run.id)}"/></w:r>`;
    if ('commentStart' in run) return `<w:commentRangeStart w:id="${String(run.commentStart)}"/>`;
    if ('commentEnd' in run) return `<w:commentRangeEnd w:id="${String(run.commentEnd)}"/>`;
    if ('commentRef' in run)
      return `<w:r><w:commentReference w:id="${String(run.commentRef)}"/></w:r>`;
    if ('bookmark' in run)
      return `<w:bookmarkStart w:id="${String(run.id)}" w:name="${escapeXml(run.bookmark)}"/><w:bookmarkEnd w:id="${String(run.id)}"/>`;
    if ('ins' in run)
      return `<w:ins w:id="${String(++this.idSeq)}" w:author="${escapeXml(run.author)}" w:date="2026-01-01T00:00:00Z">${run.ins.map((item) => this.run(item, deleted)).join('')}</w:ins>`;
    if ('del' in run)
      return `<w:del w:id="${String(++this.idSeq)}" w:author="${escapeXml(run.author)}" w:date="2026-01-01T00:00:00Z">${run.del.map((item) => this.run(item, true)).join('')}</w:del>`;
    if ('moveFrom' in run)
      return `<w:moveFrom w:id="${String(++this.idSeq)}" w:author="${escapeXml(run.author)}" w:date="2026-01-01T00:00:00Z">${run.moveFrom.map((item) => this.run(item, true)).join('')}</w:moveFrom>`;
    if ('moveTo' in run)
      return `<w:moveTo w:id="${String(++this.idSeq)}" w:author="${escapeXml(run.author)}" w:date="2026-01-01T00:00:00Z">${run.moveTo.map((item) => this.run(item, deleted)).join('')}</w:moveTo>`;
    if ('field' in run) {
      const result = run.result.map((item) => this.run(item, deleted)).join('');
      if (run.simple)
        return `<w:fldSimple w:instr="${escapeXml(run.field)}">${result}</w:fldSimple>`;
      return `<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r>${t(run.field, 'instrText')}</w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>${result}<w:r><w:fldChar w:fldCharType="end"/></w:r>`;
    }
    if ('link' in run) {
      const runs = run.runs.map((item) => this.run(item, deleted)).join('');
      if (!run.external)
        return `<w:hyperlink w:anchor="${escapeXml(run.link)}">${runs}</w:hyperlink>`;
      return `<w:hyperlink r:id="${this.rel(`${RELS}/hyperlink`, run.link, true)}">${runs}</w:hyperlink>`;
    }
    if ('image' in run) {
      const image = this.spec.images?.[run.image];
      const rel = this.imageRel(run.image);
      const id = ++this.idSeq;
      const svg = rel.svgId
        ? `<a:extLst><a:ext uri="{96DAC541-7B7A-43D3-8B79-37D633B846F1}"><asvg:svgBlip xmlns:asvg="http://schemas.microsoft.com/office/drawing/2016/SVG/main" r:embed="${rel.svgId}"/></a:ext></a:extLst>`
        : '';
      const blip = image?.external
        ? `<a:blip r:link="${rel.id}"/>`
        : `<a:blip r:embed="${rel.id}">${svg}</a:blip>`;
      return `<w:r><w:drawing><wp:inline><wp:extent cx="${String(image?.cx ?? 952500)}" cy="${String(image?.cy ?? 952500)}"/><wp:docPr id="${String(id)}" name="Image ${String(id)}" descr="${escapeXml(image?.alt ?? '')}" title="${escapeXml(image?.title ?? '')}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${String(id)}" name="p"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill>${blip}</pic:blipFill><pic:spPr/></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;
    }
    if ('textbox' in run) {
      const content = run.textbox.map((para) => this.para(para)).join('');
      const fallback = `<mc:Fallback><w:pict><v:shape><v:textbox><w:txbxContent>${content}</w:txbxContent></v:textbox></v:shape></w:pict></mc:Fallback>`;
      return `<w:r><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing><wp:anchor><wp:extent cx="900000" cy="400000"/><wp:docPr id="${String(++this.idSeq)}" name="Zone"/><a:graphic><a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:txbx><w:txbxContent>${content}</w:txbxContent></wps:txbx></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></mc:Choice>${fallback}</mc:AlternateContent></w:r>`;
    }
    if ('math' in run) return `<m:oMath><m:r><m:t>${escapeXml(run.math)}</m:t></m:r></m:oMath>`;
    if ('shape' in run)
      return `<w:r><w:drawing><wp:anchor><wp:extent cx="1" cy="1"/><wp:docPr id="${String(++this.idSeq)}" name="Forme"/><a:graphic><a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape"><wps:wsp><wps:spPr/></wps:wsp></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>`;
    // OLE inerte : aucun contenu exécutable, seulement la structure.
    const oleRel = this.rel(`${RELS}/oleObject`, `embeddings/oleObject${String(++this.idSeq)}.bin`);
    return `<w:r><w:object><v:shape id="ole${String(this.idSeq)}"/><o:OLEObject Type="Embed" ProgID="${escapeXml(run.ole)}" r:id="${oleRel}"/></w:object></w:r>`;
  }

  para(para: SPara, sectPr = ''): string {
    const props: string[] = [];
    if (para.style) props.push(`<w:pStyle w:val="${escapeXml(para.style)}"/>`);
    if (para.keepNext) props.push('<w:keepNext/>');
    if (para.pageBreakBefore) props.push('<w:pageBreakBefore/>');
    if (para.num)
      props.push(
        `<w:numPr><w:ilvl w:val="${String(para.num.lvl)}"/><w:numId w:val="${String(para.num.id)}"/></w:numPr>`,
      );
    if (para.spacing) {
      const s = para.spacing;
      props.push(
        `<w:spacing${s.before !== undefined ? ` w:before="${String(s.before)}"` : ''}${s.after !== undefined ? ` w:after="${String(s.after)}"` : ''}${s.line !== undefined ? ` w:line="${String(s.line)}"` : ''}/>`,
      );
    }
    if (para.indLeft !== undefined || para.firstLine !== undefined) {
      props.push(
        `<w:ind${para.indLeft !== undefined ? ` w:left="${String(para.indLeft)}"` : ''}${para.firstLine !== undefined ? ` w:firstLine="${String(para.firstLine)}"` : ''}/>`,
      );
    }
    if (para.align) props.push(`<w:jc w:val="${para.align}"/>`);
    if (para.section) props.push(`<w:sectPr><w:type w:val="${para.section}"/></w:sectPr>`);
    if (para.pPrChange)
      props.push(
        '<w:pPrChange w:id="901" w:author="Relecteur fictif" w:date="2026-01-01T00:00:00Z"><w:pPr/></w:pPrChange>',
      );
    props.push(sectPr);
    const pPr = props.join('') ? `<w:pPr>${props.join('')}</w:pPr>` : '';
    return `<w:p>${pPr}${para.runs.map((run) => this.run(run)).join('')}</w:p>`;
  }

  block(block: SBlock): string {
    if ('table' in block) {
      const grid = Array.from({ length: block.grid }, () => '<w:gridCol w:w="2000"/>').join('');
      const rows = block.rows
        .map(
          (row) =>
            `<w:tr>${row.cells
              .map((cell) => {
                const tcPr = `${cell.span && cell.span > 1 ? `<w:gridSpan w:val="${String(cell.span)}"/>` : ''}${cell.vmerge ? `<w:vMerge${cell.vmerge === 'restart' ? ' w:val="restart"' : ''}/>` : ''}`;
                const content = cell.content.map((item) => this.block(item)).join('');
                // Une cellule doit se terminer par un paragraphe.
                const last = cell.content.at(-1);
                const tail = !last || 'table' in last || 'sdt' in last ? '<w:p/>' : '';
                return `<w:tc>${tcPr ? `<w:tcPr>${tcPr}</w:tcPr>` : ''}${content}${tail}</w:tc>`;
              })
              .join('')}</w:tr>`,
        )
        .join('');
      const style = block.style ? `<w:tblStyle w:val="${escapeXml(block.style)}"/>` : '';
      return `<w:tbl><w:tblPr>${style}<w:tblW w:w="0" w:type="auto"/></w:tblPr><w:tblGrid>${grid}</w:tblGrid>${rows}</w:tbl>`;
    }
    if ('sdt' in block) {
      const gallery = block.toc
        ? '<w:docPartObj><w:docPartGallery w:val="Table of Contents"/><w:docPartUnique/></w:docPartObj>'
        : '';
      return `<w:sdt><w:sdtPr>${gallery}</w:sdtPr><w:sdtContent>${block.sdt.map((item) => this.block(item)).join('')}</w:sdtContent></w:sdt>`;
    }
    return this.para(block);
  }
}

function relsXml(
  rels: readonly { id: string; type: string; target: string; external?: boolean }[],
): string {
  return `${DECL}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${rels
    .map(
      (rel) =>
        `<Relationship Id="${rel.id}" Type="${rel.type}" Target="${escapeXml(rel.target)}"${rel.external ? ' TargetMode="External"' : ''}/>`,
    )
    .join('')}</Relationships>`;
}

function fmtXml(fmt: Fmt | undefined): string {
  return fmt ? rPr(fmt) : '';
}

/** Parties OOXML du document (modifiables pour les variantes négatives). */
export function buildParts(spec: DocSpec): Map<string, Buffer> {
  const writer = new Writer(spec);
  const parts = new Map<string, Buffer>();
  const put = (name: string, content: string | Buffer): void => {
    parts.set(name, typeof content === 'string' ? Buffer.from(content, 'utf8') : content);
  };
  const overrides: [string, string][] = [];
  const mainType = spec.macros
    ? 'application/vnd.ms-word.document.macroEnabled.main+xml'
    : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml';
  overrides.push(['/word/document.xml', mainType]);

  writer.rel(`${RELS}/styles`, 'styles.xml');
  writer.rel(`${RELS}/settings`, 'settings.xml');

  const styles = (spec.styles ?? [])
    .map((style) => {
      const pPr = `${style.outline !== undefined ? `<w:outlineLvl w:val="${String(style.outline)}"/>` : ''}${style.align ? `<w:jc w:val="${style.align}"/>` : ''}`;
      return `<w:style w:type="${style.type}" w:styleId="${escapeXml(style.id)}"${style.custom ? ' w:customStyle="1"' : ''}><w:name w:val="${escapeXml(style.name)}"/>${style.basedOn ? `<w:basedOn w:val="${escapeXml(style.basedOn)}"/>` : ''}${pPr ? `<w:pPr>${pPr}</w:pPr>` : ''}${fmtXml(style.fmt)}</w:style>`;
    })
    .join('');
  put(
    'word/styles.xml',
    `${DECL}<w:styles ${ROOT_NS}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/></w:rPr></w:rPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/></w:style>${styles}</w:styles>`,
  );
  overrides.push([
    '/word/styles.xml',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml',
  ]);

  const settings = spec.settings ?? {};
  put(
    'word/settings.xml',
    `${DECL}<w:settings ${ROOT_NS}>${settings.writeProtection ? '<w:writeProtection w:recommended="1"/>' : ''}${settings.protection ? `<w:documentProtection w:edit="${settings.protection}" w:enforcement="1"/>` : ''}${settings.trackRevisions ? '<w:trackRevisions/>' : ''}</w:settings>`,
  );
  overrides.push([
    '/word/settings.xml',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml',
  ]);

  if (spec.numbering?.length) {
    writer.rel(`${RELS}/numbering`, 'numbering.xml');
    const abstracts = new Map<number, SNumbering>();
    for (const num of spec.numbering)
      if (!abstracts.has(num.abstract)) abstracts.set(num.abstract, num);
    const abstractXml = [...abstracts.values()]
      .map(
        (num) =>
          `<w:abstractNum w:abstractNumId="${String(num.abstract)}">${num.levels
            .map(
              (level, ilvl) =>
                `<w:lvl w:ilvl="${String(ilvl)}"><w:start w:val="${String(level.start ?? 1)}"/><w:numFmt w:val="${level.fmt}"/><w:lvlText w:val="${level.fmt === 'bullet' ? '•' : `%${String(ilvl + 1)}.`}"/></w:lvl>`,
            )
            .join('')}</w:abstractNum>`,
      )
      .join('');
    const numXml = spec.numbering
      .map(
        (num) =>
          `<w:num w:numId="${String(num.id)}"><w:abstractNumId w:val="${String(num.abstract)}"/>${num.restart !== undefined ? `<w:lvlOverride w:ilvl="0"><w:startOverride w:val="${String(num.restart)}"/></w:lvlOverride>` : ''}</w:num>`,
      )
      .join('');
    put(
      'word/numbering.xml',
      `${DECL}<w:numbering ${ROOT_NS}>${abstractXml}${numXml}</w:numbering>`,
    );
    overrides.push([
      '/word/numbering.xml',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml',
    ]);
  }

  for (const [kind, notes] of [
    ['footnote', spec.footnotes],
    ['endnote', spec.endnotes],
  ] as const) {
    if (!notes?.length) continue;
    writer.rel(`${RELS}/${kind}s`, `${kind}s.xml`);
    const separators = `<w:${kind} w:type="separator" w:id="-1"><w:p><w:r><w:separator/></w:r></w:p></w:${kind}><w:${kind} w:type="continuationSeparator" w:id="0"><w:p><w:r><w:continuationSeparator/></w:r></w:p></w:${kind}>`;
    const body = notes
      .map(
        (note) =>
          `<w:${kind} w:id="${String(note.id)}">${note.paras.map((para) => writer.para(para)).join('')}</w:${kind}>`,
      )
      .join('');
    put(`word/${kind}s.xml`, `${DECL}<w:${kind}s ${ROOT_NS}>${separators}${body}</w:${kind}s>`);
    overrides.push([
      `/word/${kind}s.xml`,
      `application/vnd.openxmlformats-officedocument.wordprocessingml.${kind}s+xml`,
    ]);
  }

  if (spec.comments?.length) {
    writer.rel(`${RELS}/comments`, 'comments.xml');
    const body = spec.comments
      .map(
        (comment) =>
          `<w:comment w:id="${String(comment.id)}" w:author="${escapeXml(comment.author)}" w:initials="${escapeXml(comment.initials ?? '')}" w:date="2026-01-01T00:00:00Z">${comment.paras.map((para) => writer.para(para)).join('')}</w:comment>`,
      )
      .join('');
    put('word/comments.xml', `${DECL}<w:comments ${ROOT_NS}>${body}</w:comments>`);
    overrides.push([
      '/word/comments.xml',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.comments+xml',
    ]);
  }

  const references: string[] = [];
  for (const [kind, list] of [
    ['header', spec.headers],
    ['footer', spec.footers],
  ] as const) {
    (list ?? []).forEach((item, index) => {
      const name = `${kind}${String(index + 1)}.xml`;
      const id = writer.rel(`${RELS}/${kind}`, name);
      references.push(`<w:${kind}Reference w:type="${item.type ?? 'default'}" r:id="${id}"/>`);
      put(
        `word/${name}`,
        `${DECL}<w:${kind === 'header' ? 'hdr' : 'ftr'} ${ROOT_NS}>${item.paras.map((para) => writer.para(para)).join('')}</w:${kind === 'header' ? 'hdr' : 'ftr'}>`,
      );
      overrides.push([
        `/word/${name}`,
        `application/vnd.openxmlformats-officedocument.wordprocessingml.${kind}+xml`,
      ]);
    });
  }

  const body = spec.blocks.map((block) => writer.block(block)).join('');
  const sectPr = `<w:sectPr>${references.join('')}<w:pgSz w:w="8391" w:h="11906"/></w:sectPr>`;
  put(
    'word/document.xml',
    `${DECL}<w:document ${ROOT_NS} xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" mc:Ignorable="w14"><w:body>${body}${sectPr}</w:body></w:document>`,
  );

  for (const image of spec.images ?? []) {
    if (!image.external && !image.omitPart) put(image.part, image.bytes);
    if (image.svgPart && image.svgBytes) put(image.svgPart, image.svgBytes);
  }
  if (spec.macros) {
    writer.rel(
      'http://schemas.microsoft.com/office/2006/relationships/vbaProject',
      'vbaProject.bin',
    );
    put('word/vbaProject.bin', Buffer.from('MARQUEUR-MACRO-INERTE', 'utf8'));
    overrides.push(['/word/vbaProject.bin', 'application/vnd.ms-office.vbaProject']);
  }
  for (const rel of writer.rels) {
    if (rel.type.endsWith('/oleObject'))
      put(`word/${rel.target}`, Buffer.from('MARQUEUR-OLE-INERTE', 'utf8'));
  }
  put('word/_rels/document.xml.rels', relsXml(writer.rels));

  const rootRels = [{ id: 'rId1', type: `${RELS}/officeDocument`, target: 'word/document.xml' }];
  if (spec.core) {
    rootRels.push({
      id: 'rId2',
      type: 'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties',
      target: 'docProps/core.xml',
    });
    const core = Object.entries(spec.core)
      .map(([key, value]) => {
        const prefix = ['title', 'creator', 'subject', 'description', 'language'].includes(key)
          ? 'dc'
          : ['created', 'modified'].includes(key)
            ? 'dcterms'
            : 'cp';
        const type = prefix === 'dcterms' ? ' xsi:type="dcterms:W3CDTF"' : '';
        return `<${prefix}:${key}${type}>${escapeXml(value)}</${prefix}:${key}>`;
      })
      .join('');
    put(
      'docProps/core.xml',
      `${DECL}<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">${core}</cp:coreProperties>`,
    );
    overrides.push([
      '/docProps/core.xml',
      'application/vnd.openxmlformats-package.core-properties+xml',
    ]);
  }
  if (spec.app) {
    rootRels.push({ id: 'rId3', type: `${RELS}/extended-properties`, target: 'docProps/app.xml' });
    put(
      'docProps/app.xml',
      `${DECL}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>${escapeXml(spec.app)}</Application></Properties>`,
    );
    overrides.push([
      '/docProps/app.xml',
      'application/vnd.openxmlformats-officedocument.extended-properties+xml',
    ]);
  }
  if (spec.custom) {
    rootRels.push({ id: 'rId4', type: `${RELS}/custom-properties`, target: 'docProps/custom.xml' });
    const props = Object.entries(spec.custom)
      .map(
        ([name, value], index) =>
          `<property fmtid="{D5CDD505-2E9C-101B-9397-08002B2CF9AE}" pid="${String(index + 2)}" name="${escapeXml(name)}"><vt:lpwstr>${escapeXml(value)}</vt:lpwstr></property>`,
      )
      .join('');
    put(
      'docProps/custom.xml',
      `${DECL}<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/custom-properties" xmlns:vt="http://schemas.openxmlformats.org/officeDocument/2006/docPropsVTypes">${props}</Properties>`,
    );
    overrides.push([
      '/docProps/custom.xml',
      'application/vnd.openxmlformats-officedocument.custom-properties+xml',
    ]);
  }
  put('_rels/.rels', relsXml(rootRels));

  const defaults = [
    ['rels', 'application/vnd.openxmlformats-package.relationships+xml'],
    ['xml', 'application/xml'],
    ['png', 'image/png'],
    ['jpeg', 'image/jpeg'],
    ['jpg', 'image/jpeg'],
    ['gif', 'image/gif'],
    ['svg', 'image/svg+xml'],
    ['emf', 'image/x-emf'],
    ['bin', 'application/vnd.openxmlformats-officedocument.oleObject'],
  ];
  put(
    '[Content_Types].xml',
    `${DECL}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">${defaults.map(([extension, type]) => `<Default Extension="${extension ?? ''}" ContentType="${type ?? ''}"/>`).join('')}${overrides.map(([name, type]) => `<Override PartName="${name}" ContentType="${type}"/>`).join('')}</Types>`,
  );
  return parts;
}

/** Archive DOCX déterministe (ordre conventionnel des parties). */
export function zipParts(parts: Map<string, Buffer>, options: { method?: number } = {}): Buffer {
  const order = (name: string): number =>
    name === '[Content_Types].xml'
      ? 0
      : name.startsWith('_rels/')
        ? 1
        : name === 'word/document.xml'
          ? 2
          : 3;
  const names = [...parts.keys()].sort(
    (left, right) => order(left) - order(right) || left.localeCompare(right),
  );
  return buildZip(
    names.map((name) => ({
      name,
      data: parts.get(name) ?? Buffer.alloc(0),
      method: options.method ?? 8,
    })),
  );
}

export function buildDocx(spec: DocSpec): Buffer {
  return zipParts(buildParts(spec));
}
