/**
 * Validation indépendante du PDF (§ 14.5, ORA-001 à 020) — aucun code du
 * moteur. Cinq niveaux :
 * 1. structure : signature, fin de fichier, table de références exacte
 *    (aucune réparation), arbre de pages, dimensions et orientation ;
 * 2. contenu : flux de glyphes comparé à l'oracle (texte, ordre, espaces,
 *    retours, paragraphes vides, cellules, marqueurs générés), marques ;
 * 3. géométrie : zone imprimable, découpe, chevauchements, en-têtes et
 *    pieds de page, pagination (chapitres, sauts, pages blanches) ;
 * 4. rendu : chaque page dessinée ; encre hors zones autorisées, pages
 *    vides involontaires ;
 * 5. sécurité et confidentialité : actions, scripts, pièces jointes,
 *    annotations, métadonnées en liste blanche, données internes.
 *
 * Règles de comparaison (§ 19.4, documentées et testées) :
 * - T1 : formes de présentation des ligatures décomposées (\uFB01 → fi) ;
 * - T2 : équivalence canonique Unicode (NFC) ;
 * - T3 : espaces insécables (U+00A0, U+202F, U+2007, U+2009) ↔ espace
 *   extraite ; trait d'union insécable (U+2011) ↔ trait d'union
 *   (U+2010 ou U+002D) : même glyphe dans la police sous-ensemble ;
 * - T4 : retour de mise en page (ligne suivante) ignoré, une espace en
 *   fin de ligne pouvant être absorbée ;
 * - T5 : tabulation ↔ écart horizontal sans glyphe d'au moins 0,2 em (CSS :
 *   taquet suivant à au moins 0,5 ch ; crénage inférieur à 0,1 em) ; en fin de ligne, absorbée par le retour ;
 *   T1 s'applique aussi aux glyphes extraits.
 * Règle géométrique G1 : l'étendue horizontale d'un glyphe est son avance
 * diminuée d'un pixel CSS (0,75 pt) : Chromium cale les fins de ligne
 * justifiées sur la grille de 1/96 de pouce et l'avance inclut l'approche
 * droite, non dessinée. La tolérance TOL-003 s'ajoute.
 * - T6 : suites de droite à gauche (hébreu, arabe) extraites dans l'ordre
 *   visuel, comparées segment par segment à la suite logique attendue,
 *   dont les niveaux sont résolus par l'oracle (UAX #9 simplifié) ;
 * - T7 : formes de présentation arabes (U+FB50–FDFF, U+FE70–FEFF)
 *   ramenées aux lettres de base (NFKC sur ces seules plages).
 * Aucune autre transformation : tout autre écart est une non-conformité.
 */
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { hostname, userInfo } from 'node:os';
import { inflateSync } from 'node:zlib';

import {
  PDFArray,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFNumber,
  PDFRawStream,
  PDFString,
  PDFHexString,
} from 'pdf-lib';
import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';

import type { ValidatedSource } from '../../poc-01b-docx-export/src/source.ts';
import type { CompatibilityReport } from './analyze.ts';
import { mmToPt, PAGE, TOLERANCES, type ExportLimits, type ExportProfile } from './config.ts';
import {
  buildExpected,
  normalizeExpected,
  type ExpectedChar,
  type ExpectedToken,
} from './expected.ts';
import { openPdf, type Glyph, type PageContent } from './extract.ts';
import { inspectPages } from './pages.ts';

export interface ValidationFinding {
  code: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  sha256: string;
  size: number;
  pages: number;
  findings: ValidationFinding[];
  counts: {
    characters: number;
    blocks: number;
    images: number;
    blankPages: number;
    fonts: string[];
    /** Glyphes sans correspondance Unicode admis par la règle T8. */
    unmappedGlyphs?: number;
  };
  durationMs: number;
}

export interface ValidateInput {
  path: string;
  source: ValidatedSource;
  profile: ExportProfile;
  report: CompatibilityReport;
  /** Illustrations exportées (identifiants de ressources). */
  exportedImages: number;
  limits: ExportLimits;
  confidential?: readonly string[];
  /** Rendu visuel de chaque page (niveau 4). */
  visual?: boolean;
}

/** G1 : un pixel CSS, en points. */
const CSS_PIXEL = 0.75;
const inkRight = (glyph: Glyph): number => glyph.x + Math.max(0, glyph.w - CSS_PIXEL);

const SPACE_LIKE = new Set(['\u00A0', '\u202F', '\u2007', '\u2009', '\u2002', '\u2003']);
const FORBIDDEN_KEYS = [
  'JavaScript',
  'JS',
  'OpenAction',
  'AA',
  'Launch',
  'EmbeddedFile',
  'EmbeddedFiles',
  'URI',
  'SubmitForm',
  'ImportData',
  'RichMedia',
  'XFA',
  'AcroForm',
  'GoToR',
  'GoToE',
  'Movie',
  'Sound',
  'Rendition',
  'Annots',
];
const INFO_ALLOWED = new Set(['Title', 'Author', 'Creator', 'Producer', 'CreationDate', 'ModDate']);

function digest(data: Uint8Array): string {
  return createHash('sha256').update(data).digest('hex');
}

