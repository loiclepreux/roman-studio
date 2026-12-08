/**
 * CORPUS-018, origine « Word » : génère les 5 documents d'entrée que
 * scripts/word-resave.ps1 fait réenregistrer par Microsoft Word.
 *
 * Usage : pnpm --filter @roman-studio/poc-01a-docx-import word:inputs
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { corpusStructured } from '../fixtures/generators/corpus.ts';
import { buildDocx } from '../fixtures/generators/docxSpec.ts';

const directory = fileURLToPath(new URL('../fixtures/generated/word-input/', import.meta.url));
mkdirSync(directory, { recursive: true });
for (const seed of [181, 182, 183, 184, 185]) {
  writeFileSync(
    join(directory, `word-${String(seed)}.docx`),
    buildDocx(corpusStructured(seed, 2, 2, 3, 15)),
  );
}
process.stdout.write(`5 documents fictifs écrits dans ${directory}\n`);
