import type { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';

import type {
  Manuscript,
  CreateManuscriptInput,
  UpdateManuscriptInput,
} from '../models/manuscript.ts';

function validateTitle(title: string): string {
  if (typeof title !== 'string') {
    throw new TypeError('Titre invalide.');
  }

  const normalized = title.trim();

  if (normalized.length === 0) {
    throw new Error('Le titre ne peut pas être vide.');
  }

  if (normalized.length > 255) {
    throw new Error('Le titre dépasse 255 caractères.');
  }

  return normalized;
}

function mapManuscript(row: Record<string, unknown>): Manuscript {
  return {
    id: String(row.id),
    title: String(row.title),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export class ManuscriptRepository {
  private readonly database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.database = database;
  }

  create(input: CreateManuscriptInput): Manuscript {
    const title = validateTitle(input.title);
    const now = new Date().toISOString();

    const manuscript: Manuscript = {
      id: randomUUID(),
      title,
      createdAt: now,
      updatedAt: now,
    };

    this.database
      .prepare(
        `
      INSERT INTO manuscripts (
        id,
        title,
        created_at,
        updated_at
      ) VALUES (?, ?, ?, ?)
    `,
      )
      .run(manuscript.id, manuscript.title, manuscript.createdAt, manuscript.updatedAt);

    return manuscript;
  }

  findById(id: string): Manuscript | null {
    const row = this.database
      .prepare(
        `
      SELECT *
      FROM manuscripts
      WHERE id = ?
    `,
      )
      .get(id);

    return row ? mapManuscript(row) : null;
  }

  findAll(): Manuscript[] {
    const rows = this.database
      .prepare(
        `
      SELECT *
      FROM manuscripts
      ORDER BY updated_at DESC, id ASC
    `,
      )
      .all();

    return rows.map(mapManuscript);
  }

  update(id: string, input: UpdateManuscriptInput): Manuscript {
    const title = validateTitle(input.title);

    const result = this.database
      .prepare(
        `
      UPDATE manuscripts
      SET title = ?,
          updated_at = ?
      WHERE id = ?
    `,
      )
      .run(title, new Date().toISOString(), id);

    if (result.changes === 0) {
      throw new Error('Manuscrit introuvable.');
    }

    const manuscript = this.findById(id);

    if (!manuscript) {
      throw new Error('Manuscrit introuvable.');
    }

    return manuscript;
  }

  delete(id: string): boolean {
    const result = this.database
      .prepare(
        `
      DELETE FROM manuscripts
      WHERE id = ?
    `,
      )
      .run(id);

    return Number(result.changes) > 0;
  }

  count(): number {
    const row = this.database
      .prepare(
        `
      SELECT COUNT(*) AS total
      FROM manuscripts
    `,
      )
      .get();

    return Number(row?.total ?? 0);
  }
}
