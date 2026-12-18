import { resolve } from 'node:path';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'electron-vite';
import type { Plugin } from 'vite';

import { buildIsolatedWorker } from './worker.build.ts';

/**
 * Construction de l'application de bureau (L03.04a).
 *
 * Les paquets du dépôt (@roman-studio/*) sont livrés en TypeScript, et zod
 * est la seule dépendance directe du processus principal : tous sont
 * intégrés au bundle, avec leurs propres dépendances (archiver et yauzl
 * pour les sauvegardes, L08.03, et la relecture des exportations, L09.01),
 * si bien que l'application empaquetée n'a besoin d'aucun node_modules
 * (L03.05). La bibliothèque docx n'est intégrée qu'au worker « export ».
 */
const bundledPackages = [
  '@roman-studio/backup',
  '@roman-studio/core',
  '@roman-studio/database',
  '@roman-studio/export',
  '@roman-studio/import',
  '@roman-studio/shared',
  '@roman-studio/writing',
  'zod',
];

/** Worker isolé construit à part, d'un seul tenant (L07.01, voir worker.build.ts). */
function isolatedWorker(name: string, entry: string): Plugin {
  return {
    name: `roman-studio-worker-${name}`,
    apply: 'build',
    closeBundle: () => buildIsolatedWorker(entry, resolve('out/main'), name),
  };
}

export default defineConfig({
  main: {
    plugins: [
      isolatedWorker('docx', resolve('src/worker/docx.ts')),
      isolatedWorker('export', resolve('src/worker/export.ts')),
    ],
    build: {
      externalizeDeps: { exclude: bundledPackages },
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