/** Niveau 1 : table de références classique exacte (aucune réparation nécessaire). */
function checkXref(bytes: Buffer, findings: ValidationFinding[]): void {
  const tail = bytes.subarray(Math.max(0, bytes.length - 1024)).toString('latin1');
  if (!/%%EOF\s*$/u.test(tail)) {
    findings.push({ code: 'PDF-001', message: 'Marqueur de fin de fichier absent (PDF tronqué).' });
    return;
  }
  const start = /startxref\s+(\d+)\s+%%EOF\s*$/u.exec(tail);
  if (!start) {
    findings.push({ code: 'PDF-006', message: 'Pointeur startxref absent.' });
    return;
  }
  let offset = Number(start[1]);
  const visited = new Set<number>();
  while (Number.isFinite(offset) && !visited.has(offset)) {
    visited.add(offset);
    const head = bytes.subarray(offset, offset + 4).toString('latin1');
    if (head !== 'xref') {
      // Table présente ailleurs dans le fichier : décalages faussés, un
      // lecteur devrait reconstruire la table (réparation, PDF-020).
      const elsewhere = offset < bytes.length && bytes.lastIndexOf('\nxref') > 0;
      findings.push(
        elsewhere
          ? {
              code: 'PDF-020',
              message: 'Table de références décalée : PDF nécessitant une réparation.',
            }
          : { code: 'PDF-006', message: 'Table de références introuvable à la position annoncée.' },
      );
      return;
    }
    const cursor = offset + 4;
    const text = bytes
      .subarray(cursor, Math.min(bytes.length, cursor + 20 * 1024 * 1024))
      .toString('latin1');
    const sections = /^\s*((?:\d+ \d+\s+(?:\d{10} \d{5} [nf]\s*)+)+)trailer/u.exec(text);
    if (!sections?.[1]) {
      findings.push({ code: 'PDF-006', message: 'Table de références illisible.' });
      return;
    }
    for (const section of sections[1].matchAll(/(\d+) (\d+)\s+((?:\d{10} \d{5} [nf]\s*)+)/gu)) {
      let object = Number(section[1]);
      for (const entry of (section[3] ?? '').matchAll(/(\d{10}) (\d{5}) ([nf])/gu)) {
        if (entry[3] === 'n') {
          const at = Number(entry[1]);
          const found = bytes.subarray(at, at + 32).toString('latin1');
          const header = `${String(object)} ${String(Number(entry[2]))} obj`;
          if (!found.startsWith(header)) {
            // En-tête d'objet mal formé à sa place : objet invalide (PDF-007) ;
            // objet intact situé ailleurs : décalage, réparation nécessaire (PDF-020).
            const malformed = /^\d+ \d+ \S/u.test(found);
            const moved = !malformed && bytes.indexOf(`\n${header}`) >= 0;
            findings.push({
              code: moved ? 'PDF-020' : 'PDF-007',
              message: moved
                ? `Objet ${String(object)} hors de la position annoncée (réparation nécessaire).`
                : `Objet ${String(object)} invalide à la position annoncée.`,
            });
            return;
          }
        }
        object += 1;
      }
    }
    const trailer = text.slice(text.indexOf('trailer'), text.indexOf('trailer') + 2000);
    const previous = /\/Prev\s+(\d+)/u.exec(trailer);
    if (!previous) return;
    offset = Number(previous[1]);
  }
}

/** Flux décodé (FlateDecode) ; `null` si la compression est corrompue (PDF-008). */
function decodeStream(stream: PDFRawStream): Buffer | null {
  const filter = stream.dict.get(PDFName.of('Filter'));
  const contents = Buffer.from(stream.getContents());
  if (filter instanceof PDFName && filter.asString() === '/FlateDecode') {
    try {
      return inflateSync(contents);
    } catch {
      return null;
    }
  }
  return contents;
}

/** Dictionnaire et ses dictionnaires directs imbriqués (profondeur bornée). */
function nestedDictionaries(root: PDFDict): PDFDict[] {
  const out: PDFDict[] = [];
  const visit = (value: unknown, depth: number): void => {
    if (depth > 16 || out.length > 10_000) return;
    if (value instanceof PDFDict) {
      out.push(value);
      for (const [, child] of value.entries()) visit(child, depth + 1);
    } else if (value instanceof PDFArray) {
      for (const child of value.asArray()) visit(child, depth + 1);
    }
  };
  visit(root, 0);
  return out;
}

