/**
 * Validation indépendante du DOCX produit (§ 11.6, § 14.13).
 *
 * Le validateur ne réutilise aucun code du moteur : il relit le fichier
 * avec le lecteur POC-01A (yauzl + analyseur XML propre) et compare ce
 * qu'il lit à ce que la source et le profil imposent :
 * 1. archive : signature, répertoire central, CRC et tailles (ZIP-xxx) ;
 * 2. paquet OOXML : types de contenu, relations, XML bien formé ;
 * 3. sécurité : aucune macro, aucun objet actif, relations externes
 *    limitées aux liens sûrs ;
 * 4. métadonnées : liste blanche, aucune donnée confidentielle ;
 * 5. contenu : flux principaux, marques, structure, cellules, notes,
 *    commentaires, illustrations et liens identiques aux attendus.
 */
import { createHash } from 'node:crypto';
import { hostname, userInfo } from 'node:os';
import { crc32 } from 'node:zlib';

import { blockPlainText, type BlockNode } from '../../poc-03a-sqlite/src/domain/rsBlock.ts';
import { analyzeDocx, type Variant } from '../../poc-01a-docx-import/src/analyze.ts';
import {
  DEFAULT_LIMITS as IMPORT_LIMITS,
  REL,
  type ImportLimits,
} from '../../poc-01a-docx-import/src/config.ts';
import type { ConvertedBlock, Provenance } from '../../poc-01a-docx-import/src/convert/rsdoc.ts';
import { isImportError } from '../../poc-01a-docx-import/src/errors.ts';
import { svgActiveContent } from '../../poc-01a-docx-import/src/resources.ts';
import { openPackage, readMetadata } from '../../poc-01a-docx-import/src/ooxml/package.ts';
import { streamsOf, type Streams } from '../../poc-01a-docx-import/src/streams.ts';
import { openDocxArchive } from '../../poc-01a-docx-import/src/zip/archive.ts';
import type { CompatibilityReport, PreparedResource } from './analyze.ts';
import type { ExportLimits, ExportProfile } from './config.ts';
import { ExportError } from './errors.ts';
import { assetIdOf, type ValidatedSource } from './source.ts';

export interface ValidationFinding {
  code: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  sha256: string;
  size: number;
  findings: ValidationFinding[];
  counts: {
    paragraphs: number;
    cells: number;
    notes: number;
    comments: number;
    images: number;
    links: number;
  };
}

export interface ValidateInput {
  path: string;
  source: ValidatedSource;
  profile: ExportProfile;
  report: CompatibilityReport;
  resources: ReadonlyMap<string, PreparedResource>;
  limits: ExportLimits;
  /** Chaînes interdites supplémentaires (chemins, identifiants locaux). */
  confidential?: readonly string[];
}

const MAIN_CONTENT_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml';
const SAFE_LINK = /^(https?:|mailto:)/iu;
const FORBIDDEN_PARTS =
  /(^|\/)(vbaProject\.bin|vbaData\.xml|activeX\/|embeddings\/|oleObject|attachedTemplate)/iu;
const FORBIDDEN_RELATIONS = new Set<string>([
  REL.vbaProject,
  REL.oleObject,
  REL.package,
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/attachedTemplate',
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/aFChunk',
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/control',
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/frame',
  'http://schemas.openxmlformats.org/officeDocument/2006/relationships/subDocument',
]);
/** Métadonnées autorisées dans core.xml (le reste doit être vide ou absent). */
const CORE_ALLOWED = new Set([
  'title',
  'creator',
  'lastModifiedBy',
  'revision',
  'created',
  'modified',
  'language',
]);

const ZIP_CODES: Record<string, string> = {
  UNSAFE_ARCHIVE: 'ZIP-010',
  ENCRYPTED: 'ZIP-013',
  LIMIT_EXCEEDED: 'ZIP-020',
  INVALID_ARCHIVE: 'ZIP-005',
  INVALID_PACKAGE: 'ZIP-016',
};

