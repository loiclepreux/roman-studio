/**
 * Analyse complète d'une copie DOCX validée : inspection, extraction,
 * conversion (une variante par représentation des révisions) et
 * contrôles indépendants. Aucune écriture : le résultat est retourné.
 */
import { createHash } from 'node:crypto';
import { posix } from 'node:path';

import { blockPlainText } from '@roman-studio/shared';

import { NS, REL, type ImportLimits } from './config.ts';
import {
  buildManuscript,
  convertStory,
  type ManuscriptInput,
  type Conversion,
  type ConvertedBlock,
  type Position,
} from './convert/rsdoc.ts';
import { ImportError } from './errors.ts';
import {
  emptyCollected,
  walkStory,
  type Collected,
  type Mode,
  type Story,
} from './ooxml/document.ts';
import {
  openPackage,
  readMetadata,
  type DocumentMetadata,
  type OoxmlPackage,
  type PackageAnomaly,
} from './ooxml/package.ts';
import { readNumbering, readStyles, type StyleSheet } from './ooxml/styles.ts';
import {
  DISPLAYABLE,
  EXTENSIONS,
  dimensions,
  safeUrl,
  sniffFormat,
  svgActiveContent,
  type ResourceFormat,
} from './resources.ts';
import { attr, child, children, isElement, textContent, type XmlElement } from './xml/tree.ts';
import { openDocxArchive } from './zip/archive.ts';

const W = NS.w;

export type Severity = 'blocking' | 'major' | 'minor' | 'info';

export interface Anomaly {
  code: string;
  severity: Severity;
  message: string;
  location: { part?: string; paragraph?: number; blockId?: string };
}

export interface ImageAnnex {
  index: number;
  story: string;
  status: 'extracted' | 'preserved' | 'missing' | 'external' | 'incompatible';
  format?: ResourceFormat;
  sha256?: string;
  size?: number;
  width?: number;
  height?: number;
  extentCx?: number;
  extentCy?: number;
  name: string;
  alt: string;
  title: string;
  caption?: string;
  position?: Position;
  file?: string;
  reason?: string;
  source?: string;
}

export interface Annex {
  blocks: { id: string; provenance: ConvertedBlock['provenance'] }[];
  tables: Conversion['tables'];
  images: ImageAnnex[];
  notes: {
    kind: 'footnote' | 'endnote';
    id: string;
    text: string;
    /** Paragraphes de la note, mise en forme comprise (L07.01 : notes RS-DOC v2). */
    blocks: ConvertedBlock['node'][];
    position?: Position;
    referenced: boolean;
  }[];
  comments: {
    id: string;
    author: string;
    initials: string;
    date: string;
    text: string;
    start?: Position;
    end?: Position;
    reference?: Position;
  }[];
  bookmarks: { name: string; position?: Position }[];
  links: {
    target: string;
    external: boolean;
    text: string;
    safe: boolean;
    anchor?: string;
    position?: Position;
  }[];
  fields: { type: string; instruction: string; result: string; story: string }[];
  headers: { type: string; section: number; text: string; pageNumber: boolean }[];
  footers: { type: string; section: number; text: string; pageNumber: boolean }[];
  textboxes: { text: string; position?: Position }[];
  equations: { text: string; position?: Position }[];
  toc: string[];
  sections: { count: number; continuous: { afterBlockId: string | null }[] };
  ole: { progId: string; part?: string; position?: Position }[];
  shapes: number;
}

export interface Variant {
  mode: Mode;
  blocks: ConvertedBlock[];
  manuscript: ManuscriptInput;
  chapters: { title: string; scenes: number }[];
  noChapter: boolean;
  annex: Annex;
  structure: Conversion['structure'];
  losses: Record<string, number>;
  anomalies: Anomaly[];
  textChecks: TextCheck[];
}

export interface MediaFile {
  file: string;
  sha256: string;
  size: number;
  format: ResourceFormat;
  bytes: Buffer;
}

export interface TextCheck {
  part: string;
  equal: boolean;
  missing: number;
  extra: number;
}

