import { resolve } from 'node:path';
import { defineConfig } from 'electron-vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';

/**
 * CSP (REQ-FUN-013.04) : la connexion WebSocket locale n'est autorisée
 * qu'en développement (rechargement à chaud). Le build ne l'expose pas.
 */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'roman-studio-csp',
    transformIndexHtml: {
      order: 'pre',
      handler(html, context) {
        const connect = context.server ? "'self' ws://127.0.0.1:*" : "'self'";
        return html.replace('%RS_CONNECT_SRC%', connect);
      },
    },
  };
}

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
    plugins: [react(), contentSecurityPolicy()],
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
