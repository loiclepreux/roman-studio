/**
 * Fragments SQL réutilisés par les migrations.
 *
 * Les contrôles sont volontairement exprimés avec GLOB et des fonctions
 * natives de SQLite afin de rester valides avec `trusted_schema = OFF`.
 */

const HEX = '[0-9a-f]';

const UUID_PATTERN = [8, 4, 4, 4, 12].map((size) => HEX.repeat(size)).join('-');

const ISO_DATE_PATTERN =
  '[0-9][0-9][0-9][0-9]-[0-1][0-9]-[0-3][0-9]T[0-2][0-9]:[0-5][0-9]:[0-5][0-9].[0-9][0-9][0-9]Z';

/** Identifiant UUID en minuscules (8-4-4-4-12). */
export function uuidCheck(column: string): string {
  return `${column} GLOB '${UUID_PATTERN}'`;
}

/** Identifiant UUID facultatif. */
export function optionalUuidCheck(column: string): string {
  return `(${column} IS NULL OR ${uuidCheck(column)})`;
}

/** Date UTC produite par `Date.prototype.toISOString()`. */
export function isoDateCheck(column: string): string {
  return `${column} GLOB '${ISO_DATE_PATTERN}'`;
}

/** Texte non vide après suppression des espaces, borné en longueur. */
export function titleCheck(column: string, maxLength = 200): string {
  return `length(trim(${column})) BETWEEN 1 AND ${String(maxLength)}`;
}

/** Empreinte SHA-256 hexadécimale. */
export function sha256Check(column: string): string {
  return `${column} GLOB '${HEX.repeat(64)}'`;
}

/** Déclencheur refusant la modification de colonnes de parenté. */
export function immutableColumnsTrigger(table: string, columns: readonly string[]): string {
  const condition = columns.map((column) => `NEW.${column} IS NOT OLD.${column}`).join(' OR ');

  return `
    CREATE TRIGGER ${table}_immutable_parent
    BEFORE UPDATE OF ${columns.join(', ')} ON ${table}
    WHEN ${condition}
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE_PARENT: ${table}');
    END;
  `;
}

/** Déclencheurs rendant une table totalement immuable après insertion. */
export function immutableRowTriggers(table: string): string {
  return `
    CREATE TRIGGER ${table}_no_update
    BEFORE UPDATE ON ${table}
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: ${table}');
    END;

    CREATE TRIGGER ${table}_no_delete
    BEFORE DELETE ON ${table}
    BEGIN
      SELECT RAISE(ABORT, 'RS_IMMUTABLE: ${table}');
    END;
  `;
}
