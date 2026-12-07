/**
 * S4 — Recherche plein texte FTS5.
 *
 * L'index ne contient que l'état publié (head) de chaque manuscrit.
 * Il est maintenu par le service de révisions dans la même transaction
 * que la publication de la révision (réindexation ciblée des blocs
 * ajoutés, modifiés ou retirés).
 *
 * `remove_diacritics 2` rend la recherche insensible aux accents.
 */
export const s4Search = `
  CREATE VIRTUAL TABLE search_index USING fts5 (
    text,
    block_id UNINDEXED,
    manuscript_id UNINDEXED,
    project_id UNINDEXED,
    tokenize = 'unicode61 remove_diacritics 2'
  );
`;
