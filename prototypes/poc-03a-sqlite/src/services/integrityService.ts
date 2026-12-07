import type { DatabaseSync } from 'node:sqlite';

import { deserializeRichDocument } from '../models/richContent.ts';

import { validatePageLayout } from '../validation/pageLayoutValidation.ts';

import { migrations } from '../database/migrations/index.ts';

export type IntegrityIssueCode =
  | 'SQLITE_INTEGRITY'
  | 'FOREIGN_KEYS_DISABLED'
  | 'FOREIGN_KEY'
  | 'CHAPTER_ORDER'
  | 'RICH_CONTENT'
  | 'PAGE_LAYOUT'
  | 'MIGRATION_HISTORY';

export interface IntegrityIssue {
  code: IntegrityIssueCode;
  entityId: string | null;
  message: string;
}

export interface IntegrityReport {
  valid: boolean;
  checkedAt: string;
  issues: IntegrityIssue[];
}

export class IntegrityService {
  private readonly database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.database = database;
  }

  check(): IntegrityReport {
    const issues: IntegrityIssue[] = [];

    const nested = this.database.isTransaction;

    if (!nested) {
      this.database.exec('BEGIN');
    }

    try {
      this.checkSQLite(issues);
      this.checkForeignKeys(issues);
      this.checkChapterOrder(issues);
      this.checkRichContent(issues);
      this.checkPageLayouts(issues);
      this.checkMigrations(issues);

      if (!nested) {
        this.database.exec('COMMIT');
      }

      return {
        valid: issues.length === 0,
        checkedAt: new Date().toISOString(),
        issues,
      };
    } catch (error) {
      if (!nested && this.database.isTransaction) {
        this.database.exec('ROLLBACK');
      }

      throw error;
    }
  }

  assertValid(): IntegrityReport {
    const report = this.check();

    if (!report.valid) {
      throw new Error(`Intégrité invalide : ${report.issues.length} anomalie(s).`);
    }

    return report;
  }

  private checkSQLite(issues: IntegrityIssue[]): void {
    const rows = this.database.prepare('PRAGMA integrity_check').all();

    for (const row of rows) {
      const message = String(row.integrity_check);

      if (message !== 'ok') {
        issues.push({
          code: 'SQLITE_INTEGRITY',
          entityId: null,
          message,
        });
      }
    }
  }

  private checkForeignKeys(issues: IntegrityIssue[]): void {
    const configuration = this.database.prepare('PRAGMA foreign_keys').get();

    if (Number(configuration?.foreign_keys) !== 1) {
      issues.push({
        code: 'FOREIGN_KEYS_DISABLED',
        entityId: null,
        message: 'Clés étrangères désactivées.',
      });
    }

    const rows = this.database.prepare('PRAGMA foreign_key_check').all();

    for (const row of rows) {
      issues.push({
        code: 'FOREIGN_KEY',
        entityId: null,
        message: `Relation invalide dans ${String(row.table)} ` + `vers ${String(row.parent)}.`,
      });
    }
  }

  private checkChapterOrder(issues: IntegrityIssue[]): void {
    const rows = this.database
      .prepare(
        `
      SELECT id, manuscript_id, position
      FROM chapters
      ORDER BY manuscript_id, position
    `,
      )
      .all();

    const positions = new Map<string, number>();

    for (const row of rows) {
      const manuscriptId = String(row.manuscript_id);

      const expected = positions.get(manuscriptId) ?? 0;

      const actual = Number(row.position);

      if (actual !== expected) {
        issues.push({
          code: 'CHAPTER_ORDER',
          entityId: String(row.id),
          message: `Position ${actual}, position attendue ${expected}.`,
        });
      }

      positions.set(manuscriptId, expected + 1);
    }
  }

  private checkRichContent(issues: IntegrityIssue[]): void {
    const rows = this.database
      .prepare(
        `
      SELECT id, rich_content
      FROM chapters
      WHERE rich_content IS NOT NULL
    `,
      )
      .all();

    for (const row of rows) {
      try {
        deserializeRichDocument(String(row.rich_content));
      } catch (error) {
        issues.push({
          code: 'RICH_CONTENT',
          entityId: String(row.id),
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  private checkPageLayouts(issues: IntegrityIssue[]): void {
    const rows = this.database
      .prepare(
        `
      SELECT manuscript_id, settings_json
      FROM page_layouts
    `,
      )
      .all();

    for (const row of rows) {
      try {
        const layout: unknown = JSON.parse(String(row.settings_json));

        validatePageLayout(layout);
      } catch (error) {
        issues.push({
          code: 'PAGE_LAYOUT',
          entityId: String(row.manuscript_id),
          message: error instanceof Error ? error.message : String(error),
        });
      }
    }
  }

  private checkMigrations(issues: IntegrityIssue[]): void {
    const rows = this.database
      .prepare(
        `
      SELECT version
      FROM schema_migrations
      ORDER BY version
    `,
      )
      .all();

    const expected = migrations.map((migration) => migration.version);

    const actual = rows.map((row) => Number(row.version));

    if (
      actual.length !== expected.length ||
      actual.some((version, index) => version !== expected[index])
    ) {
      issues.push({
        code: 'MIGRATION_HISTORY',
        entityId: null,
        message: 'Historique des migrations incompatible.',
      });
    }
  }
}
