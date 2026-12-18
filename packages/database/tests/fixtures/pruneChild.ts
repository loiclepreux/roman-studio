/**
 * Processus enfant de l'essai de coupure du tri de l'historique (L08.02) :
 * il trie la base donnée et se tue brutalement juste avant la validation.
 *
 * Usage : node pruneChild.ts <base>
 */
import { openDatabase } from '../../src/connection.ts';
import { pruneHistory } from '../../src/retention.ts';
import { NOW } from './agedNovel.ts';

const [path] = process.argv.slice(2);

if (path === undefined) {
  process.exit(2);
}

const database = openDatabase(path);
pruneHistory(database, {
  now: NOW,
  checkpoint: () => {
    process.kill(process.pid, 'SIGKILL');
    // Sous Windows, l'arrêt peut ne pas être immédiat.
    for (;;) {
      // attente de l'arrêt
    }
  },
});
process.exit(4);
