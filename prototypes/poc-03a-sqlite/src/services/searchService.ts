import type { DatabaseSync } from 'node:sqlite';

import { StatementCache } from '../database/statements.ts';
import { DomainError } from '../domain/errors.ts';
import { isId } from '../domain/ids.ts';

export interface SearchHit {
  blockId: string;
  manuscriptId: string;
  snippet: string;
}

export interface SearchOptions {
  manuscriptId?: string;
  limit?: number;
}

/**
 * Convertit une saisie utilisateur en requête FTS5 sûre.
 *
 * - Les mots sont échappés entre guillemets (aucune syntaxe FTS injectable).
 * - Une expression entre guillemets reste une expression exacte.
 * - Un mot terminé par `*` devient une recherche par préfixe.
 */
export function toFtsQuery(input: string): string {
  const terms: string[] = [];
  const pattern = /"([^"]*)"|(\S+)/gu;

  for (const match of input.matchAll(pattern)) {
    const phrase = match[1];
    const word = match[2];

    if (phrase !== undefined) {
      const clean = phrase.trim();

      if (clean) {
        terms.push(`"${clean.replaceAll('"', '""')}"`);
      }

      continue;
    }

    if (word === undefined) {
      continue;
    }

    const prefix = word.endsWith('*');
    const clean = (prefix ? word.slice(0, -1) : word).replaceAll('"', '');

    if (clean) {
      terms.push(`"${clean}"${prefix ? '*' : ''}`);
    }
  }

  return terms.join(' ');
}

/** Recherche plein texte limitée à un projet (aucun résultat d'un autre projet). */
export class SearchService {
  private readonly sql: StatementCache;

  constructor(database: DatabaseSync) {
    this.sql = new StatementCache(database);
  }

  search(projectId: string, input: string, options: SearchOptions = {}): SearchHit[] {
    if (!isId(projectId)) {
      throw new DomainError('INVALID', 'Projet invalide.');
    }

    const query = toFtsQuery(input);

    if (!query) {
      return [];
    }

    const limit = Math.min(Math.max(options.limit ?? 50, 1), 500);

    return this.sql
      .get(
        `SELECT s.block_id, s.manuscript_id,
                snippet(search_index, 0, '[', ']', '…', 12) AS snippet
         FROM search_index AS s
         JOIN projects AS p ON p.id = s.project_id
         WHERE search_index MATCH ?
           AND s.project_id = ?
           AND (? IS NULL OR s.manuscript_id = ?)
           AND p.deleted_at IS NULL
         ORDER BY rank
         LIMIT ?`,
      )
      .all(query, projectId, options.manuscriptId ?? null, options.manuscriptId ?? null, limit)
      .map((row) => ({
        blockId: String(row['block_id']),
        manuscriptId: String(row['manuscript_id']),
        snippet: String(row['snippet']),
      }));
  }
}
