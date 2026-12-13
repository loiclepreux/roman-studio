import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { openDatabase, readPragma } from '../src/connection.ts';
import { currentSchemaVersion, migrateDatabase, MigrationError } from '../src/migrations.ts';
import { socleMigration } from '../src/socle.ts';
import { withTempDirectory } from './helpers.ts';

function tables(path: string): string[] {
  const database = openDatabase(path);
  try {
    return database
      .prepare("SELECT name FROM sqlite_schema WHERE type = 'table' ORDER BY name")
      .all()
      .map((row) => String(row['name']));
  } finally {
    database.close();
  }
}

describe('Connexion et migration socle (décisions 1 et 2 du 2026-12-13)', () => {
  it('ouvre la base avec clés étrangères, WAL et synchronous FULL', async () => {
    await withTempDirectory(async (directory) => {
      const database = openDatabase(join(directory, 'socle.db'));
      try {
        expect(readPragma(database, 'foreign_keys')).toBe(1);
        expect(readPragma(database, 'journal_mode')).toBe('wal');
        expect(readPragma(database, 'synchronous')).toBe(2);
        expect(readPragma(database, 'trusted_schema')).toBe(0);
      } finally {
        database.close();
      }
    });
  });

  it('crée uniquement les tables du noyau, une seule fois', async () => {
    await withTempDirectory(async (directory) => {
      const path = join(directory, 'socle.db');

      for (const expected of [[1], []]) {
        const database = openDatabase(path);
        try {
          expect(migrateDatabase(database, [socleMigration])).toEqual(expected);
          expect(currentSchemaVersion(database)).toBe(1);
        } finally {
          database.close();
        }
      }

      expect(tables(path).filter((name) => !name.startsWith('sqlite_'))).toEqual([
        'command_results',
        'event_receipts',
        'outbox_events',
        'schema_migrations',
      ]);
    });
  });

  it('refuse une migration modifiée après application', async () => {
    await withTempDirectory(async (directory) => {
      const database = openDatabase(join(directory, 'socle.db'));
      try {
        migrateDatabase(database, [socleMigration]);
        const altered = { ...socleMigration, sql: `${socleMigration.sql}\n-- modifiée` };
        expect(() => migrateDatabase(database, [altered])).toThrow(MigrationError);
      } finally {
        database.close();
      }
    });
  });

  it('refuse une base plus récente que l’application, sans la modifier', async () => {
    await withTempDirectory(async (directory) => {
      const database = openDatabase(join(directory, 'socle.db'));
      try {
        const future = {
          version: 2,
          name: 'future',
          sql: 'CREATE TABLE future (x INTEGER) STRICT;',
        };
        migrateDatabase(database, [socleMigration, future]);
        expect(() => migrateDatabase(database, [socleMigration])).toThrow(MigrationError);
        expect(currentSchemaVersion(database)).toBe(2);
      } finally {
        database.close();
      }
    });
  });

  it('une migration en échec laisse la base dans son état précédent', async () => {
    await withTempDirectory(async (directory) => {
      const database = openDatabase(join(directory, 'socle.db'));
      try {
        const broken = { version: 2, name: 'cassée', sql: 'CREATE TABLE ok (x INTEGER); SELEC;' };
        expect(() => migrateDatabase(database, [socleMigration, broken])).toThrow();
        expect(currentSchemaVersion(database)).toBe(0);
      } finally {
        database.close();
      }
    });
  });
});
