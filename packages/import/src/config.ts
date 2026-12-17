/**
 * Limites expérimentales (protocole § 17.12, figées pour les essais).
 * Règle : une valeur égale au seuil est acceptée, une valeur supérieure
 * est refusée (cas « en dessous / à égalité / au-dessus », CORPUS-022).
 */
export interface ImportLimits {
  /** Taille du fichier DOCX. */
  maxDocxBytes: number;
  /** Volume total décompressé. */
  maxTotalBytes: number;
  /** Nombre d'entrées ZIP. */
  maxEntries: number;
  /** Taille décompressée d'un composant XML. */
  maxXmlBytes: number;
  /** Profondeur d'imbrication XML. */
  maxXmlDepth: number;
  /** Nombre de nœuds XML par composant. */
  maxXmlNodes: number;
  /** Taille d'une ressource binaire. */
  maxResourceBytes: number;
  /** Ratio de compression d'une entrée (décompressé / compressé). */
  maxRatio: number;
  /** Le ratio n'est contrôlé qu'au-delà de cette taille décompressée. */
  ratioFloorBytes: number;
}

const MIB = 1024 * 1024;

export const DEFAULT_LIMITS: ImportLimits = {
  maxDocxBytes: 256 * MIB,
  maxTotalBytes: 1024 * MIB,
  maxEntries: 10_000,
  maxXmlBytes: 128 * MIB,
  maxXmlDepth: 128,
  maxXmlNodes: 20_000_000,
  maxResourceBytes: 64 * MIB,
  maxRatio: 1000,
  ratioFloorBytes: 1 * MIB,
};

export const REPORT_SCHEMA_VERSION = 1;
export const PACKAGE_SCHEMA_VERSION = 1;

/** Espaces de noms OOXML (Transitional ; Strict détecté et signalé). */
export const NS = {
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
  ct: 'http://schemas.openxmlformats.org/package/2006/content-types',
  rel: 'http://schemas.openxmlformats.org/package/2006/relationships',
  strictW: 'http://purl.oclc.org/ooxml/wordprocessingml/main',
} as const;

export const REL = {
  officeDocument:
    'http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument',
  styles: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles',
  numbering: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering',
  settings: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings',
  footnotes: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/footnotes',
  endnotes: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/endnotes',
  comments: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/comments',
  header: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/header',
  footer: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer',
  image: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
  hyperlink: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink',
  oleObject: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/oleObject',
  package: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/package',
  vbaProject: 'http://schemas.microsoft.com/office/2006/relationships/vbaProject',
  coreProperties:
    'http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties',
  extendedProperties:
    'http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties',
  customProperties:
    'http://schemas.openxmlformats.org/officeDocument/2006/relationships/custom-properties',
} as const;

export const MAIN_CONTENT_TYPES = new Set([
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml',
  'application/vnd.ms-word.document.macroEnabled.main+xml',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.template.main+xml',
  'application/vnd.ms-word.template.macroEnabledTemplate.main+xml',
]);