function digest(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

function importLimits(limits: ExportLimits): ImportLimits {
  return {
    ...IMPORT_LIMITS,
    maxDocxBytes: limits.maxDocxBytes,
    maxTotalBytes: limits.maxUncompressedBytes,
    maxXmlBytes: limits.maxXmlBytes,
    maxResourceBytes: limits.maxResourceBytes,
  };
}

// ─── Attendus calculés depuis la source et le profil ────────────────────

interface Expected {
  streams: Streams;
  structure: string[];
  notes: string[];
  comments: string[];
  images: string[];
  links: string[];
}

/** Signature structurelle d'un bloc (un élément par jeton de flux). */
function structureOf(node: BlockNode, kind?: string): string[] {
  const align = (attrs: { textAlign?: string | undefined } | undefined): string =>
    attrs?.textAlign ?? 'left';
  switch (node.type) {
    case 'paragraph':
      return [`p:${align(node.attrs)}`];
    case 'heading':
      return [`h${String(Math.min(6, node.attrs.level))}:${align(node.attrs)}`];
    case 'blockquote':
      return node.content.map((paragraph) => `p:${align(paragraph.attrs)}`);
    case 'bulletList':
    case 'orderedList':
      return node.content.map(() => (node.type === 'orderedList' ? 'ol' : 'ul'));
    case 'sceneBreak':
      return ['p:center'];
    case 'pageBreak':
      return [kind === 'section' ? 'section' : 'page'];
  }
}

function syntheticParagraph(
  id: string,
  text: string,
  level: number | null,
  align: 'left' | 'center' = 'left',
): ConvertedBlock {
  const content = text === '' ? [] : [{ type: 'text' as const, text }];
  const node = (
    level === null
      ? { type: 'paragraph', attrs: { textAlign: align }, content }
      : { type: 'heading', attrs: { level }, content }
  ) as BlockNode;
  return {
    id,
    node,
    provenance: { source: 'flow', paragraphs: [], kind: level === null ? 'paragraph' : 'heading' },
  };
}

function expectedOf(input: ValidateInput): Expected {
  const { source, profile } = input;
  const annex = source.annex;
  const provenance = new Map<string, Provenance>(
    (annex?.blocks ?? []).map((block) => [block.id, block.provenance]),
  );
  const blocks: ConvertedBlock[] = [];
  let synthetic = 0;
  const add = (text: string, level: number | null, align: 'left' | 'center' = 'left'): void => {
    synthetic += 1;
    blocks.push(syntheticParagraph(`synthetic-${String(synthetic)}`, text, level, align));
  };
  const separator = profile.sceneSeparator;

  for (const chapter of source.document.chapters) {
    const firstId = chapter.scenes[0]?.blockIds[0];
    const first = firstId ? source.nodes.get(firstId) : undefined;
    const titled =
      first?.type === 'heading' &&
      first.attrs.level === 1 &&
      blockPlainText(first).replace(/\s+/gu, ' ').trim() === chapter.title.trim();
    if (profile.chapterHeadings && chapter.title.trim() !== '' && !titled) add(chapter.title, 1);
    chapter.scenes.forEach((scene, index) => {
      const sceneFirst = scene.blockIds[0] ? source.nodes.get(scene.blockIds[0]) : undefined;
      if (index > 0 && separator !== null && sceneFirst?.type !== 'sceneBreak')
        add(separator, null, 'center');
      if (
        scene.title.trim() !== '' &&
        !(
          sceneFirst?.type === 'heading' && blockPlainText(sceneFirst).trim() === scene.title.trim()
        )
      )
        add(scene.title, 2);
      for (const id of scene.blockIds) {
        const node = source.nodes.get(id);
        if (!node) continue;
        const origin: Provenance = provenance.get(id) ?? {
          source: 'flow',
          paragraphs: [],
          kind: 'paragraph',
        };
        // Saut de section après un tableau : paragraphe porteur vide (SECTION_AFTER_TABLE).
        if (
          node.type === 'pageBreak' &&
          origin.source === 'flow' &&
          origin.kind === 'section' &&
          blocks.at(-1)?.provenance.source === 'cell'
        )
          add('', null);
        const provenanceOut: Provenance =
          node.type === 'sceneBreak' && origin.source === 'flow'
            ? { ...origin, sourceText: origin.sourceText ?? separator ?? '* * *' }
            : origin;
        blocks.push({ id, node, provenance: provenanceOut });
      }
    });
  }

  const exported = (annex?.images ?? []).filter((image) => {
    const id = assetIdOf(image);
    return id !== undefined && input.resources.has(id);
  });
  for (const image of exported) if (!image.position) add('', null);

  const tables = annex?.tables ?? [];
  const variant = {
    blocks,
    annex: { tables, sections: annex?.sections ?? { count: 1, continuous: [] } },
  } as unknown as Variant;
  const streams = streamsOf(variant);

  const structure = blocks.flatMap((block) =>
    block.provenance.source === 'flow' ? structureOf(block.node, block.provenance.kind) : [],
  );
  // Sauts continus : seuls ceux ancrés sur un bloc du flux sont exportables.
  for (const item of annex?.sections.continuous ?? []) {
    if (
      blocks.some((block) => block.id === item.afterBlockId && block.provenance.source === 'flow')
    )
      structure.push('section');
  }

  const positioned = <T extends { position?: unknown }>(items: readonly T[] | undefined): T[] =>
    (items ?? []).filter((item) => item.position !== undefined);
  const notes = positioned(annex?.notes).map((note) => `${note.kind}:${note.text}`);
  const allowed = profile.commentAuthors ? new Set(profile.commentAuthors) : null;
  const comments =
    profile.comments === 'include'
      ? (annex?.comments ?? [])
          .filter((comment) => comment.start ?? comment.reference)
          .map(
            (comment) =>
              `${allowed && !allowed.has(comment.author) ? 'Relecteur' : comment.author}:${comment.text}`,
          )
      : [];
  const images = exported
    .map((image) => input.resources.get(assetIdOf(image) ?? '')?.bytes)
    .flatMap((bytes) => (bytes ? [digest(bytes)] : []));
  const bookmarks = new Set(
    (annex?.bookmarks ?? [])
      .filter((bookmark) => bookmark.position)
      .map((bookmark) => bookmark.name),
  );
  const links =
    profile.links === 'text-only'
      ? []
      : positioned(annex?.links)
          .filter((link) => link.safe && (link.anchor === undefined || bookmarks.has(link.anchor)))
          .map(
            (link) => `${link.anchor !== undefined ? `#${link.anchor}` : link.target}:${link.text}`,
          );

  return { streams, structure, notes, comments, images, links };
}

// ─── Contrôles ───────────────────────────────────────────────────────────

function firstDifference(expected: readonly unknown[], actual: readonly unknown[]): string | null {
  const length = Math.max(expected.length, actual.length);
  for (let index = 0; index < length; index += 1) {
    if (JSON.stringify(expected[index]) !== JSON.stringify(actual[index])) {
      // Aucun texte du manuscrit dans les constats (journaux confidentiels) : longueur et empreinte.
      const show = (value: unknown): string => {
        if (value === undefined) return '∅';
        const text = JSON.stringify(value);
        return `${String(text.length)} car. #${createHash('sha256').update(text).digest('hex').slice(0, 8)}`;
      };
      return `rang ${String(index)} : attendu ${show(expected[index])}, obtenu ${show(actual[index])} (${String(expected.length)}/${String(actual.length)})`;
    }
  }
  return null;
}

/** Segments adjacents de mêmes marques fusionnés : le découpage en segments n'a pas de sens. */
function normalizeMarks(marks: Streams['marks']): Streams['marks'] {
  return marks.map((line) => {
    const out: Streams['marks'][number] = [];
    for (const raw of line) {
      // Les marques forment un ensemble : l'ordre n'a pas de sens.
      const item = { text: raw.text, marks: raw.marks.split(',').filter(Boolean).sort().join(',') };
      const last = out.at(-1);
      if (last && last.marks === item.marks)
        out[out.length - 1] = { text: last.text + item.text, marks: last.marks };
      else if (item.text !== '') out.push(item);
    }
    return out;
  });
}

function compare(
  findings: ValidationFinding[],
  code: string,
  label: string,
  expected: readonly unknown[],
  actual: readonly unknown[],
): void {
  const difference = firstDifference(expected, actual);
  if (difference) findings.push({ code, message: `${label} : ${difference}` });
}

export async function validateDocx(input: ValidateInput): Promise<ValidationResult> {
  const findings: ValidationFinding[] = [];
  const limits = importLimits(input.limits);
  const { readFile } = await import('node:fs/promises');
  const bytes = await readFile(input.path);
  const result: ValidationResult = {
    valid: false,
    sha256: digest(bytes),
    size: bytes.length,
    findings,
    counts: { paragraphs: 0, cells: 0, notes: 0, comments: 0, images: 0, links: 0 },
  };
  if (bytes.length === 0) {
    findings.push({ code: 'ZIP-001', message: 'Archive vide.' });
    return result;
  }
  if (bytes.readUInt32LE(0) !== 0x04034b50) {
    findings.push({ code: 'ZIP-002', message: 'Signature ZIP incorrecte.' });
    return result;
  }
  if (bytes.length > input.limits.maxDocxBytes) {
    findings.push({ code: 'ZIP-020', message: 'Archive au-delà de la taille autorisée.' });
    return result;
  }

  // 1. Archive et paquet.
  let archive;
  try {
    archive = await openDocxArchive(input.path, limits);
  } catch (error) {
    const code = isImportError(error) ? (ZIP_CODES[error.code] ?? 'ZIP-004') : 'ZIP-004';
    findings.push({
      code,
      message: `Archive illisible : ${error instanceof Error ? error.message : String(error)}`,
    });
    return result;
  }
  const texts: { part: string; text: string }[] = [];
  try {
    for (const entry of archive.entries.values()) {
      if (entry.directory) continue;
      if (entry.method !== 8 && entry.method !== 0)
        findings.push({ code: 'ZIP-012', message: `Compression interdite : ${entry.name}` });
      const xmlPart = /\.(xml|rels)$/iu.test(entry.name);
      const limit = xmlPart ? limits.maxXmlBytes : limits.maxResourceBytes;
      if (entry.size > limit) {
        findings.push({
          code: 'ZIP-020',
          message: `Partie au-delà de la limite autorisée : ${entry.name}`,
        });
        continue;
      }
      let data: Buffer;
      try {
        data = await archive.read(entry.name, limit);
      } catch (error) {
        const reason = error instanceof Error ? error.message : String(error);
        findings.push({
          code: /CRC/u.test(reason) ? 'ZIP-006' : /compress/iu.test(reason) ? 'ZIP-007' : 'ZIP-008',
          message: `Entrée illisible ${entry.name} : ${error instanceof Error ? error.message : String(error)}`,
        });
        continue;
      }
      if (data.length !== entry.size)
        findings.push({ code: 'ZIP-008', message: `Taille incohérente : ${entry.name}` });
      if (crc32(data) >>> 0 !== entry.crc32 >>> 0)
        findings.push({ code: 'ZIP-006', message: `CRC incorrect : ${entry.name}` });
      if (FORBIDDEN_PARTS.test(entry.name))
        findings.push({ code: 'SEC-ACTIVE', message: `Partie active interdite : ${entry.name}` });
      if (/\.(xml|rels)$/iu.test(entry.name))
        texts.push({ part: entry.name, text: data.toString('utf8') });
      if (/\.svg$/iu.test(entry.name) && svgActiveContent(data))
        findings.push({ code: 'SEC-ACTIVE', message: `SVG actif : ${entry.name}` });
    }
    if (findings.length > 0) return result;
    if (!archive.byLowerName.has('[content_types].xml'))
      findings.push({ code: 'ZIP-014', message: 'Partie [Content_Types].xml absente.' });
    if (!archive.byLowerName.has('_rels/.rels'))
      findings.push({ code: 'ZIP-015', message: 'Relations racines absentes.' });
    if (findings.length > 0) return result;

    let pkg;
    try {
      pkg = await openPackage(archive, limits);
    } catch (error) {
      findings.push({
        code: 'ZIP-016',
        message: `Paquet OOXML invalide : ${error instanceof Error ? error.message : String(error)}`,
      });
      return result;
    }
    if (pkg.mainContentType !== MAIN_CONTENT_TYPE)
      findings.push({
        code: 'SEC-ACTIVE',
        message: `Type du document principal non autorisé : ${pkg.mainContentType}`,
      });
    for (const { part } of texts) {
      try {
        await pkg.xml(part);
      } catch (error) {
        findings.push({
          code: 'ZIP-017',
          message: `XML mal formé (${part}) : ${error instanceof Error ? error.message : String(error)}`,
        });
      }
    }
    for (const { part } of texts) {
      const match = /^(.*?)_rels\/([^/]+)\.rels$/u.exec(part);
      if (!match) continue;
      const owner = `${match[1] ?? ''}${match[2] ?? ''}`;
      if (owner !== '' && !archive.byLowerName.has(owner.toLowerCase())) {
        findings.push({ code: 'ZIP-018', message: `Relations orphelines : ${part}` });
        continue;
      }
      const relations =
        owner === ''
          ? new Map(pkg.rootRelationships.map((relation) => [relation.id, relation]))
          : await pkg.relationships(owner);
      for (const relation of relations.values()) {
        if (FORBIDDEN_RELATIONS.has(relation.type))
          findings.push({
            code: 'SEC-ACTIVE',
            message: `Relation interdite (${relation.type.split('/').pop() ?? ''}) dans ${part}`,
          });
        if (relation.external) {
          if (relation.type !== REL.hyperlink || !SAFE_LINK.test(relation.target))
            findings.push({
              code: 'SEC-EXTERNAL',
              message: `Relation externe interdite dans ${part} : ${relation.target.slice(0, 80)}`,
            });
        } else if (relation.missing) {
          findings.push({
            code: relation.type === REL.image ? 'ZIP-019' : 'ZIP-018',
            message: `Relation interne non résolue dans ${part} : ${relation.target}`,
          });
        }
      }
    }
    for (const anomaly of pkg.anomalies)
      if (anomaly.severity === 'blocking')
        findings.push({ code: 'ZIP-018', message: anomaly.message });
    if (findings.length > 0) return result;

    // 2. Métadonnées (liste blanche) et confidentialité.
    const metadata = await readMetadata(pkg);
    for (const [key, value] of Object.entries(metadata.core)) {
      if (value.trim() !== '' && !CORE_ALLOWED.has(key))
        findings.push({ code: 'VAL-011', message: `Métadonnée non autorisée : ${key}` });
    }
    const expectedTitle = input.profile.title ?? input.source.document.title;
    if ((metadata.core['title'] ?? '') !== expectedTitle)
      findings.push({ code: 'VAL-011', message: 'Titre du document différent du profil.' });
    const expectedCreator =
      input.profile.includeAuthor && input.profile.author ? input.profile.author : '';
    if ((metadata.core['creator'] ?? '') !== expectedCreator)
      findings.push({
        code: 'VAL-011',
        message: 'Auteur présent alors que le profil ne l’autorise pas.',
      });
    if ((metadata.core['lastModifiedBy'] ?? '') !== '')
      findings.push({ code: 'VAL-011', message: 'Dernier modificateur renseigné.' });
    for (const [key, value] of Object.entries(metadata.custom))
      findings.push({
        code: 'VAL-011',
        message: `Propriété personnalisée interdite : ${key}=${value.slice(0, 40)}`,
      });

    const document = input.source.document;
    const secrets = new Set<string>(
      [
        document.projectId,
        document.manuscriptId,
        document.revision.id,
        ...document.blocks.map((block) => block.id),
        ...document.resources.flatMap((resource) => [resource.id, resource.path]),
        ...(input.confidential ?? []),
      ].filter((value) => value.length >= 6),
    );
    const user = (() => {
      try {
        return userInfo().username;
      } catch {
        return '';
      }
    })();
    const host = hostname();
    const words = [user, host].filter((value) => value.length >= 4);
    const visible = new Set<string>();
    for (const id of input.source.order)
      visible.add(blockPlainText(input.source.nodes.get(id) as BlockNode));
    for (const { part, text } of texts) {
      for (const secret of secrets)
        if (text.includes(secret))
          findings.push({ code: 'CONF-LEAK', message: `Donnée interne présente dans ${part}.` });
      for (const word of words) {
        const pattern = new RegExp(
          `(^|[^\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')}([^\\p{L}\\p{N}]|$)`,
          'u',
        );
        // Le nom d'utilisateur n'est une fuite que s'il n'est pas dans le texte du manuscrit.
        if (
          pattern.test(text) &&
          ![...visible].some((line) => line.includes(word)) &&
          !(input.profile.author ?? '').includes(word)
        ) {
          findings.push({ code: 'CONF-LEAK', message: `Nom local présent dans ${part}.` });
        }
      }
    }
  } finally {
    archive.close();
  }
  if (findings.length > 0) return result;

  // 3. Contenu relu par le lecteur POC-01A.
  let variant: Variant;
  try {
    variant = (await analyzeDocx(input.path, limits)).variants.final;
  } catch (error) {
    findings.push({
      code: 'ZIP-016',
      message: `Relecture impossible : ${error instanceof Error ? error.message : String(error)}`,
    });
    return result;
  }
  const expected = expectedOf(input);
  const streams = streamsOf(variant);
  compare(findings, 'VAL-001', 'Texte principal', expected.streams.main, streams.main);
  compare(
    findings,
    'VAL-008',
    'Marques',
    normalizeMarks(expected.streams.marks),
    normalizeMarks(streams.marks),
  );
  compare(findings, 'VAL-006', 'Cellules', expected.streams.cells, streams.cells);
  const structure = variant.blocks.flatMap((block) =>
    block.provenance.source === 'flow' ? structureOf(block.node, block.provenance.kind) : [],
  );
  for (const item of variant.annex.sections.continuous)
    if (variant.blocks.some((block) => block.id === item.afterBlockId)) structure.push('section');
  compare(findings, 'VAL-008', 'Structure', expected.structure, structure);
  compare(
    findings,
    'VAL-010',
    'Notes',
    expected.notes,
    variant.annex.notes.map((note) => `${note.kind}:${note.text}`),
  );
  compare(
    findings,
    'VAL-010',
    'Commentaires',
    expected.comments,
    variant.annex.comments.map((comment) => `${comment.author}:${comment.text}`),
  );
  compare(
    findings,
    'VAL-009',
    'Illustrations',
    expected.images,
    variant.annex.images.flatMap((image) => (image.sha256 ? [image.sha256] : [])),
  );
  compare(
    findings,
    'VAL-010',
    'Liens',
    expected.links,
    (variant.annex.links ?? []).map(
      (link) => `${link.anchor !== undefined ? `#${link.anchor}` : link.target}:${link.text}`,
    ),
  );

  result.counts = {
    paragraphs: streams.main.length,
    cells: streams.cells.reduce((sum, table) => sum + table.length, 0),
    notes: variant.annex.notes.length,
    comments: variant.annex.comments.length,
    images: variant.annex.images.length,
    links: (variant.annex.links ?? []).length,
  };
  result.valid = findings.length === 0;
  return result;
}

/** Échec de validation : le fichier n'est jamais publié (EXP-DOCX-0xx). */
export function assertValid(result: ValidationResult): void {
  if (!result.valid) {
    throw new ExportError(
      'VALIDATION_FAILED',
      'Le document produit ne correspond pas à la source.',
      {
        details: result.findings.map((finding) => `${finding.code} ${finding.message}`),
      },
    );
  }
}