export interface Analysis {
  archive: {
    entries: number;
    totalBytes: number;
    parts: { name: string; contentType: string; size: number }[];
  };
  mainPart: string;
  mainContentType: string;
  metadata: DocumentMetadata;
  styles: {
    total: number;
    custom: number;
    paragraph: number;
    character: number;
    table: number;
    cycles: number;
  };
  protection: { documentProtection?: string; writeProtection: boolean; trackRevisions: boolean };
  macros: boolean;
  trackedChanges: {
    insertions: number;
    deletions: number;
    moves: number;
    formatting: number;
    authors: string[];
  };
  collected: { contentControls: number; hiddenRuns: number; symbols: number; columnBreaks: number };
  variants: { final: Variant; original?: Variant };
  media: MediaFile[];
  textChecks: TextCheck[];
  anomalies: Anomaly[];
}

export interface AnalyzeHooks {
  phase?: (phase: 'INSPECTING' | 'EXTRACTING' | 'CONVERTING' | 'VALIDATING') => void;
  checkpoint?: (point: string) => void;
}

function fromPackage(anomaly: PackageAnomaly): Anomaly {
  return {
    code: anomaly.code,
    severity: anomaly.severity,
    message: anomaly.message,
    location: { part: anomaly.part },
  };
}

function inlineText(story: Story): string {
  return story.paragraphs
    .map((paragraph) =>
      paragraph.inlines
        .map((inline) =>
          inline.kind === 'text' ? inline.text : inline.kind === 'break' ? '\n' : '',
        )
        .join(''),
    )
    .join('\n');
}

/** Extracteur indépendant (oracle d'exécution) : w:t dans l'ordre, hors suppressions et replis. */
export function independentChars(root: XmlElement, mode: Mode): string {
  let text = '';
  const stack: XmlElement[] = [root];
  while (stack.length > 0) {
    const element = stack.pop();
    if (!element) break;
    if (element.uri === NS.mc && element.local === 'Fallback') continue;
    if (element.uri === W) {
      if (mode === 'final' && (element.local === 'del' || element.local === 'moveFrom')) continue;
      if (mode === 'original' && (element.local === 'ins' || element.local === 'moveTo')) continue;
      if (element.local === 'footnote' || element.local === 'endnote') {
        const type = attr(element, W, 'type');
        if (
          type === 'separator' ||
          type === 'continuationSeparator' ||
          type === 'continuationNotice'
        )
          continue;
      }
      if (element.local === 't' || (mode === 'original' && element.local === 'delText')) {
        text += textContent(element);
        continue;
      }
      if (element.local === 'tab' || element.local === 'ptab') text += '\t';
      if (element.local === 'noBreakHyphen') text += '‑';
      if (element.local === 'softHyphen') text += '­';
      if (element.local === 'sym') {
        const code = Number.parseInt(attr(element, W, 'char') ?? '', 16);
        if (Number.isFinite(code)) text += String.fromCodePoint(code);
      }
    }
    for (let index = element.children.length - 1; index >= 0; index -= 1) {
      const node = element.children[index];
      if (isElement(node)) stack.push(node);
    }
  }
  return text;
}

function compareChars(part: string, expected: string, actual: string): TextCheck {
  const counts = new Map<string, number>();
  for (const character of expected.replace(/\n/gu, ''))
    counts.set(character, (counts.get(character) ?? 0) + 1);
  for (const character of actual.replace(/\n/gu, ''))
    counts.set(character, (counts.get(character) ?? 0) - 1);
  let missing = 0;
  let extra = 0;
  for (const value of counts.values()) {
    if (value > 0) missing += value;
    if (value < 0) extra -= value;
  }
  return { part, equal: missing === 0 && extra === 0, missing, extra };
}

function blockChars(blocks: readonly ConvertedBlock[]): string {
  return blocks
    .map((block) =>
      block.node.type === 'sceneBreak' && block.provenance.source === 'flow'
        ? (block.provenance.sourceText ?? '')
        : blockPlainText(block.node),
    )
    .join('');
}

interface NoteStory {
  kind: 'footnote' | 'endnote';
  id: string;
  story: Story;
}

