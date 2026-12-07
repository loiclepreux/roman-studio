import { resolve } from 'node:path';
import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  main: {
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/main/main.ts'),
        },
      },
    },
  },

  preload: {
    build: {
      rollupOptions: {
        input: {
          index: resolve('src/preload/preload.ts'),
        },
        output: {
          format: 'cjs',
          entryFileNames: '[name].cjs',
        },
      },
    },
  },

  renderer: {
    root: resolve('src/renderer'),
    plugins: [react()],
    server: {
      host: '127.0.0.1',
    },
    build: {
      rollupOptions: {
        input: resolve('src/renderer/index.html'),
      },
    },
  },
});
