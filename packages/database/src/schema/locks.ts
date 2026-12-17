import type { Migration } from '../migrations.ts';

/**
 * Migration 11 « verrous » (L06.04 ; REQ-FUN-028.02, CA-028.02).
 *
 * Verrou d'un chapitre, enregistré dans chaque révision comme le titre :
 * l'historique garde quand un chapitre était verrouillé. Les révisions
 * existantes reçoivent « non verrouillé ».
 */
export const locksMigration: Migration = {
  version: 11,
  name: 'verrous',
  sql: `
    ALTER TABLE revision_chapters
      ADD COLUMN locked INTEGER NOT NULL DEFAULT 0 CHECK (locked IN (0, 1));
  `,
};