async function readNotes(
  pkg: OoxmlPackage,
  rels: Map<string, { type: string; part?: string }>,
  context: Parameters<typeof walkStory>[4],
  anomalies: Anomaly[],
): Promise<{ stories: NoteStory[]; roots: Map<string, XmlElement> }> {
  const stories: NoteStory[] = [];
  const roots = new Map<string, XmlElement>();
  for (const [kind, type, local] of [
    ['footnote', REL.footnotes, 'footnote'],
    ['endnote', REL.endnotes, 'endnote'],
  ] as const) {
    const relationship = [...rels.values()].find((item) => item.type === type);
    if (!relationship?.part) continue;
    const root = await pkg.xml(relationship.part);
    roots.set(kind, root);
    const seen = new Set<string>();
    for (const note of children(root, W, local)) {
      const noteType = attr(note, W, 'type');
      if (
        noteType === 'separator' ||
        noteType === 'continuationSeparator' ||
        noteType === 'continuationNotice'
      )
        continue;
      const id = attr(note, W, 'id') ?? '';
      if (seen.has(id)) {
        anomalies.push({
          code: 'NOTE_ID_DUPLICATED',
          severity: 'blocking',
          message: 'Identifiant de note dupliqué.',
          location: { part: relationship.part },
        });
        continue;
      }
      seen.add(id);
      stories.push({
        kind,
        id,
        story: await walkStory(pkg, relationship.part, `${kind}:${id}`, children(note), context),
      });
    }
  }
  return { stories, roots };
}

