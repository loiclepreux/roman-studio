import { test } from 'node:test';
import assert from 'node:assert/strict';

import { openDatabase } from '../src/database/connection.ts';
import { migrateDatabase } from '../src/database/migrate.ts';
import { migrations } from '../src/database/migrations/index.ts';

test('Appliquer la migration initiale', () => {
  const database = openDatabase(':memory:');

  try {
    assert.deepEqual(migrateDatabase(database), [1]);

    const row = database
      .prepare(
        `
      SELECT version FROM schema_migrations
    `,
      )
      .get();

    assert.equal(row?.version, 1);
  } finally {
    database.close();
  }
});

test('Ne pas appliquer deux fois une migration', () => {
  const database = openDatabase(':memory:');

  try {
    migrateDatabase(database);

    assert.deepEqual(migrateDatabase(database), []);

    const row = database
      .prepare(
        `
      SELECT COUNT(*) AS total
      FROM schema_migrations
    `,
      )
      .get();

    assert.equal(row?.total, 1);
  } finally {
    database.close();
  }
});

test('Conserver les données pendant une évolution', () => {
  const database = openDatabase(':memory:');

  try {
    migrateDatabase(database);

    database
      .prepare(
        `
      INSERT INTO manuscripts
      (id, title, created_at, updated_at)
      VALUES (?, ?, ?, ?)
    `,
      )
      .run('test-001', 'Roman fictif', '2026-01-01', '2026-01-01');

    migrateDatabase(database, [
      ...migrations,
      {
        version: 2,
        name: 'test-evolution',
        sql: `
          ALTER TABLE manuscripts
          ADD COLUMN description TEXT DEFAULT '';
        `,
      },
    ]);

    const row = database
      .prepare(
        `
      SELECT title FROM manuscripts
      WHERE id = ?
    `,
      )
      .get('test-001');

    assert.equal(row?.title, 'Roman fictif');
  } finally {
    database.close();
  }
});

test('Annuler une migration défectueuse', () => {
  const database = openDatabase(':memory:');

  try {
    migrateDatabase(database);

    assert.throws(() => {
      migrateDatabase(database, [
        ...migrations,
        {
          version: 2,
          name: 'test-failure',
          sql: `
            CREATE TABLE temporary_test (
              id INTEGER PRIMARY KEY
            );

            INVALID SQL;
          `,
        },
      ]);
    });

    const table = database
      .prepare(
        `
      SELECT name FROM sqlite_schema
      WHERE name = 'temporary_test'
    `,
      )
      .get();

    assert.equal(table, undefined);

    const row = database
      .prepare(
        `
      SELECT MAX(version) AS version
      FROM schema_migrations
    `,
      )
      .get();

    assert.equal(row?.version, 1);
  } finally {
    database.close();
  }
});

test('Refuser une base de version inconnue', () => {
  const database = openDatabase(':memory:');

  try {
    migrateDatabase(database);

    database
      .prepare(
        `
      INSERT INTO schema_migrations
      (version, applied_at)
      VALUES (?, ?)
    `,
      )
      .run(2, '2026-01-01');

    assert.throws(() => migrateDatabase(database), /incompatible/);
  } finally {
    database.close();
  }
});
