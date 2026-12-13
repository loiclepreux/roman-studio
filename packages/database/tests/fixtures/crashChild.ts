/**
 * Processus enfant des essais de panne (CA-012.04, scénario de réception
 * du chapitre 12). Il est tué brutalement à un moment précis.
 *
 * Usage : node crashChild.ts <base> <after-commit|in-consumer> <commandId>
 */
import { searchIndexConsumer, openNoteApp } from './noteApp.ts';

const [path, mode, commandId] = process.argv.slice(2);

if (path === undefined || commandId === undefined) {
  process.exit(2);
}

function kill(): never {
  process.kill(process.pid, 'SIGKILL');
  // Sous Windows, l'arrêt peut ne pas être immédiat.
  for (;;) {
    // attente de l'arrêt
  }
}

if (mode === 'after-commit') {
  // La note et son événement sont validés, puis le processus meurt avant
  // toute diffusion.
  const app = openNoteApp(path);
  const response = await app.bus.dispatch('note:create', {
    requestId: '11111111-1111-4111-8111-000000000001',
    commandId,
    payload: { title: 'Avant la panne' },
  });

  if (!response.ok) {
    process.exit(3);
  }

  kill();
}

if (mode === 'in-consumer') {
  // Le consommateur a commencé son travail quand le processus meurt :
  // sa transaction n'est jamais validée.
  const app = openNoteApp(path, (database) => {
    const index = searchIndexConsumer(database);
    return [
      {
        name: index.name,
        accepts: index.accepts,
        async handle(event) {
          await index.handle(event);
          kill();
        },
      },
    ];
  });
  await app.dispatcher.deliverPending();
}

process.exit(4);
