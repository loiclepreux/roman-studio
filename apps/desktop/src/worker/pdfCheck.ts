/**
 * Worker isolé « pdfcheck » (L09.02 ; REQ-FUN-007.04, 064.04) : relit un
 * PDF reçu en mémoire avec pdf.js et le compare au roman. Validateur
 * indépendant du moteur de rendu (Chromium).
 *
 * Lancé par runIsolated sous le modèle de permissions de Node : il ne lit
 * que son propre fichier (construit d'un seul tenant), n'écrit rien, ne
 * lance ni processus ni thread. Les tests vérifient que le fichier
 * construit n'utilise aucun module réseau.
 */
import { z } from 'zod';

import { checkPdf } from '@roman-studio/export/pdf-check';
import { exportStyleSchema } from '@roman-studio/export/config';
import { DEFAULT_STYLE, expectedPdf } from '@roman-studio/export/pdf-expected';
import { manuscriptStateSchema, type ManuscriptState } from '@roman-studio/writing';

/** PDF de 256 Mo au plus, en base64 dans une requête JSON (roman compris). */
const INPUT_MAX_BYTES = 384 * 1024 * 1024;

const requestSchema = z.strictObject({
  document: z.string(),
  title: z.string().min(1).max(200),
  state: manuscriptStateSchema,
  style: exportStyleSchema.optional(),
});

export async function checkRequest(request: unknown): Promise<unknown> {
  const parsed = requestSchema.safeParse(request);

  if (!parsed.success) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }

  try {
    const style = parsed.data.style ?? DEFAULT_STYLE;
    const expected = expectedPdf(parsed.data.state as ManuscriptState, style);
    const result = await checkPdf(Buffer.from(parsed.data.document, 'base64'), {
      title: parsed.data.title,
      texts: expected.texts,
      pageNumbers: style.pageNumbers,
    });
    return { ok: true, problems: result.problems, pages: result.pages };
  } catch {
    return { ok: false, code: 'CHECK_FAILED' };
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

    void checkRequest(request).then(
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
