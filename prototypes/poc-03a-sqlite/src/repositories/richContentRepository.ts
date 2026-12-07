import type { DatabaseSync } from 'node:sqlite';

import { transaction } from '../database/transaction.ts';

import {
  serializeRichDocument,
  deserializeRichDocument,
  type RichDocument,
} from '../models/richContent.ts';

export interface ChapterContent {
  chapterId: string;
  content: string;
  richContent: RichDocument | null;
}

export class RichContentRepository {
  private readonly database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.database = database;
  }

  save(chapterId: string, content: string, richContent: RichDocument): ChapterContent {
    if (typeof content !== 'string') {
      throw new TypeError('Contenu texte invalide.');
    }

    const serialized = serializeRichDocument(richContent);

    return transaction(this.database, () => {
      const now = new Date().toISOString();

      const result = this.database
        .prepare(
          `
        UPDATE chapters
        SET content = ?,
            rich_content = ?,
            updated_at = ?
        WHERE id = ?
      `,
        )
        .run(content, serialized, now, chapterId);

      if (Number(result.changes) === 0) {
        throw new Error('Chapitre introuvable.');
      }

      this.database
        .prepare(
          `
        UPDATE manuscripts
        SET updated_at = ?
        WHERE id = (
          SELECT manuscript_id
          FROM chapters
          WHERE id = ?
        )
      `,
        )
        .run(now, chapterId);

      const saved = this.findByChapterId(chapterId);

      if (!saved) {
        throw new Error('Chapitre introuvable.');
      }

      return saved;
    });
  }

  findByChapterId(chapterId: string): ChapterContent | null {
    const row = this.database
      .prepare(
        `
      SELECT id, content, rich_content
      FROM chapters
      WHERE id = ?
    `,
      )
      .get(chapterId);

    if (!row) {
      return null;
    }

    return {
      chapterId: String(row.id),
      content: String(row.content),
      richContent:
        row.rich_content === null ? null : deserializeRichDocument(String(row.rich_content)),
    };
  }
}
