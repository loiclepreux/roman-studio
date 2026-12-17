import { build } from 'vite';

/**
 * Construction d'un worker isolé d'un seul tenant (L07.01) : le modèle de
 * permissions de Node ne l'autorise à lire que son propre fichier, il ne
 * doit donc dépendre d'aucun autre morceau ni d'aucun node_modules.
 * Utilisé par electron.vite.config.ts et par les tests du worker.
 */
export async function buildIsolatedWorker(
  entry: string,
  outDir: string,
  name: string,
): Promise<void> {
  await build({
    configFile: false,
    logLevel: 'warn',
    resolve: { conditions: ['node'] },
    ssr: { noExternal: true, target: 'node' },
    build: {
      ssr: entry,
      outDir,
      emptyOutDir: false,
      minify: false,
      target: 'node22',
      rollupOptions: {
        output: { entryFileNames: `${name}.js`, format: 'es', inlineDynamicImports: true },
      },
    },
  });
}
