/**
 * Format natif de sauvegarde Roman Studio (L08.03, repris du POC-05 ;
 * REQ-FUN-073.01).
 *
 *     roman-studio-AAAAMMJJ-HHMMSS-xxxxxxxx.rsbackup   archive ZIP (deflate)
 *     ├─ manifest.json                                manifeste (Zod)
 *     ├─ checksums.json                               SHA-256 de chaque fichier
 *     ├─ database/roman-studio.db                     copie cohérente de la base
 *     ├─ ressources/<2 car.>/<empreinte>              images de l'auteur
 *     └─ sources/<empreinte>.docx                     documents Word importés
 *     roman-studio-…rsbackup.sha256                   empreinte de l'archive entière
 *     roman-studio-…rsbackup.keep                     facultatif : jamais retirée
 *
 * L'heure du nom est l'heure locale de l'auteur.
 */
export const BACKUP_FORMAT = 'rsbackup';
export const BACKUP_FORMAT_VERSION = 1;
export const BACKUP_EXTENSION = '.rsbackup';
export const PARTIAL_SUFFIX = '.partial';
export const CHECKSUM_SUFFIX = '.sha256';
export const KEEP_SUFFIX = '.keep';

export const DATABASE_ENTRY = 'database/roman-studio.db';
export const MANIFEST_ENTRY = 'manifest.json';
export const CHECKSUMS_ENTRY = 'checksums.json';
export const ASSETS_ENTRY = 'ressources';
export const SOURCES_ENTRY = 'sources';

/** Niveau DEFLATE par défaut (POC-05, TECH-006). */
export const DEFAULT_COMPRESSION_LEVEL = 6;

/** Limites de lecture d'une archive (POC-05, BKP-072). */
export interface ExtractionLimits {
  readonly maxEntries: number;
  readonly maxEntryBytes: number;
  readonly maxTotalBytes: number;
  /** Rapport maximal taille décompressée / taille compressée par entrée. */
  readonly maxCompressionRatio: number;
  /** En dessous de cette taille, le rapport n'est pas contrôlé. */
  readonly ratioCheckMinBytes: number;
  readonly maxPathLength: number;
  readonly maxDepth: number;
}

export const DEFAULT_LIMITS: ExtractionLimits = {
  maxEntries: 100_000,
  maxEntryBytes: 4 * 1024 ** 3,
  maxTotalBytes: 64 * 1024 ** 3,
  maxCompressionRatio: 200,
  ratioCheckMinBytes: 1024 * 1024,
  maxPathLength: 200,
  maxDepth: 8,
};
