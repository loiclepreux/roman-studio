/**
 * Worker isolé « export » (L09.01 ; REQ-FUN-007.04, 064.01) : produit le
 * document Word d'un roman reçu en mémoire sur l'entrée standard et écrit
 * le document (base64) sur la sortie standard.
 *
 * Lancé par runIsolated sous le modèle de permissions de Node : il ne lit
 * que son propre fichier (construit d'un seul tenant), n'écrit rien sur le
 * disque, ne lance ni processus ni thread. C'est le processus principal qui
 * écrit le fichier provisoire, le fait relire par un autre worker et le
 * publie. Les tests vérifient que le fichier construit n'utilise aucun
 * module réseau.
 */
import { z } from 'zod';

import { exportStyleSchema } from '@roman-studio/export/config';
import { buildDocx } from '@roman-studio/export/build';
import { manuscriptStateSchema, type ManuscriptState } from '@roman-studio/writing';

/** Roman et images en base64 : 384 Mo au plus. */
const INPUT_MAX_BYTES = 384 * 1024 * 1024;

const requestSchema = z.strictObject({
  title: z.string().min(1).max(200),
  state: manuscriptStateSchema,
  style: exportStyleSchema.optional(),
  images: z
    .array(
      z.strictObject({
        sha256: z.string().regex(/^[0-9a-f]{64}$/u),
        mediaType: z.enum(['image/png', 'image/jpeg']),
        data: z.string(),
      }),
    )
    .max(10_000),
});

export async function exportRequest(request: unknown): Promise<unknown> {
  const parsed = requestSchema.safeParse(request);

  if (!parsed.success) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }

  const images = new Map(
    parsed.data.images.map((image) => [
      image.sha256,
      {
        sha256: image.sha256,
        mediaType: image.mediaType,
        bytes: Buffer.from(image.data, 'base64'),
      },
    ]),
  );

  try {
    const document = await buildDocx({
      ...(parsed.data.style === undefined ? {} : { style: parsed.data.style }),
      title: parsed.data.title,
      // Arbre validé par le schéma (les propriétés optionnelles absentes restent absentes).
      state: parsed.data.state as ManuscriptState,
      images,
    });
    return { ok: true, document: document.toString('base64') };
  } catch (error) {
    // Seul le blocage connu (caractère interdit, image absente) est nommé.
    const code = (error as { code?: unknown } | undefined)?.code;
    return { ok: false, code: code === 'BLOCKED' || code === 'INVALID' ? code : 'EXPORT_FAILED' };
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

    void exportRequest(request).then(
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
