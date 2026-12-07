import type { DatabaseSync } from 'node:sqlite';
import { migrateDatabase } from './migrate.ts';

export function initializeDatabase(database: DatabaseSync): void {
  const executed = migrateDatabase(database);

  if (executed.length === 0) {
    console.log('Base de données déjà à jour.');
    return;
  }

  console.log('Migrations appliquées :', executed.join(', '));
}
