import type { Migration } from '../migrations.ts';
import { socleMigration } from '../socle.ts';
import { annexesMigration } from './annexes.ts';
import { annotationsMigration } from './annotations.ts';
import { assetLinksMigration } from './assetLinks.ts';
import { assetsMigration } from './assets.ts';
import { constraintsMigration } from './constraints.ts';
import { revisionsMigration } from './revisions.ts';
import { searchMigration } from './search.ts';
import { settingsMigration } from './settings.ts';
import { importsMigration } from './imports.ts';
import { snapshotsMigration } from './snapshots.ts';
import { prunesMigration } from './prunes.ts';
import { locksMigration } from './locks.ts';
import { worksMigration } from './works.ts';
import { structureMigration } from './structure.ts';

export { annexesMigration } from './annexes.ts';
export { annotationsMigration } from './annotations.ts';
export { assetLinksMigration } from './assetLinks.ts';
export {
  ASSET_MAX_BYTES,
  ASSET_MEDIA_TYPES,
  assetsMigration,
  type AssetMediaType,
} from './assets.ts';
export { constraintsMigration } from './constraints.ts';
export { revisionsMigration } from './revisions.ts';
export { searchMigration } from './search.ts';
export { settingsMigration } from './settings.ts';
export { importsMigration } from './imports.ts';
export { snapshotsMigration } from './snapshots.ts';
export { prunesMigration } from './prunes.ts';
export { locksMigration } from './locks.ts';
export { worksMigration } from './works.ts';
export { ENTITY_KINDS, structureMigration, type EntityKind } from './structure.ts';

/**
 * Registre complet des migrations de Roman Studio, dans l'ordre. Une base
 * créée en L03 (version 1, socle) est mise à jour vers la dernière version
 * sans perte (REQ-FUN-014.03).
 */
export const migrations: readonly Migration[] = [
  socleMigration,
  structureMigration,
  constraintsMigration,
  revisionsMigration,
  searchMigration,
  annexesMigration,
  assetsMigration,
  assetLinksMigration,
  settingsMigration,
  worksMigration,
  locksMigration,
  importsMigration,
  snapshotsMigration,
  prunesMigration,
  annotationsMigration,
];
