/**
 * Empaquetage de vérification (L03.05) : construit l'application
 * installable sans installateur (electron-builder --dir), à partir du seul
 * dossier out/, dans release/<plateforme>-unpacked.
 *
 * Avec --installer (L09.04 ; REQ-FUN-076.01, Windows) : installateur
 * assisté, en français, pour l'utilisateur seul (sans droits
 * d'administrateur), dans release/. La désinstallation retire le programme
 * seulement : romans, sauvegardes et réglages restent (D24). Icône tirée
 * du logo provisoire (assets/icon.ico, packages/ui/src/assets/logo.svg).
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

import { stagePackage } from './builder-config.mjs';

const APP_DIRECTORY = dirname(dirname(fileURLToPath(import.meta.url)));
const RELEASE = join(APP_DIRECTORY, 'release');
const STAGE = join(RELEASE, 'stage');
const BUILDER = 'electron-builder@26.18.0';
const INSTALLER = process.argv.includes('--installer');

if (!existsSync(join(APP_DIRECTORY, 'out', 'main', 'index.js'))) {
  console.error("Application non construite : lancer d'abord « pnpm run build ».");
  process.exit(1);
}

const source = JSON.parse(readFileSync(join(APP_DIRECTORY, 'package.json'), 'utf8'));

rmSync(RELEASE, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
mkdirSync(STAGE, { recursive: true });
cpSync(join(APP_DIRECTORY, 'out'), join(STAGE, 'out'), { recursive: true });
cpSync(join(APP_DIRECTORY, 'assets', 'icon.ico'), join(STAGE, 'icon.ico'));

writeFileSync(join(STAGE, 'package.json'), `${JSON.stringify(stagePackage(source), null, 2)}\n`);

const result = spawnSync(
  'npx',
  ['--yes', BUILDER, ...(INSTALLER ? ['--win', 'nsis'] : ['--dir']), '--publish', 'never'],
  {
    cwd: STAGE,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  },
);

if (result.status !== 0) {
  console.error('Empaquetage en échec.');
  process.exit(result.status ?? 1);
}

console.log(
  INSTALLER ? `Installateur fabriqué dans ${RELEASE}` : `Application empaquetée dans ${RELEASE}`,
);
