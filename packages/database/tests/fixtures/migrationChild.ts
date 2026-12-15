/**
 * Processus enfant des essais de migration interrompue (L04.02b). Il est
 * tué brutalement au milieu de l'ouverture protégée de la base.
 *
 * Usage : node migrationChild.ts <base> <dossier des copies> <étape>
 * - <étape> = numéro de migration : tué juste après l'exécution de son SQL,
 *   avant la validation de la transaction ;
 * - <étape> = backup : tué juste après la copie, avant son renommage.
 */
import { DatabaseSync } from 'node:sqlite';

import { migrations } from '../../src/schema/index.ts';
import { openWorkspaceDatabase } from '../../src/startup.ts';

const [path, backupDirectory, step] = process.argv.slice(2);

if (path === undefined || backupDirectory === undefined || step === undefined) {
  process.exit(2);
}

const MARK = '-- rs-crash';

function kill(): never {
  process.kill(process.pid, 'SIGKILL');
  // Sous Windows, l'arrêt peut ne pas être immédiat.
  for (;;) {
    // attente de l'arrêt
  }
}

const exec = DatabaseSync.prototype.exec;

DatabaseSync.prototype.exec = function patched(this: DatabaseSync, sql: string): void {
  exec.call(this, sql);

  if (sql.includes(MARK) || (step === 'backup' && sql.startsWith('VACUUM INTO'))) {
    kill();
  }
};

const registry = migrations.map((migration) =>
  String(migration.version) === step
    ? { ...migration, sql: `${migration.sql}\n${MARK}` }
    : migration,
);

openWorkspaceDatabase(path, registry, { backupDirectory });
// Ne doit jamais arriver : l'étape demandée n'a pas été atteinte.
process.exit(3);
