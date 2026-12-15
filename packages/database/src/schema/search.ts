import type { Migration } from '../migrations.ts';

/**
 * Migration 5 « recherche » (L04.01a) : index plein texte FTS5.
 *
 * L'index ne contient que l'état publié de chaque manuscrit. Il est tenu à
 * jour dans la même transaction que la publication d'une révision, en ne
 * réindexant que les blocs ajoutés, modifiés ou retirés (REQ-FUN-012.03,
 * L04.01b). `remove_diacritics 2` rend la recherche insensible aux accents.
 */
export const searchMigration: Migration = {
  version: 5,
  name: 'recherche',
  sql: `
    CREATE VIRTUAL TABLE search_index USING fts5 (
      text,
      block_id UNINDEXED,
      manuscript_id UNINDEXED,
      project_id UNINDEXED,
      tokenize = 'unicode61 remove_diacritics 2'
    );
  `,
};
