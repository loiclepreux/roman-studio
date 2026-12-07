import type { DatabaseSync } from 'node:sqlite';

import { defaultPageLayout, type PageLayout } from '../models/pageLayout.ts';

import { transaction } from '../database/transaction.ts';

import { validatePageLayout } from '../validation/pageLayoutValidation.ts';

export class PageLayoutRepository {
  private readonly database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.database = database;
  }

  private requireManuscript(manuscriptId: string): void {
    const row = this.database
      .prepare(
        `
      SELECT id
      FROM manuscripts
      WHERE id = ?
    `,
      )
      .get(manuscriptId);

    if (!row) {
      throw new Error('Manuscrit introuvable.');
    }
  }

  private touchManuscript(manuscriptId: string, now: string): void {
    this.database
      .prepare(
        `
      UPDATE manuscripts
      SET updated_at = ?
      WHERE id = ?
    `,
      )
      .run(now, manuscriptId);
  }

  findByManuscript(manuscriptId: string): PageLayout | null {
    const row = this.database
      .prepare(
        `
      SELECT settings_json
      FROM page_layouts
      WHERE manuscript_id = ?
    `,
      )
      .get(manuscriptId);

    if (!row) {
      return null;
    }

    const layout: unknown = JSON.parse(String(row.settings_json));

    validatePageLayout(layout);

    return layout;
  }

  getOrDefault(manuscriptId: string): PageLayout {
    this.requireManuscript(manuscriptId);

    return this.findByManuscript(manuscriptId) ?? structuredClone(defaultPageLayout);
  }

  save(manuscriptId: string, layout: PageLayout): PageLayout {
    validatePageLayout(layout);

    const serialized = JSON.stringify(layout);

    validatePageLayout(JSON.parse(serialized));

    return transaction(this.database, () => {
      this.requireManuscript(manuscriptId);

      const now = new Date().toISOString();

      this.database
        .prepare(
          `
        INSERT INTO page_layouts (
          manuscript_id,
          settings_json,
          updated_at
        ) VALUES (?, ?, ?)

        ON CONFLICT(manuscript_id)
        DO UPDATE SET
          settings_json = excluded.settings_json,
          updated_at = excluded.updated_at
      `,
        )
        .run(manuscriptId, serialized, now);

      this.touchManuscript(manuscriptId, now);

      return this.findByManuscript(manuscriptId)!;
    });
  }

  reset(manuscriptId: string): PageLayout {
    return this.save(manuscriptId, structuredClone(defaultPageLayout));
  }

  delete(manuscriptId: string): boolean {
    return transaction(this.database, () => {
      const result = this.database
        .prepare(
          `
        DELETE FROM page_layouts
        WHERE manuscript_id = ?
      `,
        )
        .run(manuscriptId);

      const deleted = Number(result.changes) > 0;

      if (deleted) {
        this.touchManuscript(manuscriptId, new Date().toISOString());
      }

      return deleted;
    });
  }
}
