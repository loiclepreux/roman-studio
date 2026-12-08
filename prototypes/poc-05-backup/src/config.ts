/** Format natif de sauvegarde Roman Studio (TECH-001). */
export const BACKUP_FORMAT = 'rsbackup';
export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_EXTENSION = '.rsbackup';
export const PARTIAL_SUFFIX = '.partial';
export const CHECKSUM_SUFFIX = '.sha256';
export const KEEP_SUFFIX = '.keep';

/** Version du schéma SQLite de l'espace de travail (S1 à S4 de POC-03A + S5). */
export const WORKSPACE_SCHEMA_VERSION = 5;

export const DATABASE_ENTRY = 'database/roman-studio.sqlite';
export const MANIFEST_ENTRY = 'manifest.json';
export const CHECKSUMS_ENTRY = 'checksums.json';

/** Niveau DEFLATE par défaut (TECH-006). */
export const DEFAULT_COMPRESSION_LEVEL = 6;

/**
 * Limites d'extraction (BKP-072, SEC-014 à SEC-021).
 * Valeurs du profil « normal » ; les tests utilisent un profil réduit.
 */
export interface ExtractionLimits {
  maxEntries: number;
  maxEntryBytes: number;
  maxTotalBytes: number;
  /** Rapport maximal taille décompressée / taille compressée par entrée. */
  maxCompressionRatio: number;
  /** Au-delà de cette taille, le rapport n'est pas contrôlé (petits fichiers JSON). */
  ratioCheckMinBytes: number;
  maxPathLength: number;
  maxDepth: number;
}

export const DEFAULT_LIMITS: ExtractionLimits = {
  maxEntries: 100_000,
  maxEntryBytes: 4 * 1024 ** 3,
  maxTotalBytes: 64 * 1024 ** 3,
  maxCompressionRatio: 200,
  ratioCheckMinBytes: 1024 * 1024,
  maxPathLength: 200,
  maxDepth: 16,
};