/** Niveau 5 : contenus actifs, pièces jointes, annotations, métadonnées, données internes. */
async function checkSecurity(
  bytes: Buffer,
  input: ValidateInput,
  findings: ValidationFinding[],
): Promise<number> {
  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(bytes, { updateMetadata: false, throwOnInvalidObject: true });
  } catch (error) {
    findings.push({
      code: 'PDF-007',
      message: `Objet PDF invalide : ${error instanceof Error ? error.name : 'erreur'}.`,
    });
    return 0;
  }
  const secrets = new Set<string>(
    [
      input.source.document.projectId,
      input.source.document.manuscriptId,
      input.source.document.revision.id,
      ...input.source.document.blocks.map((block) => block.id),
      ...input.source.document.resources.flatMap((resource) => [resource.id, resource.path]),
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
  const words = [user, hostname()].filter((value) => value.length >= 4);
  const bodyText = input.source.order
    .map((id) => JSON.stringify(input.source.nodes.get(id) ?? ''))
    .join('\n');
  // Identifiants internes (UUID) : une passe, recherche dans un ensemble ; autres secrets : recherche directe.
  const uuidPattern = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/giu;
  const others = [...secrets].filter(
    (secret) => !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(secret),
  );
  const scan = (text: string, where: string): void => {
    for (const match of text.matchAll(uuidPattern)) {
      if (secrets.has(match[0].toLowerCase())) {
        findings.push({ code: 'CONF-LEAK', message: `Identifiant interne présent (${where}).` });
        break;
      }
    }
    for (const secret of others)
      if (text.includes(secret))
        findings.push({ code: 'CONF-LEAK', message: `Donnée interne présente (${where}).` });
    for (const word of words) {
      const pattern = new RegExp(
        `(^|[^\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')}([^\\p{L}\\p{N}]|$)`,
        'u',
      );
      if (
        pattern.test(text) &&
        !bodyText.includes(word) &&
        !(input.profile.author ?? '').includes(word)
      )
        findings.push({ code: 'CONF-LEAK', message: `Nom local présent (${where}).` });
    }
  };
  for (const [ref, object] of pdf.context.enumerateIndirectObjects()) {
    const top =
      object instanceof PDFDict ? object : object instanceof PDFRawStream ? object.dict : null;
    // Dictionnaires directs imbriqués compris (arbre /Names, actions, /EF…).
    for (const dict of top ? nestedDictionaries(top) : []) {
      for (const key of FORBIDDEN_KEYS) {
        const value = dict.get(PDFName.of(key));
        if (value === undefined) continue;
        if (key === 'Annots' && value instanceof PDFArray && value.size() === 0) continue;
        findings.push({
          code:
            key === 'EmbeddedFile' || key === 'EmbeddedFiles'
              ? 'SEC-024'
              : key === 'JavaScript' || key === 'JS'
                ? 'SEC-022'
                : key === 'Annots'
                  ? 'SEC-ANNOT'
                  : 'SEC-023',
          message: `Clé interdite /${key} (objet ${String(ref.objectNumber)}).`,
        });
      }
      for (const key of ['Subtype', 'Type', 'S']) {
        const kind = dict.get(PDFName.of(key));
        if (!(kind instanceof PDFName)) continue;
        const name = kind.asString();
        if (['/EmbeddedFile', '/FileAttachment', '/Filespec'].includes(name))
          findings.push({ code: 'SEC-024', message: `Objet interdit ${name}.` });
        else if (name === '/JavaScript')
          findings.push({ code: 'SEC-022', message: `Objet interdit ${name}.` });
        else if (
          ['/Launch', '/URI', '/SubmitForm', '/ImportData', '/GoToR', '/GoToE'].includes(name) &&
          key === 'S'
        )
          findings.push({ code: 'SEC-023', message: `Action interdite ${name}.` });
      }
    }
    if (object instanceof PDFRawStream) {
      const decoded = decodeStream(object);
      if (decoded === null)
        findings.push({
          code: 'PDF-008',
          message: `Flux ${String(ref.objectNumber)} corrompu (décompression impossible).`,
        });
      else scan(decoded.toString('latin1'), `flux ${String(ref.objectNumber)}`);
    }
  }
  // Arbre de pages : le compte déclaré doit égaler les feuilles réellement présentes.
  const declared = pdf.catalog.Pages().get(PDFName.of('Count'));
  if (!(declared instanceof PDFNumber) || declared.asNumber() !== pdf.getPageCount())
    findings.push({ code: 'PDF-009', message: 'Arbre de pages incohérent.' });
  if (pdf.catalog.get(PDFName.of('Metadata')))
    findings.push({ code: 'MET-XMP', message: 'Métadonnées XMP présentes (non autorisées).' });
  const info = pdf.context.lookup(pdf.context.trailerInfo.Info);
  const values: Record<string, string> = {};
  if (info instanceof PDFDict) {
    for (const [key, value] of info.entries()) {
      const name = key.asString().slice(1);
      if (!INFO_ALLOWED.has(name))
        findings.push({ code: 'MET-FORBIDDEN', message: `Métadonnée non autorisée : ${name}.` });
      values[name] =
        value instanceof PDFString || value instanceof PDFHexString
          ? value.decodeText()
          : String(value);
    }
  }
  const expectedTitle = (() => {
    const title = (input.profile.title ?? '').trim() || input.source.document.title;
    return title.length > 250 ? `${title.slice(0, 249)}…` : title;
  })();
  if ((values['Title'] ?? '') !== expectedTitle)
    findings.push({ code: 'MET-001', message: 'Titre différent du titre autorisé.' });
  const author =
    input.profile.includeAuthor && input.profile.author?.trim()
      ? input.profile.author.trim().slice(0, 250)
      : null;
  if ((values['Author'] ?? null) !== author)
    findings.push({ code: 'MET-002', message: 'Auteur absent ou non autorisé.' });
  const lang = pdf.catalog.get(PDFName.of('Lang'));
  const language =
    lang instanceof PDFString || lang instanceof PDFHexString ? lang.decodeText() : '';
  if (language !== input.profile.language)
    findings.push({ code: 'MET-004', message: 'Langue du document absente ou incorrecte.' });
  if (!values['Producer'] || !values['Creator'] || !values['CreationDate'])
    findings.push({ code: 'MET-005', message: 'Informations de génération incomplètes.' });
  for (const [key, value] of Object.entries(values)) scan(value, `métadonnée ${key}`);
  return pdf.getPageCount();
}

export interface Token {
  /** `blank` : ligne vide déduite de l'interligne (retours explicites consécutifs). */
  kind: 'glyph' | 'line' | 'gap' | 'blank';
  glyph?: Glyph;
  page?: number;
}

const RTL = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/u;
const NEUTRAL = /^[\s\p{P}\p{S}]+$/u;

function glyphText(u: string): string {
  return normalizeExpected(
    u.replace(/[\uFB50-\uFDFF\uFE70-\uFEFF]/gu, (character) => character.normalize('NFKC')),
  );
}

/** Flux du texte principal : glyphes, changements de ligne, écarts (tabulations, cellules). */
export function mainStream(
  pages: readonly PageContent[],
  bands: { top: number; bottom: number; lineSpacing: number },
): { tokens: Token[]; firstOnPage: Map<number, number> } {
  const tokens: Token[] = [];
  const firstOnPage = new Map<number, number>();
  const gaps = new Set<Glyph>();
  for (const page of pages) {
    // Lignes : glyphes consécutifs sur une même ligne de base (exposants compris).
    const lines: Glyph[][] = [];
    let previous: Glyph | null = null;
    for (const glyph of page.glyphs) {
      if (glyph.y >= page.height - bands.top || glyph.y <= bands.bottom) continue;
      const size = Math.max(previous?.size ?? 0, glyph.size);
      // Glyphe de chasse nulle sur la même ligne de base (morceau d'émoji
      // composé placé en arrière sous Windows, signe combinant) : il reste
      // sur la ligne courante et n'en déplace pas l'extrémité.
      if (previous && glyph.w < 0.01 && Math.abs(glyph.y - previous.y) <= 0.6 * size) {
        lines.at(-1)?.push(glyph);
        continue;
      }
      if (
        !previous ||
        glyph.x < previous.x + previous.w - 1 ||
        Math.abs(glyph.y - previous.y) > 0.6 * size
      )
        lines.push([]);
      lines.at(-1)?.push(glyph);
      previous = glyph;
    }
    let above: Glyph | null = null;
    for (const raw of lines) {
      const line = raw;
      if (!firstOnPage.has(page.number)) firstOnPage.set(page.number, tokens.length);
      const head = raw[0];
      if (above && head) {
        // Lignes vides : seuls des retours explicites consécutifs en produisent
        // dans un paragraphe ; ailleurs, les jetons `blank` sont ignorés.
        const step = Math.max(above.size, head.size) * bands.lineSpacing;
        const blanks = Math.round((above.y - head.y) / step) - 1;
        for (let index = 0; index < Math.min(blanks, 64); index += 1)
          tokens.push({ kind: 'blank', page: page.number });
      }
      if (head) above = head;
      tokens.push({ kind: 'line', page: page.number });
      let last: Glyph | null = null;
      let reach = Number.NEGATIVE_INFINITY;
      for (const glyph of raw) {
        if (glyph.w < 0.01) continue;
        // Écarts mesurés dans l'ordre visuel depuis l'extrémité déjà atteinte
        // (tabulations, cellules d'une même ligne).
        if (
          last &&
          glyph.x - reach > 0.2 * Math.max(last.size, glyph.size) &&
          last.u !== ' ' &&
          glyph.u !== ' '
        )
          gaps.add(glyph);
        last = glyph;
        reach = Math.max(reach, glyph.x + glyph.w);
      }
      for (const glyph of line) {
        if (gaps.has(glyph)) tokens.push({ kind: 'gap', page: page.number });
        tokens.push({
          kind: 'glyph',
          glyph: { ...glyph, u: glyphText(glyph.u) },
          page: page.number,
        });
      }
    }
  }
  return { tokens, firstOnPage };
}

/** Glyphe d'espace (ordinaire, insécable, fine) : ses écarts ne sont pas des tabulations. */
function isSpaceGlyph(u: string): boolean {
  return u === ' ' || SPACE_LIKE.has(u);
}

const COMBINING = /^\p{M}+$/u;

/** Deux glyphes visibles dont les boîtes (chasse) se recouvrent nettement. */
function overlappingGlyphs(page: PageContent, top: number, bottom: number): boolean {
  const glyphs = page.glyphs
    .filter(
      (glyph) =>
        glyph.y < page.height - top &&
        glyph.y > bottom &&
        glyph.u.trim() !== '' &&
        !COMBINING.test(glyph.u) &&
        glyph.w > 0.1 * glyph.size &&
        !glyph.invisible,
    )
    .sort((a, b) => a.x - b.x);
  for (let index = 0; index < glyphs.length; index += 1) {
    const a = glyphs[index] as Glyph;
    for (let next = index + 1; next < glyphs.length; next += 1) {
      const b = glyphs[next] as Glyph;
      if (b.x >= a.x + a.w) break;
      const horizontal = Math.min(a.x + a.w, b.x + b.w) - b.x;
      const size = Math.min(a.size, b.size);
      const dy = Math.abs(a.y - b.y);
      // Même ligne de base : le crénage rapproche des glyphes (« r, ») ;
      // seule une superposition quasi totale est retenue.
      const share = dy < 0.05 ? 0.9 : 0.5;
      if (horizontal > share * Math.min(a.w, b.w) && dy < 0.6 * size) return true;
    }
  }
  return false;
}

function sameChar(expected: string, extracted: string): boolean {
  if (expected === extracted) return true;
  if (SPACE_LIKE.has(expected) && (extracted === ' ' || SPACE_LIKE.has(extracted))) return true;
  if (expected === '\u2011' && (extracted === '\u2010' || extracted === '-')) return true;
  return expected.normalize('NFC') === extracted.normalize('NFC');
}

/** Caractères attendus visibles à partir de `from` (au plus `limit`), sans blancs. */
function expectedText(
  expected: readonly ExpectedToken[],
  from: number,
  to: number,
  limit: number,
): string {
  let out = '';
  for (let index = Math.max(0, from); index < Math.min(to, expected.length); index += 1) {
    const token = expected[index];
    if (token?.type === 'char' && token.c.trim() !== '') out += token.c.normalize('NFC');
    if (out.length >= limit) break;
  }
  return out;
}

/** Glyphes visibles du flux extrait à partir de `from` (au plus `limit`), sans blancs. */
function streamText(stream: readonly Token[], from: number, limit: number): string {
  let out = '';
  for (let index = from; index < stream.length && out.length < limit; index += 1) {
    const token = stream[index];
    if (token?.kind === 'glyph' && token.glyph && token.glyph.u.trim() !== '')
      out += token.glyph.u.normalize('NFC');
  }
  return out;
}

/**
 * Nature d'un écart textuel (ORA-001, ORA-002) :
 * - PDF-016 : un caractère substitué, la suite concorde (correspondance Unicode) ;
 * - PDF-014 : le texte extrait reprend un passage déjà rencontré (duplication) ;
 * - PDF-015 : le texte attendu est sauté puis retrouvé plus loin (ordre) ;
 * - PDF-013 : texte attendu absent.
 */
function classifyMismatch(
  expected: readonly ExpectedToken[],
  i: number,
  stream: readonly Token[],
  j: number,
): string {
  // Substitution cohérente (même caractère toujours remplacé par le même glyphe).
  const wanted = (expected[i] as ExpectedChar | undefined)?.c.normalize('NFC') ?? '';
  const got = streamText(stream, j, 1);
  const nextExpected = [...expectedText(expected, i + 1, expected.length, 12)];
  const nextStream = [...streamText(stream, j + 1, 12)];
  if (
    nextExpected.length >= 6 &&
    nextExpected.length === nextStream.length &&
    nextExpected.every(
      (character, index) =>
        character === nextStream[index] || (character === wanted && nextStream[index] === got),
    )
  )
    return 'PDF-016';
  const window = streamText(stream, j, 24);
  if (window.length < 12) return 'PDF-013';
  if (expectedText(expected, 0, i, Number.POSITIVE_INFINITY).includes(window)) return 'PDF-014';
  if (expectedText(expected, i, expected.length, Number.POSITIVE_INFINITY).includes(window)) {
    const skipped = expectedText(expected, i, expected.length, 24);
    return streamText(stream, j, Number.POSITIVE_INFINITY).includes(skipped)
      ? 'PDF-015'
      : 'PDF-013';
  }
  return 'PDF-013';
}

/** Points de code seulement (jamais le texte) : diagnostic des écarts. */
function codePointsOf(text: string): string {
  return [...text]
    .map((character) => `U+${(character.codePointAt(0) ?? 0).toString(16).toUpperCase()}`)
    .join(' ');
}

/** Glyphe sans correspondance Unicode exploitable (table ToUnicode absente). */
function unmapped(u: string): boolean {
  return [...u].every((character) => character === '\u0000');
}

const NEUTRAL_IN_CLUSTER = /^[\p{Cf}\p{M}\uFE0E\uFE0F]$/u;

/** Glyphe de la police de secours : sans correspondance, ou formé de caractères déclarés ou neutres. */
function fallbackGlyph(u: string, declared: ReadonlySet<number>): boolean {
  if (unmapped(u)) return true;
  const points = [...u];
  return (
    points.some((point) => declared.has(point.codePointAt(0) ?? 0)) &&
    points.every(
      (point) => declared.has(point.codePointAt(0) ?? 0) || NEUTRAL_IN_CLUSTER.test(point),
    )
  );
}

/**
 * Suite de graphèmes attendus, à partir de `i`, dont chacun contient au
 * moins un caractère déclaré sans glyphe (rapport : uncoveredCharacters)
 * et ne contient rien d'autre que des caractères déclarés ou neutres
 * (ZWJ, sélecteurs de variante, signes combinants).
 */
function declaredRun(
  expected: readonly ExpectedToken[],
  i: number,
  declared: ReadonlySet<number>,
): { end: number; codePoints: number; text: string } {
  let text = '';
  const owners: number[] = [];
  for (let index = i; index < expected.length && text.length < 256; index += 1) {
    const token = expected[index];
    if (token?.type !== 'char' || token.generated) break;
    for (const _ of token.c) owners.push(index);
    text += token.c;
  }
  let consumed = 0;
  let codePoints = 0;
  for (const { segment } of new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(text)) {
    const points = [...segment];
    const ok =
      points.some((point) => declared.has(point.codePointAt(0) ?? 0)) &&
      points.every(
        (point) => declared.has(point.codePointAt(0) ?? 0) || NEUTRAL_IN_CLUSTER.test(point),
      );
    if (!ok) break;
    consumed += points.length;
    codePoints += points.length;
  }
  const end = consumed === 0 ? i : (owners[consumed - 1] ?? i) + 1;
  return { end, codePoints, text: [...text].slice(0, consumed).join('') };
}

/** Correspondance oracle ↔ flux extrait (règles T1 à T5). */
export function align(
  expected: readonly ExpectedToken[],
  stream: readonly Token[],
  findings: ValidationFinding[],
  declared: ReadonlySet<number> = new Set(),
  counts: { unmapped: number } = { unmapped: 0 },
): Map<number, Token> {
  const matched = new Map<number, Token>();
  // Le flux extrait est mis en NFC par groupes de glyphes d'une même ligne.
  let i = 0;
  let j = 0;
  let pendingCombining = '';
  const fail = (code: string, message: string): void => {
    findings.push({ code, message });
  };
  while (i < expected.length) {
    const e = expected[i];
    const x = stream[j];
    if (!e) break;
    if (e.type === 'page') {
      i += 1;
      continue;
    }
    if (!x) {
      const remaining = expected.slice(i).filter((token) => token.type === 'char').length;
      if (remaining > 0)
        fail(
          'PDF-013',
          `Texte obligatoire manquant : ${String(remaining)} caractère(s) attendus après la fin du PDF.`,
        );
      return matched;
    }
    if (x.kind === 'blank' && e.type !== 'break') {
      j += 1;
      continue;
    }
    if (e.type === 'bound') {
      if (x.kind === 'line' || x.kind === 'gap') {
        i += 1;
        j += 1;
        continue;
      }
      fail(
        'PDF-015',
        `Frontière de bloc ${String(e.block)} absente (blocs fusionnés ou ordre incorrect).`,
      );
      return matched;
    }
    if (e.type === 'break') {
      if (x.kind === 'line' || x.kind === 'blank') {
        i += 1;
        j += 1;
        continue;
      }
      fail('PDF-015', 'Retour explicite absent.');
      return matched;
    }
    if (e.type === 'tab') {
      if (x.kind === 'gap') {
        i += 1;
        j += 1;
        continue;
      }
      // Tabulation en fin de ligne : absorbée par le retour de mise en page (T5).
      if (x.kind === 'line') {
        i += 1;
        j += 1;
        continue;
      }
      fail('PDF-016', 'Tabulation absente.');
      return matched;
    }
    // Caractère attendu.
    // T8 : émojis rendus par la police de secours du système (Windows) :
    // grappe dessinée en plusieurs glyphes, certains sans correspondance
    // Unicode, séparés ou non par de petits écarts. Admis seulement pour une
    // suite de graphèmes entièrement déclarés sans glyphe Noto Serif, si au
    // moins un glyphe est sans correspondance, si les glyphes identifiés
    // apparaissent dans l'ordre attendu et sans dépasser un glyphe par
    // caractère déclaré.
    if (x.kind === 'glyph' && x.glyph && fallbackGlyph(x.glyph.u, declared)) {
      const run = declaredRun(expected, i, declared);
      if (run.end > i) {
        const glyphs: string[] = [];
        let k = j;
        for (;;) {
          const token = stream[k];
          if (
            token?.kind === 'gap' &&
            stream[k + 1]?.kind === 'glyph' &&
            fallbackGlyph(stream[k + 1]?.glyph?.u ?? ' ', declared)
          ) {
            k += 1;
            continue;
          }
          if (token?.kind !== 'glyph' || !token.glyph || !fallbackGlyph(token.glyph.u, declared))
            break;
          glyphs.push(token.glyph.u);
          k += 1;
        }
        let cursor = 0;
        const ordered = glyphs
          .filter((u) => !unmapped(u))
          .every((u) => {
            const found = run.text.indexOf(u, cursor);
            if (found < 0) return false;
            cursor = found + u.length;
            return true;
          });
        if (glyphs.some(unmapped) && ordered && glyphs.length <= run.codePoints) {
          for (let index = i; index < run.end; index += 1) matched.set(index, x);
          counts.unmapped += glyphs.filter(unmapped).length;
          i = run.end;
          j = k;
          continue;
        }
      }
    }
    if (x.kind === 'line') {
      // T4 : retour de mise en page ; une espace attendue peut y être absorbée.
      if (e.c === ' ') {
        const next = stream[j + 1];
        if (!(next?.kind === 'glyph' && next.glyph?.u === ' ')) {
          matched.set(i, x);
          i += 1;
        }
      }
      j += 1;
      continue;
    }
    if (x.kind === 'gap') {
      // T3 : une espace (ordinaire ou insécable) peut être rendue par un
      // simple déplacement, sans glyphe.
      if (isSpaceGlyph(e.c)) {
        matched.set(i, x);
        i += 1;
        j += 1;
        continue;
      }
      // Justification : l'espace insécable précédente a été étirée.
      const before = stream[j - 1];
      if (before?.kind === 'glyph' && before.glyph && isSpaceGlyph(before.glyph.u)) {
        j += 1;
        continue;
      }
      fail('PDF-015', 'Écart horizontal inattendu dans le texte (contenu déplacé ou superposé).');
      return matched;
    }
    // T6 : suite de droite à gauche, affichée inversée sur chaque ligne.
    if (e.rtl && pendingCombining === '') {
      const run: number[] = [];
      for (let k = i; k < expected.length; k += 1) {
        const token = expected[k];
        if (token?.type !== 'char' || !token.rtl) break;
        run.push(k);
      }
      const segment: Token[] = [];
      for (let k = j; k < stream.length; k += 1) {
        const token = stream[k];
        if (
          token?.kind !== 'glyph' ||
          !(RTL.test(token.glyph?.u ?? '') || NEUTRAL.test(token.glyph?.u ?? ''))
        )
          break;
        segment.push(token);
      }
      let accepted = 0;
      for (
        let length = Math.min(segment.length, run.length);
        length > 0 && accepted === 0;
        length -= 1
      ) {
        const visual = segment.slice(0, length).reverse();
        const text = visual.map((token) => token.glyph?.u ?? '').join('');
        const want = run
          .slice(0, text.length)
          .map((index) => (expected[index] as ExpectedChar).c)
          .join('');
        if (text.length > 0 && text.normalize('NFC') === want.normalize('NFC')) {
          let cursor = 0;
          for (const token of visual) {
            for (let n = 0; n < (token.glyph?.u ?? '').length; n += 1) {
              const index = run[cursor];
              if (index !== undefined) matched.set(index, token);
              cursor += 1;
            }
          }
          i += text.length;
          j += length;
          accepted = length;
        }
      }
      if (accepted > 0) continue;
    }
    const u = pendingCombining + (x.glyph?.u ?? '');
    pendingCombining = '';
    if (sameChar(e.c, u)) {
      matched.set(i, x);
      i += 1;
      j += 1;
      continue;
    }
    // T2 : un caractère attendu précomposé peut être rendu en plusieurs glyphes (base + diacritiques).
    if (
      u.length > 0 &&
      e.c.normalize('NFD').startsWith(u.normalize('NFD')) &&
      u.normalize('NFD').length < e.c.normalize('NFD').length
    ) {
      pendingCombining = u;
      j += 1;
      continue;
    }
    // Plusieurs caractères attendus rendus par un seul glyphe (séquences, émojis).
    let combined = e.c;
    let k = i + 1;
    while (k < expected.length && combined.length < u.length) {
      const next = expected[k];
      if (next?.type !== 'char') break;
      combined += next.c;
      k += 1;
    }
    if (combined.normalize('NFC') === u.normalize('NFC')) {
      for (let index = i; index < k; index += 1) matched.set(index, x);
      i = k;
      j += 1;
      continue;
    }
    fail(
      classifyMismatch(expected, i, stream, j),
      `Écart textuel au caractère attendu n° ${String(i)} (attendu U+${(e.c.codePointAt(0) ?? 0).toString(16).toUpperCase()}, obtenu U+${(u.codePointAt(0) ?? 0).toString(16).toUpperCase()} ; attendus ensuite ${codePointsOf(
        expected
          .slice(i, i + 8)
          .map((token) => (token.type === 'char' ? token.c : '·'))
          .join(''),
      )} ; obtenus ensuite ${codePointsOf(
        stream
          .slice(j, j + 8)
          .map((token) =>
            token.kind === 'glyph' ? token.glyph?.u || '∅' : token.kind === 'gap' ? '␣' : '·',
          )
          .join(''),
      )}).`,
    );
    return matched;
  }
  const extra = stream
    .slice(j)
    .filter((token) => token.kind === 'glyph' && token.glyph?.u.trim() !== '').length;
  if (extra > 0)
    findings.push({
      code: 'PDF-014',
      message: `${String(extra)} glyphe(s) en trop après la fin du texte attendu (duplication ou contenu étranger).`,
    });
  return matched;
}

/** Une marque visible (souligné, barré, surlignage) : rectangle rempli sous ou à travers le glyphe. */
function hasRect(
  page: PageContent,
  glyph: Glyph,
  kind: 'underline' | 'strike' | 'highlight',
  color?: string | null,
): boolean {
  const cx = glyph.x + glyph.w / 2;
  return page.rects.some((rect) => {
    if (cx < rect.x0 - 0.5 || cx > rect.x1 + 0.5) return false;
    const height = rect.y1 - rect.y0;
    if (kind === 'underline')
      return (
        height < glyph.size * 0.2 &&
        rect.y1 <= glyph.y + 0.5 &&
        rect.y0 >= glyph.y - glyph.size * 0.35
      );
    if (kind === 'strike')
      return (
        height < glyph.size * 0.2 &&
        rect.y0 >= glyph.y + glyph.size * 0.1 &&
        rect.y1 <= glyph.y + glyph.size * 0.6
      );
    return (
      height >= glyph.size * 0.6 &&
      rect.y0 <= glyph.y &&
      rect.y1 >= glyph.y + glyph.size * 0.5 &&
      (!color || rect.color === color.toLowerCase())
    );
  });
}

export async function validatePdf(input: ValidateInput): Promise<ValidationResult> {
  const started = performance.now();
  const findings: ValidationFinding[] = [];
  const bytes = await readFile(input.path);
  const result: ValidationResult = {
    valid: false,
    sha256: digest(bytes),
    size: bytes.length,
    pages: 0,
    findings,
    counts: { characters: 0, blocks: 0, images: 0, blankPages: 0, fonts: [] },
    durationMs: 0,
  };
  const finish = (): ValidationResult => {
    result.valid = findings.length === 0;
    result.durationMs = performance.now() - started;
    return result;
  };
  // Niveau 1 : structure.
  if (bytes.length === 0) {
    findings.push({ code: 'PDF-004', message: 'Fichier vide.' });
    return finish();
  }
  if (!bytes.subarray(0, 8).toString('latin1').startsWith('%PDF-1.')) {
    // Structure PDF reconnaissable sans signature (PDF-003) ou fichier d'une autre nature (PDF-005).
    const pdfLike =
      bytes.subarray(0, 4).toString('latin1') === '%PDF' ||
      (bytes.indexOf(' 0 obj') >= 0 && bytes.lastIndexOf('%%EOF') >= 0);
    findings.push({
      code: pdfLike ? 'PDF-003' : 'PDF-005',
      message: pdfLike ? 'Signature PDF absente ou incorrecte.' : 'Le fichier n’est pas un PDF.',
    });
    return finish();
  }
  if (bytes.length > input.limits.maxPdfBytes) {
    findings.push({ code: 'LIM-PDF', message: 'PDF au-delà de la taille autorisée.' });
    return finish();
  }
  checkXref(bytes, findings);
  if (findings.length > 0) return finish();
  const pageCount = await checkSecurity(bytes, input, findings);
  if (findings.some((finding) => ['PDF-007', 'PDF-008', 'PDF-009'].includes(finding.code)))
    return finish();
  // Arbre de pages vide : PDF.js reconstruirait des pages orphelines (réparation).
  if (pageCount === 0) {
    findings.push({ code: 'PDF-010', message: 'PDF sans page.' });
    return finish();
  }
  let doc: PDFDocumentProxy;
  try {
    doc = await openPdf(new Uint8Array(bytes));
  } catch (error) {
    findings.push({
      code: 'PDF-008',
      message: `Lecture PDF.js impossible : ${error instanceof Error ? error.name : 'erreur'}.`,
    });
    return finish();
  }
  try {
    result.pages = doc.numPages;
    if (doc.numPages === 0) {
      findings.push({ code: 'PDF-010', message: 'PDF sans page.' });
      return finish();
    }
    if (doc.numPages !== pageCount)
      findings.push({ code: 'PDF-009', message: 'Arbre de pages incohérent.' });
    if (doc.numPages > input.limits.maxPages) {
      findings.push({ code: 'LIM-PAGES', message: 'Nombre de pages au-delà de la limite.' });
      return finish();
    }
    const inspected = await inspectPages(
      new Uint8Array(bytes),
      doc.numPages,
      input.visual !== false,
    );
    const pages: PageContent[] = [];
    for (const [index, item] of inspected.entries()) {
      if (!item.content) {
        findings.push({
          code: 'PDF-008',
          message: `Flux de la page ${String(index + 1)} illisible : ${item.error ?? 'erreur'}.`,
        });
        return finish();
      }
      pages.push(item.content);
    }
    const pageWidth = mmToPt(PAGE.widthMm);
    const pageHeight = mmToPt(PAGE.heightMm);
    const pageTolerance = mmToPt(TOLERANCES.pageMm);
    for (const page of pages) {
      if (
        Math.abs(page.width - pageWidth) > pageTolerance ||
        Math.abs(page.height - pageHeight) > pageTolerance
      )
        findings.push({
          code: 'PDF-011',
          message: `Page ${String(page.number)} : dimensions hors tolérance.`,
        });
      if (page.rotate % 360 !== 0 || page.width > page.height)
        findings.push({
          code: 'PDF-012',
          message: `Page ${String(page.number)} : orientation incorrecte.`,
        });
    }
    if (findings.length > 0) return finish();

    // Niveau 3 (partie 1) : en-têtes, pieds de page, zone imprimable, découpe, polices, couleurs.
    const top = mmToPt(PAGE.margins.top);
    const bottom = mmToPt(PAGE.margins.bottom);
    const left = mmToPt(PAGE.margins.left);
    const right = mmToPt(PAGE.margins.right);
    const tolerance = mmToPt(TOLERANCES.geometryMm);
    const expected = buildExpected(input.source, input.profile, input.exportedImages);
    const fallbackAllowed = input.report.limitations.some(
      (limitation) => limitation.code === 'GLYPH_FALLBACK',
    );
    const fonts = new Set<string>();
    for (const page of pages) {
      const header = page.glyphs
        .filter((glyph) => glyph.y >= page.height - top)
        .map((glyph) => glyph.u)
        .join('');
      const footer = page.glyphs
        .filter((glyph) => glyph.y <= bottom)
        .map((glyph) => glyph.u)
        .join('');
      if ((input.profile.header ?? '').normalize('NFC') !== header.normalize('NFC'))
        findings.push({
          code: 'PAG-020',
          message: `Page ${String(page.number)} : en-tête absent ou incorrect.`,
        });
      if ((input.profile.footerPageNumbers ? String(page.number) : '') !== footer.trim())
        findings.push({
          code: 'PAG-019',
          message: `Page ${String(page.number)} : numérotation absente, discontinue ou incorrecte.`,
        });
      for (const glyph of page.glyphs) {
        fonts.add(glyph.font.replace(/^[A-Z]{6}\+/u, ''));
        if (!glyph.embedded)
          findings.push({
            code: 'PDF-017',
            message: `Police non incorporée (${glyph.font.replace(/^[A-Z]{6}\+/u, '')}).`,
          });
        if (glyph.invisible)
          findings.push({
            code: 'PDF-002',
            message: `Page ${String(page.number)} : texte invisible.`,
          });
        const main = glyph.y < page.height - top && glyph.y > bottom;
        if (main && glyph.color !== expected.textColor && glyph.color !== '#000000')
          findings.push({
            code: 'PDF-002',
            message: `Page ${String(page.number)} : texte de couleur non autorisée (${glyph.color}).`,
          });
        if (
          glyph.x < -tolerance ||
          inkRight(glyph) > page.width + tolerance ||
          glyph.y < 0 ||
          glyph.y > page.height
        )
          findings.push({
            code: 'PDF-019',
            message: `Page ${String(page.number)} : glyphe hors de la page.`,
          });
        else if (
          main &&
          glyph.u.trim() !== '' &&
          (glyph.x < left - tolerance || inkRight(glyph) > page.width - right + tolerance)
        )
          findings.push({
            code: 'PDF-019',
            message: `Page ${String(page.number)} : texte hors de la zone imprimable.`,
          });
        if (
          glyph.clip &&
          glyph.u.trim() !== '' &&
          (glyph.x < glyph.clip.x0 - tolerance ||
            inkRight(glyph) > glyph.clip.x1 + tolerance ||
            glyph.y < glyph.clip.y0 - tolerance ||
            glyph.y > glyph.clip.y1 + tolerance)
        )
          findings.push({
            code: 'PDF-018',
            message: `Page ${String(page.number)} : texte tronqué par une découpe.`,
          });
        if (
          !/NotoSerif|RSExtra|Extra/u.test(glyph.font) &&
          !fallbackAllowed &&
          glyph.u.trim() !== ''
        )
          findings.push({
            code: 'FNT-009',
            message: `Police de substitution non déclarée (${glyph.font.replace(/^[A-Z]{6}\+/u, '')}).`,
          });
      }
      for (const image of page.images) {
        if (
          image.x0 < left - tolerance ||
          image.x1 > page.width - right + tolerance ||
          image.y0 < bottom - tolerance ||
          image.y1 > page.height - top + tolerance
        )
          findings.push({
            code: 'PDF-019',
            message: `Page ${String(page.number)} : illustration hors de la zone imprimable.`,
          });
      }
      // Chevauchement de glyphes : boîtes qui se recouvrent sur plus de la
      // moitié du plus étroit (hors signes combinants et glyphes sans chasse).
      if (overlappingGlyphs(page, top, bottom))
        findings.push({
          code: 'PAG-023',
          message: `Page ${String(page.number)} : glyphes superposés.`,
        });
      // Chevauchement : lignes distinctes trop proches.
      const baselines = [
        ...new Set(
          page.glyphs
            .filter(
              (glyph) => glyph.y < page.height - top && glyph.y > bottom && glyph.u.trim() !== '',
            )
            .map((glyph) => Math.round(glyph.y * 10) / 10),
        ),
      ].sort((a, b) => a - b);
      for (let index = 1; index < baselines.length; index += 1) {
        const gap = (baselines[index] ?? 0) - (baselines[index - 1] ?? 0);
        const lower = page.glyphs.filter(
          (glyph) => Math.abs(glyph.y - (baselines[index - 1] ?? 0)) < 0.06,
        );
        const upper = page.glyphs.filter(
          (glyph) => Math.abs(glyph.y - (baselines[index] ?? 0)) < 0.06,
        );
        const size = Math.min(
          ...lower.map((glyph) => glyph.size),
          ...upper.map((glyph) => glyph.size),
        );
        // Exposants et indices : même ligne (décalage de ligne de base inférieur à 0,6 em).
        if (gap > 0 && gap < 0.6 * size) continue;
        if (gap > 0 && gap < 0.75 * size)
          findings.push({
            code: 'PAG-023',
            message: `Page ${String(page.number)} : lignes superposées.`,
          });
      }
    }
    result.counts.fonts = [...fonts].sort();
    const imageCount = pages.reduce((sum, page) => sum + page.images.length, 0);
    result.counts.images = imageCount;
    if (imageCount !== expected.images)
      findings.push({
        code: 'IMG-COUNT',
        message: `Illustrations : ${String(imageCount)} au lieu de ${String(expected.images)}.`,
      });

    // Niveau 2 : texte, ordre, marques.
    const stream = mainStream(pages, { top, bottom, lineSpacing: input.profile.lineSpacing });
    const declared = new Set(
      input.report.uncoveredCharacters.map((code) => Number.parseInt(code.slice(2), 16)),
    );
    const unmappedCounts = { unmapped: 0 };
    const matched = align(expected.tokens, stream.tokens, findings, declared, unmappedCounts);
    result.counts.unmappedGlyphs = unmappedCounts.unmapped;
    result.counts.characters = expected.tokens.filter((token) => token.type === 'char').length;
    result.counts.blocks = expected.tokens.filter((token) => token.type === 'bound').length;
    const pageOf = new Map(pages.map((page) => [page.number, page]));
    let markErrors = 0;
    const synthesized = new Set(
      input.report.limitations
        .filter((limitation) => limitation.code === 'FONT_VARIANT_MISSING')
        .map((limitation) => limitation.location.item ?? ''),
    );
    expected.tokens.forEach((token, index) => {
      if (token.type !== 'char' || token.generated || token.c.trim() === '') return;
      const glyph = matched.get(index)?.glyph;
      const page = pageOf.get(matched.get(index)?.page ?? 0);
      if (!glyph || !page) return;
      const errors: string[] = [];
      if (/NotoSerif/u.test(glyph.font)) {
        // Variante absente déclarée (FNT-007) : graisse ou italique synthétisés.
        const variant = `${token.bold ? '700' : '400'}-${token.italic ? 'italic' : 'normal'}`;
        if (!synthesized.has(variant)) {
          if (glyph.bold !== token.bold) errors.push('gras');
          if (glyph.italic !== token.italic) errors.push('italique');
        }
      }
      if (token.underline && !hasRect(page, glyph, 'underline')) errors.push('souligné');
      if (token.strike && !hasRect(page, glyph, 'strike')) errors.push('barré');
      if (token.highlight && !hasRect(page, glyph, 'highlight', token.highlight))
        errors.push('surlignage');
      if (errors.length > 0 && markErrors < 5)
        findings.push({
          code: 'STY-MARK',
          message: `Marque perdue (${errors.join(', ')}) au caractère n° ${String(index)}.`,
        });
      if (errors.length > 0) markErrors += 1;
    });

    // Pagination : chapitres et sauts de page commencent une nouvelle page.
    const firstTokenOfPage = new Set(stream.firstOnPage.values());
    for (let index = 0; index < expected.tokens.length; index += 1) {
      if (expected.tokens[index]?.type !== 'page') continue;
      let next = index + 1;
      while (next < expected.tokens.length && expected.tokens[next]?.type !== 'char') next += 1;
      const token = matched.get(next);
      if (!token) continue;
      const position = stream.tokens.indexOf(token);
      const lineStart = position - 1;
      if (!firstTokenOfPage.has(lineStart) && !firstTokenOfPage.has(position))
        findings.push({
          code: 'PAG-008',
          message: `Le bloc suivant un saut de page ou un début de chapitre ne commence pas une nouvelle page.`,
        });
    }
    const blank = new Set(
      pages
        .filter(
          (page) =>
            !page.glyphs.some((glyph) => glyph.y < page.height - top && glyph.y > bottom) &&
            page.images.length === 0,
        )
        .map((page) => page.number),
    );
    result.counts.blankPages = blank.size;
    if (blank.size > expected.blankPages)
      findings.push({
        code: 'PAG-022',
        message: `${String(blank.size - expected.blankPages)} page(s) blanche(s) involontaire(s).`,
      });

    // Niveau 4 : rendu (pages dessinées par le lecteur de pages).
    inspected.forEach((item, index) => {
      const content = pages[index];
      if (!item.ink || !content) return;
      if (item.ink.outside > 0)
        findings.push({
          code: 'PDF-019',
          message: `Page ${String(content.number)} : ${String(item.ink.outside)} pixel(s) d'encre hors de la zone imprimable.`,
        });
      const hasMain =
        content.glyphs.some((glyph) => glyph.y > bottom && glyph.y < content.height - top) ||
        content.images.length > 0;
      if (hasMain && item.ink.ink === 0)
        findings.push({
          code: 'PDF-018',
          message: `Page ${String(content.number)} : contenu présent mais aucun rendu visible.`,
        });
    });
    // Les constats de pages blanches sont rapportés une seule fois.
    const seen = new Set<string>();
    for (let index = findings.length - 1; index >= 0; index -= 1) {
      const key = `${findings[index]?.code ?? ''}|${findings[index]?.message ?? ''}`;
      if (seen.has(key)) findings.splice(index, 1);
      else seen.add(key);
    }
    return finish();
  } finally {
    await doc.destroy();
  }
}
