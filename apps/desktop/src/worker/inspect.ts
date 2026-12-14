/**
 * Worker isolé « inspect » (REQ-FUN-007.04) : compte les caractères et les
 * mots d'un texte reçu sur l'entrée standard, et écrit le résultat sur la
 * sortie standard.
 *
 * Il n'importe aucun module : ni disque, ni réseau, ni processus. Il est
 * lancé par runIsolated sous le modèle de permissions de Node.
 */

const INPUT_MAX_BYTES = 16 * 1024 * 1024;

export function inspectText(text: string): { characters: number; words: number } {
  const trimmed = text.trim();

  return {
    characters: [...text].length,
    words: trimmed === '' ? 0 : trimmed.split(/\s+/u).length,
  };
}

function main(): void {
  const chunks: Buffer[] = [];
  let received = 0;

  process.stdin.on('data', (chunk: Buffer) => {
    received += chunk.length;

    if (received > INPUT_MAX_BYTES) {
      process.exit(2);
    }

    chunks.push(chunk);
  });

  process.stdin.on('end', () => {
    try {
      const request = JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown;

      if (
        request === null ||
        typeof request !== 'object' ||
        !('text' in request) ||
        typeof request.text !== 'string'
      ) {
        process.exit(2);
      }

      process.stdout.write(JSON.stringify(inspectText(request.text)));
    } catch {
      process.exit(2);
    }
  });
}

// Lancé directement (processus isolé) ; importé seulement par les tests.
if (process.env['ELECTRON_RUN_AS_NODE'] === '1') {
  main();
}
