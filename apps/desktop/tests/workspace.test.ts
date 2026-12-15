import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { workspaceDatabasePath, workspaceDirectory } from '../src/main/workspace.ts';

const DOCUMENTS = join('/', 'utilisateur', 'Documents');

describe('Espace de travail de l’auteur (D24, REQ-FUN-014.01)', () => {
  it('par défaut : Documents\\Roman Studio\\roman-studio.db', () => {
    expect(workspaceDatabasePath(DOCUMENTS, '')).toBe(
      join(DOCUMENTS, 'Roman Studio', 'roman-studio.db'),
    );
  });

  it('--rs-workspace : chemin absolu seulement, sinon ignoré', () => {
    const essai = join('/', 'tmp', 'essai');

    expect(workspaceDirectory(DOCUMENTS, essai)).toBe(essai);
    expect(workspaceDirectory(DOCUMENTS, 'relatif')).toBe(join(DOCUMENTS, 'Roman Studio'));
  });
});
