/**
 * Processus enfant de l'essai de copie interrompue (CA-015.02). Il importe
 * une image fictive ; le parent le tue à un moment variable.
 *
 * Usage : node assetChild.ts <base> <dossier des ressources> <image>
 */
import { AssetStore } from '../../src/assets.ts';
import { openDatabase } from '../../src/connection.ts';

const [path, root, source] = process.argv.slice(2);

if (path === undefined || root === undefined || source === undefined) {
  process.exit(2);
}

const database = openDatabase(path);
const store = new AssetStore(database, root);

// Signal au parent : la copie commence.
process.stdout.write('pret\n');
await store.importFile(source);
database.close();
process.stdout.write('fini\n');
