import { openDatabase } from '../../src/database/connection.ts';

const [path, manuscriptId, mode] = process.argv.slice(2);

if (!path || !manuscriptId) {
  throw new Error('Arguments manquants.');
}

if (mode !== 'before-commit' && mode !== 'after-commit') {
  throw new Error('Mode inconnu.');
}

const database = openDatabase(path);

database.exec('BEGIN IMMEDIATE');

database
  .prepare(
    `
  UPDATE manuscripts
  SET title = ?
  WHERE id = ?
`,
  )
  .run('Titre modifié', manuscriptId);

if (mode === 'after-commit') {
  database.exec('COMMIT');
}

process.stdout.write('READY\n', () => {
  setInterval(() => {}, 1000);
});
