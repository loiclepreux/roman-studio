/**
 * Empaquetage de vérification (L03.05) : construit l'application
 * installable sans installateur (electron-builder --dir), à partir du seul
 * dossier out/, dans release/<plateforme>-unpacked.
 *
 * Le processus principal intègre toutes ses dépendances (voir
 * electron.vite.config.ts) : l'application empaquetée n'a besoin d'aucun
 * node_modules. Les workers isolés sont sortis de app.asar (asarUnpack),
 * car le modèle de permissions de Node refuse la lecture de l'archive.
 */
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_DIRECTORY = dirname(dirname(fileURLToPath(import.meta.url)));
const RELEASE = join(APP_DIRECTORY, 'release');
const STAGE = join(RELEASE, 'stage');
const BUILDER = 'electron-builder@26.18.0';

if (!existsSync(join(APP_DIRECTORY, 'out', 'main', 'index.js'))) {
  console.error("Application non construite : lancer d'abord « pnpm run build ».");
  process.exit(1);
}

const source = JSON.parse(readFileSync(join(APP_DIRECTORY, 'package.json'), 'utf8'));

rmSync(RELEASE, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
mkdirSync(STAGE, { recursive: true });
cpSync(join(APP_DIRECTORY, 'out'), join(STAGE, 'out'), { recursive: true });

writeFileSync(
  join(STAGE, 'package.json'),
  `${JSON.stringify(
    {
      name: 'roman-studio',
      productName: source.productName,
      version: source.version,
      description: source.description,
      author: source.author,
      license: source.license,
      private: true,
      type: 'module',
      main: './out/main/index.js',
      build: {
        appId: 'fr.romanstudio.app',
        productName: source.productName,
        electronVersion: source.devDependencies.electron,
        directories: { output: '..' },
        files: ['out/**/*', 'package.json'],
        asarUnpack: [
          'out/main/inspect.js',
          'out/main/docx.js',
          'out/main/export.js',
          'out/main/pdfcheck.js',
        ],
        npmRebuild: false,
      },
    },
    null,
    2,
  )}\n`,
);

const result = spawnSync('npx', ['--yes', BUILDER, '--dir', '--publish', 'never'], {
  cwd: STAGE,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (result.status !== 0) {
  console.error('Empaquetage en échec.');
  process.exit(result.status ?? 1);
}

console.log(`Application empaquetée dans ${RELEASE}`);
