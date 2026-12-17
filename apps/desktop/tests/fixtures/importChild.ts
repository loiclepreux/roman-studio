/**
 * Processus enfant des essais de coupure de l'importation (L07.02 ;
 * REQ-FUN-031.02) : il prépare puis confirme l'importation d'un document
 * fictif et se tue brutalement à un point donné de la confirmation.
 *
 * Usage : node importChild.ts <dossier> <document.docx> <source|images|database|aucun>
 */
import { openImportsApp } from './importsApp.ts';

const [directory, document, point] = process.argv.slice(2);

if (directory === undefined || document === undefined || point === undefined) {
  process.exit(2);
}

function kill(): never {
  process.kill(process.pid, 'SIGKILL');
  // Sous Windows, l'arrêt peut ne pas être immédiat.
  for (;;) {
    // attente de l'arrêt
  }
}

const app = openImportsApp(directory, {
  checkpoint: (reached) => {
    if (reached === point) {
      kill();
    }
  },
});
app.choose(document);
const { token } = await app.data<{ token: string }>('imports:choose', {});
const { importId } = await app.data<{ importId: string }>('imports:prepare', { token });
await app.data('imports:confirm', { importId });

if (point === 'aucun') {
  kill();
}

process.exit(4);
