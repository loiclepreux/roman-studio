import type { DatabaseSync } from 'node:sqlite';
import { randomUUID } from 'node:crypto';

import { transaction } from '../database/transaction.ts';

import type { Chapter, CreateChapterInput, UpdateChapterInput } from '../models/chapter.ts';

function validateTitle(title: string): string {
  if (typeof title !== 'string') {
    throw new TypeError('Titre invalide.');
  }

  const normalized = title.trim();

  if (normalized.length > 255) {
    throw new Error('Le titre dépasse 255 caractères.');
  }

  return normalized;
}

function validateContent(content: string): string {
  if (typeof content !== 'string') {
    throw new TypeError('Contenu invalide.');
  }

  return content;
}

function mapChapter(row: Record<string, unknown>): Chapter {
  return {
    id: String(row.id),
    manuscriptId: String(row.manuscript_id),
    title: String(row.title),
    position: Number(row.position),
    content: String(row.content),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

export class ChapterRepository {
  private readonly database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.database = database;
  }

  private touchManuscript(id: string): void {
    this.database
      .prepare(
        `
      UPDATE manuscripts
      SET updated_at = ?
      WHERE id = ?
    `,
      )
      .run(new Date().toISOString(), id);
  }

  create(input: CreateChapterInput): Chapter {
    const title = validateTitle(input.title);
    const content = validateContent(input.content ?? '');

    return transaction(this.database, () => {
      const row = this.database
        .prepare(
          `
        SELECT COALESCE(MAX(position), -1) + 1
          AS next_position
        FROM chapters
        WHERE manuscript_id = ?
      `,
        )
        .get(input.manuscriptId);

      const now = new Date().toISOString();

      const chapter: Chapter = {
        id: randomUUID(),
        manuscriptId: input.manuscriptId,
        title,
        position: Number(row?.next_position ?? 0),
        content,
        createdAt: now,
        updatedAt: now,
      };

      this.database
        .prepare(
          `
        INSERT INTO chapters (
          id,
          manuscript_id,
          title,
          position,
          content,
          created_at,
          updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
      `,
        )
        .run(
          chapter.id,
          chapter.manuscriptId,
          chapter.title,
          chapter.position,
          chapter.content,
          chapter.createdAt,
          chapter.updatedAt,
        );

      this.touchManuscript(chapter.manuscriptId);

      return chapter;
    });
  }

  findById(id: string): Chapter | null {
    const row = this.database
      .prepare(
        `
      SELECT *
      FROM chapters
      WHERE id = ?
    `,
      )
      .get(id);

    return row ? mapChapter(row) : null;
  }

  findByManuscript(manuscriptId: string): Chapter[] {
    const rows = this.database
      .prepare(
        `
      SELECT *
      FROM chapters
      WHERE manuscript_id = ?
      ORDER BY position ASC
    `,
      )
      .all(manuscriptId);

    return rows.map(mapChapter);
  }

  count(manuscriptId: string): number {
    const row = this.database
      .prepare(
        `
      SELECT COUNT(*) AS total
      FROM chapters
      WHERE manuscript_id = ?
    `,
      )
      .get(manuscriptId);

    return Number(row?.total ?? 0);
  }

  update(id: string, input: UpdateChapterInput): Chapter {
    return transaction(this.database, () => {
      const existing = this.findById(id);

      if (!existing) {
        throw new Error('Chapitre introuvable.');
      }

      if (input.content !== undefined && input.content !== existing.content) {
        const row = this.database.prepare('SELECT rich_content FROM chapters WHERE id = ?').get(id);

        if (row && row.rich_content !== null) {
          throw new Error('Utiliser RichContentRepository pour modifier ce contenu.');
        }
      }

      const title = validateTitle(input.title ?? existing.title);

      const content = validateContent(input.content ?? existing.content);

      this.database
        .prepare(
          `
        UPDATE chapters
        SET title = ?,
            content = ?,
            updated_at = ?
        WHERE id = ?
      `,
        )
        .run(title, content, new Date().toISOString(), id);

      this.touchManuscript(existing.manuscriptId);

      return this.findById(id)!;
    });
  }

  private reorder(manuscriptId: string, chapters: Chapter[]): void {
    const row = this.database
      .prepare(
        `
      SELECT COALESCE(MAX(position), -1) AS maximum
      FROM chapters
      WHERE manuscript_id = ?
    `,
      )
      .get(manuscriptId);

    const offset = Number(row?.maximum ?? -1) + 1;

    this.database
      .prepare(
        `
      UPDATE chapters
      SET position = position + ?
      WHERE manuscript_id = ?
    `,
      )
      .run(offset, manuscriptId);

    const statement = this.database.prepare(`
      UPDATE chapters
      SET position = ?,
          updated_at = ?
      WHERE id = ?
        AND manuscript_id = ?
    `);

    const now = new Date().toISOString();

    chapters.forEach((chapter, index) => {
      statement.run(index, now, chapter.id, manuscriptId);
    });
  }

  move(id: string, targetPosition: number): boolean {
    if (!Number.isInteger(targetPosition)) {
      throw new Error('Position invalide.');
    }

    return transaction(this.database, () => {
      const chapter = this.findById(id);

      if (!chapter) {
        throw new Error('Chapitre introuvable.');
      }

      const chapters = this.findByManuscript(chapter.manuscriptId);

      if (targetPosition < 0 || targetPosition >= chapters.length) {
        throw new Error('Position hors limites.');
      }

      const currentPosition = chapters.findIndex((item) => item.id === id);

      if (currentPosition === targetPosition) {
        return false;
      }

      chapters.splice(currentPosition, 1);
      chapters.splice(targetPosition, 0, chapter);

      this.reorder(chapter.manuscriptId, chapters);
      this.touchManuscript(chapter.manuscriptId);

      return true;
    });
  }

  delete(id: string): boolean {
    return transaction(this.database, () => {
      const chapter = this.findById(id);

      if (!chapter) {
        return false;
      }

      this.database
        .prepare(
          `
        DELETE FROM chapters
        WHERE id = ?
      `,
        )
        .run(id);

      const remaining = this.findByManuscript(chapter.manuscriptId);

      this.reorder(chapter.manuscriptId, remaining);

      this.touchManuscript(chapter.manuscriptId);

      return true;
    });
  }
}