/** Analyse d'une variante (représentation finale ou originale). */
async function analyzeVariant(
  pkg: OoxmlPackage,
  mode: Mode,
  body: XmlElement,
  styles: StyleSheet,
  numbering: ReturnType<typeof readNumbering>,
  shared: { media: Map<string, MediaFile> },
): Promise<{
  variant: Variant;
  collected: Collected;
  notesRoots: Map<string, XmlElement>;
  commentsRoot?: XmlElement;
}> {
  const collected = emptyCollected();
  const context = { mode, styles, numbering, collected, track: true };
  const story = await walkStory(pkg, pkg.mainPart, 'document', children(body), context);
  const conversion = convertStory(story, styles, numbering);
  const { input, chapters, noChapter } = buildManuscript(conversion);
  const rels = await pkg.relationships(pkg.mainPart);
  const anomalies: Anomaly[] = collected.anomalies.map(fromPackage);
  for (const issue of conversion.issues) {
    const location: Anomaly['location'] = {};
    if (issue.blockId !== undefined) location.blockId = issue.blockId;
    if (issue.paragraph !== undefined) location.paragraph = issue.paragraph;
    anomalies.push({
      code: issue.code,
      severity: issue.severity,
      message: issue.message,
      location,
    });
  }

  const positionOf = (
    type: string,
    matcher: (anchor: Record<string, unknown>) => boolean,
  ): Position | undefined =>
    conversion.anchors.find(
      (item) => item.anchor.type === type && matcher(item.anchor as Record<string, unknown>),
    )?.position;

  // Notes (texte distinct du flux principal, CRIT-116).
  // Les révisions des notes, commentaires et en-têtes comptent aussi (REV-008) :
  // aucune acceptation silencieuse hors du flux principal.
  const storyCollected = (): Collected => ({ ...emptyCollected(), revisions: collected.revisions });
  const notesContext = { mode, styles, numbering, collected: storyCollected(), track: true };
  const notes = await readNotes(pkg, rels, notesContext, anomalies);
  const referenced = new Set(
    conversion.anchors
      .filter((item) => item.anchor.type === 'footnote' || item.anchor.type === 'endnote')
      .map((item) => `${item.anchor.type}:${'id' in item.anchor ? item.anchor.id : ''}`),
  );
  const annexNotes: Annex['notes'] = notes.stories.map((note) => {
    const record: Annex['notes'][number] = {
      kind: note.kind,
      id: note.id,
      text: inlineText(note.story),
      blocks: convertStory(note.story, styles, numbering).blocks.map((block) => block.node),
      referenced: referenced.has(`${note.kind}:${note.id}`),
    };
    const position = positionOf(note.kind, (anchor) => anchor['id'] === note.id);
    if (position) record.position = position;
    return record;
  });
  for (const key of referenced) {
    if (!notes.stories.some((note) => `${note.kind}:${note.id}` === key)) {
      anomalies.push({
        code: 'NOTE_MISSING',
        severity: 'major',
        message: 'Appel de note sans note correspondante.',
        location: { part: pkg.mainPart },
      });
    }
  }

  // Commentaires (auteur, plage, texte).
  const commentsRel = [...rels.values()].find((item) => item.type === REL.comments);
  const annexComments: Annex['comments'] = [];
  let commentsRoot: XmlElement | undefined;
  if (commentsRel?.part) {
    commentsRoot = await pkg.xml(commentsRel.part);
    const seen = new Set<string>();
    for (const comment of children(commentsRoot, W, 'comment')) {
      const id = attr(comment, W, 'id') ?? '';
      if (seen.has(id)) {
        anomalies.push({
          code: 'COMMENT_ID_DUPLICATED',
          severity: 'blocking',
          message: 'Identifiant de commentaire dupliqué.',
          location: { part: commentsRel.part },
        });
        continue;
      }
      seen.add(id);
      const commentStory = await walkStory(
        pkg,
        commentsRel.part,
        `comment:${id}`,
        children(comment),
        { ...notesContext, collected: storyCollected() },
      );
      const record: Annex['comments'][number] = {
        id,
        author: attr(comment, W, 'author') ?? '',
        initials: attr(comment, W, 'initials') ?? '',
        date: attr(comment, W, 'date') ?? '',
        text: inlineText(commentStory),
      };
      const start = positionOf('commentStart', (anchor) => anchor['id'] === id);
      const end = positionOf('commentEnd', (anchor) => anchor['id'] === id);
      const reference = positionOf('commentRef', (anchor) => anchor['id'] === id);
      if (start) record.start = start;
      if (end) record.end = end;
      if (reference) record.reference = reference;
      annexComments.push(record);
    }
  }
  const commentIds = new Set(annexComments.map((comment) => comment.id));
  for (const item of conversion.anchors) {
    if (item.anchor.type === 'commentRef' && !commentIds.has(item.anchor.id)) {
      anomalies.push({
        code: 'COMMENT_MISSING',
        severity: 'major',
        message: 'Référence de commentaire sans commentaire correspondant.',
        location: { blockId: item.position.blockId },
      });
    }
  }

  // En-têtes et pieds de page (N3 : inventaire et texte).
  const headers: Annex['headers'] = [];
  const footers: Annex['footers'] = [];
  for (const [sectionIndex, section] of collected.sections.entries()) {
    for (const [list, references] of [
      [headers, section.headers],
      [footers, section.footers],
    ] as const) {
      for (const reference of references) {
        const relationship = rels.get(reference.relId);
        if (!relationship?.part) {
          anomalies.push({
            code: 'HEADER_FOOTER_MISSING',
            severity: 'major',
            message: 'En-tête ou pied de page absent.',
            location: { part: pkg.mainPart },
          });
          continue;
        }
        const root = await pkg.xml(relationship.part);
        const hfCollected = storyCollected();
        const hfStory = await walkStory(pkg, relationship.part, relationship.part, children(root), {
          mode,
          styles,
          numbering,
          collected: hfCollected,
          track: true,
        });
        list.push({
          type: reference.type,
          section: sectionIndex,
          text: inlineText(hfStory),
          pageNumber: hfCollected.fields.some(
            (field) => field.type === 'PAGE' || field.type === 'NUMPAGES',
          ),
        });
      }
    }
  }

  // Images : relations, format réel, empreintes, dimensions, légendes.
  const images: ImageAnnex[] = [];
  for (const [index, image] of collected.images.entries()) {
    const record: ImageAnnex = {
      index,
      story: image.story,
      status: 'missing',
      name: image.name,
      alt: image.alt,
      title: image.title,
    };
    if (image.extentCx !== undefined) record.extentCx = image.extentCx;
    if (image.extentCy !== undefined) record.extentCy = image.extentCy;
    const position = positionOf('image', (anchor) => anchor['index'] === index);
    if (position) {
      record.position = position;
      const blockIndex = conversion.blocks.findIndex((block) => block.id === position.blockId);
      const next = conversion.blocks[blockIndex + 1];
      const paragraphIndex = next?.provenance.paragraphs[0];
      const nextParagraph =
        paragraphIndex === undefined ? undefined : story.paragraphs[paragraphIndex];
      const style =
        nextParagraph?.styleId === undefined ? undefined : styles.styles.get(nextParagraph.styleId);
      if (next && style && /caption|l[ée]gende/iu.test(style.name))
        record.caption = blockPlainText(next.node);
    }
    const relationship = image.svgRelationship ?? image.relationship;
    if (!relationship) {
      record.reason = 'relation absente';
      anomalies.push({
        code: 'IMAGE_MISSING',
        severity: 'major',
        message: 'Image référencée sans relation.',
        location: { part: image.story },
      });
    } else if (relationship.external || image.linked) {
      record.status = 'external';
      record.source = relationship.target;
      record.reason = 'ressource externe : jamais téléchargée';
      anomalies.push({
        code: 'IMAGE_EXTERNAL',
        severity: 'minor',
        message: 'Image externe inventoriée, non téléchargée.',
        location: { part: image.story },
      });
    } else if (relationship.missing || !relationship.part) {
      record.reason = 'partie absente';
      anomalies.push({
        code: 'IMAGE_MISSING',
        severity: 'major',
        message: 'Image absente du paquet.',
        location: { part: image.story },
      });
    } else {
      const bytes = await pkg.archive.read(relationship.part, pkg.limits.maxResourceBytes);
      const format = sniffFormat(bytes);
      const sha256 = createHash('sha256').update(bytes).digest('hex');
      const extension = posix.extname(relationship.part).slice(1).toLowerCase();
      record.format = format;
      record.sha256 = sha256;
      record.size = bytes.length;
      record.source = relationship.part;
      const size = dimensions(bytes, format);
      if (size) {
        record.width = size.width;
        record.height = size.height;
      }
      const active = format === 'svg' ? svgActiveContent(bytes) : null;
      if (format === 'unknown' || !EXTENSIONS[format].includes(extension) || active) {
        record.status = 'incompatible';
        record.reason = active
          ? `SVG actif (${active})`
          : format === 'unknown'
            ? 'format non reconnu'
            : 'extension trompeuse';
        anomalies.push({
          code: 'IMAGE_INCOMPATIBLE',
          severity: 'major',
          message: `Ressource refusée : ${record.reason}.`,
          location: { part: relationship.part },
        });
      } else {
        const file = `media/${sha256}.${EXTENSIONS[format][0] ?? 'bin'}`;
        record.file = file;
        record.status = DISPLAYABLE.has(format) ? 'extracted' : 'preserved';
        if (!shared.media.has(file))
          shared.media.set(file, { file, sha256, size: bytes.length, format, bytes });
        if (record.status === 'preserved') {
          anomalies.push({
            code: 'IMAGE_FORMAT_UNSUPPORTED',
            severity: 'minor',
            message: 'Format conservé mais non affichable.',
            location: { part: relationship.part },
          });
        }
      }
    }
    images.push(record);
  }

  const links: Annex['links'] = collected.links.map((link, index) => {
    const record: Annex['links'][number] = {
      target: link.target,
      external: link.external,
      text: link.text,
      safe: safeUrl(link.target),
    };
    if (link.anchor !== undefined) record.anchor = link.anchor;
    const position = positionOf('link', (anchor) => anchor['index'] === index);
    if (position) record.position = position;
    if (!record.safe)
      anomalies.push({
        code: 'LINK_UNSAFE',
        severity: 'minor',
        message: 'Lien à schéma interdit : neutralisé.',
        location: { part: link.story },
      });
    return record;
  });

  const ole: Annex['ole'] = collected.oles.map((item, index) => {
    const record: Annex['ole'][number] = { progId: item.progId };
    if (item.relationship?.part) record.part = item.relationship.part;
    const position = positionOf('ole', (anchor) => anchor['index'] === index);
    if (position) record.position = position;
    return record;
  });

  const annex: Annex = {
    blocks: conversion.blocks.map((block) => ({ id: block.id, provenance: block.provenance })),
    tables: conversion.tables,
    images,
    notes: annexNotes,
    comments: annexComments,
    bookmarks: collected.bookmarks.map((bookmark) => {
      const record: Annex['bookmarks'][number] = { name: bookmark.name };
      const position = positionOf('bookmark', (anchor) => anchor['name'] === bookmark.name);
      if (position) record.position = position;
      return record;
    }),
    links,
    fields: collected.fields,
    headers,
    footers,
    textboxes: collected.textboxes.map((box, index) => {
      const record: Annex['textboxes'][number] = { text: inlineText(box) };
      const position = positionOf('textbox', (anchor) => anchor['index'] === index);
      if (position) record.position = position;
      return record;
    }),
    equations: collected.equations.map((equation, index) => {
      const record: Annex['equations'][number] = { text: equation.text };
      const position = positionOf('equation', (anchor) => anchor['index'] === index);
      if (position) record.position = position;
      return record;
    }),
    toc: conversion.toc,
    sections: { count: collected.sections.length, continuous: conversion.continuousSections },
    ole,
    shapes: collected.shapes,
  };

  // Contrôle indépendant du texte (oracle d'exécution, CRIT-038).
  const documentRoot = await pkg.xml(pkg.mainPart);
  const produced =
    blockChars(conversion.blocks) +
    conversion.toc.join('') +
    collected.textboxes
      .filter((box) => box.name.startsWith('document'))
      .map(inlineText)
      .join('');
  const checks: TextCheck[] = [
    compareChars(pkg.mainPart, independentChars(documentRoot, mode), produced),
  ];
  for (const [kind, root] of notes.roots) {
    checks.push(
      compareChars(
        `${kind}s`,
        independentChars(root, mode),
        annexNotes
          .filter((note) => note.kind === kind)
          .map((note) => note.text)
          .join(''),
      ),
    );
  }
  if (commentsRoot) {
    checks.push(
      compareChars(
        'comments',
        independentChars(commentsRoot, mode),
        annexComments.map((comment) => comment.text).join(''),
      ),
    );
  }
  for (const check of checks) {
    if (!check.equal) {
      anomalies.push({
        code: 'TEXT_DIVERGENCE',
        severity: 'blocking',
        message: `Divergence textuelle non résolue (${String(check.missing)} manquants, ${String(check.extra)} en trop).`,
        location: { part: check.part },
      });
    }
  }
  const variant: Variant = {
    mode,
    blocks: conversion.blocks,
    manuscript: input,
    chapters,
    noChapter,
    annex,
    structure: conversion.structure,
    losses: Object.fromEntries(conversion.losses),
    anomalies,
    textChecks: checks,
  };
  if (noChapter) {
    anomalies.push({
      code: 'NO_CHAPTER_IDENTIFIED',
      severity: 'info',
      message: 'Aucun chapitre identifiable : document importé en un seul chapitre.',
      location: {},
    });
  }
  return { variant, collected, notesRoots: notes.roots, ...(commentsRoot ? { commentsRoot } : {}) };
}

