/**
 * Worker isolé « docx » (L07.01 ; REQ-FUN-007.04, 031.01, 031.03) : analyse
 * un document Word reçu en mémoire sur l'entrée standard et écrit le
 * résultat sur la sortie standard.
 *
 * Lancé par runIsolated sous le modèle de permissions de Node : il ne lit
 * que son propre fichier (construit d'un seul tenant), n'écrit rien, ne
 * lance ni processus ni thread. Le document n'est jamais exécuté : macros
 * et objets intégrés sont seulement nommés dans le rapport. Les tests
 * vérifient que le fichier construit n'utilise aucun module réseau.
 */
import { analyzeDocument, isImportError } from '@roman-studio/import';

/** Document de 64 Mo au plus, en base64 dans une requête JSON. */
const INPUT_MAX_BYTES = 96 * 1024 * 1024;

export async function analyzeRequest(request: unknown): Promise<unknown> {
  if (
    request === null ||
    typeof request !== 'object' ||
    !('document' in request) ||
    typeof request.document !== 'string'
  ) {
    return { ok: false, code: 'INVALID_REQUEST', message: 'Requête invalide.' };
  }

  try {
    const analysis = await analyzeDocument(Buffer.from(request.document, 'base64'));
    return {
      ok: true,
      analysis: {
        report: analysis.report,
        manuscripts: analysis.manuscripts,
        images: analysis.images.map((image) => ({
          sha256: image.sha256,
          mediaType: image.mediaType,
          data: image.bytes.toString('base64'),
        })),
        annex: analysis.annex,
      },
    };
  } catch (error) {
    // Erreur connue du document (archive illisible, limite dépassée…) :
    // message lisible ; toute autre erreur reste sans détail.
    return isImportError(error)
      ? { ok: false, code: error.code, message: error.message }
      : { ok: false, code: 'ANALYSIS_FAILED', message: 'Le document n’a pas pu être analysé.' };
  }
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
    let request: unknown;

    try {
      request = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    } catch {
      process.exit(2);
    }

    void analyzeRequest(request).then(
      (response) => {
        process.stdout.write(JSON.stringify(response));
      },
      () => {
        process.exit(2);
      },
    );
  });
}

// Lancé directement (processus isolé) ; importé seulement par les tests.
if (process.env['ELECTRON_RUN_AS_NODE'] === '1') {
  main();
}
