import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const LOGO = join(ROOT, 'packages/ui/src/assets/logo.svg');

function sources(directory: string): string[] {
  return readdirSync(directory).flatMap((name) => {
    const path = join(directory, name);
    return statSync(path).isDirectory() ? sources(path) : [path];
  });
}

describe('Logo provisoire (L05.02 ; CA-017.04)', () => {
  it('un seul fichier SVG, titré, sans script ni ressource externe', () => {
    const svg = readFileSync(LOGO, 'utf8');

    expect(svg).toContain('<title id="titre">Roman Studio</title>');
    expect(svg).toMatch(/viewBox="0 0 64 64"/u);
    expect(svg).not.toMatch(/<script|href=|url\(|on[a-z]+=/iu);
  });

  it('remplaçable sans toucher aux manuscrits : ni la base, ni le domaine, ni les migrations ne le citent', () => {
    for (const directory of [
      'packages/database/src',
      'packages/writing/src',
      'packages/shared/src',
    ]) {
      for (const file of sources(join(ROOT, directory))) {
        expect(readFileSync(file, 'utf8').toLowerCase(), file).not.toContain('logo');
      }
    }
  });
});
