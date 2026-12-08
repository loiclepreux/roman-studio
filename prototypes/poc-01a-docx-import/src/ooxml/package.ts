/**
 * Paquet OOXML : types de contenus, relations, parties, métadonnées.
 * Toute cible de relation est résolue dans l'archive ; une cible qui
 * sortirait du paquet est refusée (SEC-025) et n'est jamais lue.
 */
import { posix } from 'node:path';

import { MAIN_CONTENT_TYPES, NS, REL, type ImportLimits } from '../config.ts';
import { ImportError } from '../errors.ts';
import type { DocxArchive } from '../zip/archive.ts';
import {
  attr,
  children,
  descendants,
  isElement,
  parseXml,
  textContent,
  type XmlElement,
} from '../xml/tree.ts';

export interface Relationship {
  id: string;
  type: string;
  target: string;
  external: boolean;
  /** Partie résolue dans l'archive (interne seulement). */
  part?: string;
  /** Cible interne absente de l'archive. */
  missing: boolean;
}

export interface PackageAnomaly {
  code: string;
  severity: 'blocking' | 'major' | 'minor' | 'info';
  part: string;
  message: string;
}

export interface OoxmlPackage {
  archive: DocxArchive;
  limits: ImportLimits;
  contentTypes: { defaults: Map<string, string>; overrides: Map<string, string> };
  mainPart: string;
  mainContentType: string;
  rootRelationships: Relationship[];
  /** Relations par partie source (chargées à la demande). */
  relationships(part: string): Promise<Map<string, Relationship>>;
  xml(part: string): Promise<XmlElement>;
  contentType(part: string): string | undefined;
  anomalies: PackageAnomaly[];
}

function packageError(message: string): ImportError {
  return new ImportError('INVALID_PACKAGE', `Paquet OOXML invalide : ${message}.`);
}

/** Nom de partie OOXML (sans « / » initial), résolu de façon sûre. */
export function resolvePart(sourcePart: string, target: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(target.split('#')[0] ?? '');
  } catch {
    return null;
  }
  if (decoded.includes('\\') || /^[a-zA-Z]:/u.test(decoded) || decoded.startsWith('//'))
    return null;
  const segments = decoded.startsWith('/')
    ? []
    : posix
        .dirname(sourcePart)
        .split('/')
        .filter((segment) => segment !== '' && segment !== '.');
  for (const segment of decoded.split('/')) {
    if (segment === '' || segment === '.') continue;
    if (segment === '..') {
      // Sortie du paquet : refusée, jamais normalisée silencieusement.
      if (segments.length === 0) return null;
      segments.pop();
    } else {
      segments.push(segment);
    }
  }
  return segments.length === 0 ? null : segments.join('/');
}

function relsPartFor(part: string): string {
  const directory = posix.dirname(part);
  const name = posix.basename(part);
  return directory === '.' ? `_rels/${name}.rels` : `${directory}/_rels/${name}.rels`;
}

