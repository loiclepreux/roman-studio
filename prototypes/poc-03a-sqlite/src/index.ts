import { openDatabase } from './database/connection.ts';
import { initializeDatabase } from './database/initialize.ts';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const databasePath = join(tmpdir(), 'roman-studio-poc-03a', 'prototype.sqlite');

const database = openDatabase(databasePath);

try {
  initializeDatabase(database);

  console.log('=== ROMAN STUDIO — SQLITE ===');
  console.log('Base de données :', databasePath);

  const tables = database
    .prepare(
      `
    SELECT name
    FROM sqlite_schema
    WHERE type = 'table'
      AND name NOT LIKE 'sqlite_%'
    ORDER BY name
  `,
    )
    .all();

  console.log('\n=== TABLES ===');
  console.table(tables);

  console.log('\n=== INTEGRITE ===');

  console.log(database.prepare('PRAGMA integrity_check').get());

  console.log('Violations des relations :', database.prepare('PRAGMA foreign_key_check').all());

  console.log('\nSchéma SQLite initialisé.');
} finally {
  database.close();
  console.log('Connexion fermée.');
}