export async function analyzeDocx(
  bytes: Buffer,
  limits: ImportLimits,
  hooks: AnalyzeHooks = {},
): Promise<Analysis> {
  hooks.phase?.('INSPECTING');
  hooks.checkpoint?.('inspect-zip');
  const archive = await openDocxArchive(bytes, limits);

  try {
    hooks.checkpoint?.('inspect-xml');
    const pkg = await openPackage(archive, limits);
    const anomalies: Anomaly[] = pkg.anomalies.map(fromPackage);
    const documentRoot = await pkg.xml(pkg.mainPart);
    if (documentRoot.uri !== W || documentRoot.local !== 'document') {
      throw new ImportError(
        'INVALID_PACKAGE',
        'Paquet OOXML invalide : espace de noms du document principal incorrect.',
      );
    }
    const body = child(documentRoot, W, 'body');
    if (!body) {
      throw new ImportError('INVALID_PACKAGE', 'Paquet OOXML invalide : corps du document absent.');
    }

    const rels = await pkg.relationships(pkg.mainPart);
    const partOf = (type: string): string | undefined =>
      [...rels.values()].find((item) => item.type === type && !item.external)?.part;
    for (const relationship of rels.values()) {
      if (!relationship.external && relationship.missing && relationship.type !== REL.image) {
        anomalies.push({
          code: 'RELATIONSHIP_TARGET_MISSING',
          severity: 'major',
          message: 'Cible de relation interne absente.',
          location: { part: pkg.mainPart },
        });
      }
      if (
        relationship.external &&
        relationship.type !== REL.hyperlink &&
        relationship.type !== REL.image
      ) {
        anomalies.push({
          code: 'EXTERNAL_RESOURCE',
          severity: 'minor',
          message: 'Ressource externe inventoriée, jamais chargée.',
          location: { part: pkg.mainPart },
        });
      }
    }

    const stylesPart = partOf(REL.styles);
    const styles = readStyles(
      stylesPart ? await pkg.xml(stylesPart) : undefined,
      stylesPart ?? 'styles',
      pkg.anomalies,
    );
    const numberingPart = partOf(REL.numbering);
    const numbering = readNumbering(numberingPart ? await pkg.xml(numberingPart) : undefined);
    const settingsPart = partOf(REL.settings);
    const settings = settingsPart ? await pkg.xml(settingsPart) : undefined;
    const protectionElement = settings ? child(settings, W, 'documentProtection') : undefined;
    const protection: Analysis['protection'] = {
      writeProtection: settings ? child(settings, W, 'writeProtection') !== undefined : false,
      trackRevisions: settings ? child(settings, W, 'trackRevisions') !== undefined : false,
    };
    if (protectionElement)
      protection.documentProtection = attr(protectionElement, W, 'edit') ?? 'unknown';
    const macros =
      pkg.mainContentType.includes('macroEnabled') ||
      [...rels.values()].some((item) => item.type === REL.vbaProject) ||
      [...archive.entries.keys()].some((name) => /vbaProject\.bin$/iu.test(name));
    const metadata = await readMetadata(pkg);

    hooks.phase?.('EXTRACTING');
    hooks.checkpoint?.('extract');
    const media = new Map<string, MediaFile>();

    hooks.phase?.('CONVERTING');
    hooks.checkpoint?.('convert');
    const final = await analyzeVariant(pkg, 'final', body, styles, numbering, { media });
    const revisions = final.collected.revisions;
    const hasRevisions = revisions.insertions + revisions.deletions + revisions.moves > 0;
    const original = hasRevisions
      ? await analyzeVariant(pkg, 'original', body, styles, numbering, { media })
      : undefined;

    hooks.phase?.('VALIDATING');
    hooks.checkpoint?.('validate');
    anomalies.push(
      ...pkg.anomalies
        .filter(
          (item) =>
            !anomalies.some(
              (existing) => existing.code === item.code && existing.location.part === item.part,
            ),
        )
        .map(fromPackage),
    );

    if (macros)
      anomalies.push({
        code: 'MACROS_PRESENT',
        severity: 'minor',
        message: 'Macros détectées : inventoriées, jamais exécutées.',
        location: {},
      });
    if (final.collected.oles.length > 0)
      anomalies.push({
        code: 'OLE_PRESENT',
        severity: 'minor',
        message: 'Objets OLE inventoriés, jamais exécutés.',
        location: {},
      });
    if (protection.documentProtection !== undefined || protection.writeProtection) {
      anomalies.push({
        code: 'DOCUMENT_PROTECTION',
        severity: 'info',
        message: 'Protection documentaire signalée (non appliquée à l’import).',
        location: {},
      });
    }
    if (hasRevisions || revisions.formatting > 0) {
      anomalies.push({
        code: 'TRACKED_CHANGES',
        severity: 'info',
        message: 'Modifications suivies : politique explicite exigée à l’activation.',
        location: {},
      });
    }

    const textChecks = [final.variant, original?.variant].flatMap((variant) =>
      variant
        ? variant.textChecks.map((check) => ({ ...check, part: `${variant.mode}:${check.part}` }))
        : [],
    );

    const styleList = [...styles.styles.values()];
    return {
      archive: {
        entries: archive.entries.size,
        totalBytes: archive.totalBytes,
        parts: [...archive.entries.values()]
          .filter((entry) => !entry.directory)
          .map((entry) => ({
            name: entry.name,
            contentType: pkg.contentType(entry.name) ?? '',
            size: entry.size,
          })),
      },
      mainPart: pkg.mainPart,
      mainContentType: pkg.mainContentType,
      metadata,
      styles: {
        total: styleList.length,
        custom: styleList.filter((style) => style.custom).length,
        paragraph: styleList.filter((style) => style.type === 'paragraph').length,
        character: styleList.filter((style) => style.type === 'character').length,
        table: styleList.filter((style) => style.type === 'table').length,
        cycles: styles.cycles.length,
      },
      protection,
      macros,
      trackedChanges: {
        insertions: revisions.insertions,
        deletions: revisions.deletions,
        moves: revisions.moves,
        formatting: revisions.formatting,
        authors: [...revisions.authors].sort(),
      },
      collected: {
        contentControls: final.collected.contentControls,
        hiddenRuns: final.collected.hiddenRuns,
        symbols: final.collected.symbols,
        columnBreaks: final.collected.columnBreaks,
      },
      variants: original
        ? { final: final.variant, original: original.variant }
        : { final: final.variant },
      media: [...media.values()],
      textChecks,
      anomalies,
    };
  } finally {
    archive.close();
  }
}
