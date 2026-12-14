import { resolve } from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'electron-vite';

/**
 * Construction de l'application de bureau (L03.04a).
 *
 * Les paquets du dépôt (@roman-studio/*) sont livrés en TypeScript : ils
 * sont intégrés au bundle du processus principal au lieu d'être chargés
 * depuis node_modules.
 */
const workspacePackages = ['@roman-studio/core', '@roman-studio/database', '@roman-studio/shared'];

export default defineConfig({
  main: {
    build: {
      externalizeDeps: { exclude: workspacePackages },
      rollupOptions: {
        // Le worker isolé est un fichier autonome : il ne peut lire que
        // lui-même (REQ-FUN-007.04), donc aucun morceau partagé.
        input: { index: resolve('src/main/index.ts'), inspect: resolve('src/worker/inspect.ts') },
      },
    },
  },

  preload: {
    build: {
      rollupOptions: {
        input: { index: resolve('src/preload/index.ts') },
        output: { format: 'cjs', entryFileNames: '[name].cjs' },
      },
    },
  },

  renderer: {
    root: resolve('src/renderer'),
    plugins: [react()],
    server: { host: '127.0.0.1' },
    build: {
      rollupOptions: {
        input: resolve('src/renderer/index.html'),
      },
    },
  },
});