export async function openPackage(
  archive: DocxArchive,
  limits: ImportLimits,
): Promise<OoxmlPackage> {
  const anomalies: PackageAnomaly[] = [];
  const xmlCache = new Map<string, XmlElement>();
  const relsCache = new Map<string, Map<string, Relationship>>();

  const findEntry = (part: string): string | undefined =>
    archive.byLowerName.get(part.toLowerCase());

  const xml = async (part: string): Promise<XmlElement> => {
    const cached = xmlCache.get(part);
    if (cached) {
      return cached;
    }
    const entry = findEntry(part);
    if (entry === undefined) {
      throw packageError(`partie absente (${part})`);
    }
    const element = parseXml(await archive.read(entry, limits.maxXmlBytes), part, limits);
    xmlCache.set(part, element);
    return element;
  };

  // [Content_Types].xml (XML-001)
  if (findEntry('[Content_Types].xml') === undefined) {
    throw packageError('types de contenus absents');
  }
  const typesRoot = await xml('[Content_Types].xml');
  if (typesRoot.uri !== NS.ct || typesRoot.local !== 'Types') {
    throw packageError('types de contenus non conformes');
  }
  const defaults = new Map<string, string>();
  const overrides = new Map<string, string>();
  for (const item of children(typesRoot, NS.ct, 'Default')) {
    const extension = attr(item, '', 'Extension');
    const type = attr(item, '', 'ContentType');
    if (extension && type) {
      defaults.set(extension.toLowerCase(), type);
    }
  }
  for (const item of children(typesRoot, NS.ct, 'Override')) {
    const name = attr(item, '', 'PartName');
    const type = attr(item, '', 'ContentType');
    if (name && type) {
      overrides.set(name.replace(/^\//u, '').toLowerCase(), type);
    }
  }

  const contentType = (part: string): string | undefined =>
    overrides.get(part.toLowerCase()) ??
    defaults.get(/\.([^./]+)$/u.exec(part)?.[1]?.toLowerCase() ?? '');

  const relationships = async (part: string): Promise<Map<string, Relationship>> => {
    const cached = relsCache.get(part);
    if (cached) {
      return cached;
    }
    const relsPart = part === '' ? '_rels/.rels' : relsPartFor(part);
    const map = new Map<string, Relationship>();
    if (findEntry(relsPart) !== undefined) {
      const root = await xml(relsPart);
      if (root.uri !== NS.rel || root.local !== 'Relationships') {
        throw packageError(`relations non conformes (${relsPart})`);
      }
      for (const item of children(root, NS.rel, 'Relationship')) {
        const id = attr(item, '', 'Id');
        const type = attr(item, '', 'Type');
        const target = attr(item, '', 'Target');
        if (!id || !type || target === undefined) {
          throw packageError(`relation incomplète (${relsPart})`);
        }
        if (map.has(id)) {
          // XML-010 : référence ambiguë, aucune des deux cibles n'est fiable.
          throw packageError(`identifiant de relation dupliqué (${relsPart})`);
        }
        const external = attr(item, '', 'TargetMode') === 'External';
        const relationship: Relationship = { id, type, target, external, missing: false };
        if (!external) {
          const resolved = resolvePart(part === '' ? '' : part, target);
          if (resolved === null) {
            anomalies.push({
              code: 'RELATIONSHIP_OUTSIDE_PACKAGE',
              severity: 'major',
              part: relsPart,
              message: 'Cible de relation hors du paquet : ignorée, jamais lue.',
            });
            relationship.missing = true;
          } else {
            const entry = findEntry(resolved);
            if (entry === undefined) {
              relationship.missing = true;
            } else {
              relationship.part = entry;
            }
          }
        }
        map.set(id, relationship);
      }
    }
    relsCache.set(part, map);
    return map;
  };

  // Relations racine (XML-002) et document principal (XML-003).
  if (findEntry('_rels/.rels') === undefined) {
    throw packageError('relations principales absentes');
  }
  const rootRelationships = [...(await relationships('')).values()];
  const office = rootRelationships.find(
    (relationship) =>
      relationship.type === REL.officeDocument ||
      relationship.type ===
        'http://purl.oclc.org/ooxml/officeDocument/relationships/officeDocument',
  );
  if (!office || office.external) {
    throw packageError('document principal non déclaré');
  }
  if (office.type !== REL.officeDocument) {
    throw new ImportError('UNSUPPORTED_FORMAT', 'Variante OOXML Strict non prise en charge.');
  }
  if (!office.part) {
    throw packageError('document principal absent');
  }
  const mainContentType = contentType(office.part) ?? '';
  if (!MAIN_CONTENT_TYPES.has(mainContentType)) {
    throw new ImportError('UNSUPPORTED_FORMAT', 'Le paquet n’est pas un document Word.');
  }

  // Contrôle des types de contenus déclarés pour toutes les parties.
  for (const entry of archive.entries.values()) {
    if (
      !entry.directory &&
      contentType(entry.name) === undefined &&
      entry.name !== '[Content_Types].xml'
    ) {
      anomalies.push({
        code: 'CONTENT_TYPE_MISSING',
        severity: 'minor',
        part: entry.name,
        message: 'Partie sans type de contenu déclaré.',
      });
    }
  }

  return {
    archive,
    limits,
    contentTypes: { defaults, overrides },
    mainPart: office.part,
    mainContentType,
    rootRelationships,
    relationships,
    xml,
    contentType,
    anomalies,
  };
}

export interface DocumentMetadata {
  core: Record<string, string>;
  custom: Record<string, string>;
  application?: string;
  languages: string[];
}

/** Propriétés documentaires (IMP-016, CRIT-021). */
export async function readMetadata(pkg: OoxmlPackage): Promise<DocumentMetadata> {
  const metadata: DocumentMetadata = { core: {}, custom: {}, languages: [] };

  for (const relationship of pkg.rootRelationships) {
    if (!relationship.part || relationship.external) {
      continue;
    }
    if (relationship.type === REL.coreProperties) {
      const root = await pkg.xml(relationship.part);
      for (const item of children(root)) {
        const value = textContent(item);
        metadata.core[item.local] = value;
        if (item.local === 'language' && value) {
          metadata.languages.push(value);
        }
      }
    } else if (relationship.type === REL.customProperties) {
      const root = await pkg.xml(relationship.part);
      for (const item of children(root)) {
        const name = attr(item, '', 'name');
        const value = item.children.find(isElement);
        if (name !== undefined) {
          metadata.custom[name] = value ? textContent(value) : '';
        }
      }
    } else if (relationship.type === REL.extendedProperties) {
      const root = await pkg.xml(relationship.part);
      const application = [...descendants(root)].find((element) => element.local === 'Application');
      if (application) {
        metadata.application = textContent(application);
      }
    }
  }

  return metadata;
}
