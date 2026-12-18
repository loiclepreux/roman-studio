/**
 * Vérification de l'application empaquetée (L03.05) : lance l'exécutable
 * de release/<plateforme>-unpacked avec un dossier de données temporaire,
 * puis contrôle l'écran du socle, le worker isolé hors de app.asar
 * (REQ-FUN-007.04, 013.03) et une sauvegarde complète (L08.03). Données
 * fictives uniquement.
 */
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { _electron } from 'playwright-core';

const RELEASE = join(dirname(dirname(fileURLToPath(import.meta.url))), 'release');
const EXECUTABLES = { win32: 'Roman Studio.exe', linux: 'roman-studio' };

const unpacked = existsSync(RELEASE)
  ? readdirSync(RELEASE).find((name) => name.endsWith('-unpacked'))
  : undefined;
const executable =
  unpacked === undefined ? undefined : join(RELEASE, unpacked, EXECUTABLES[process.platform] ?? '');

if (executable === undefined || !existsSync(executable)) {
  console.error("Application empaquetée introuvable : lancer d'abord « pnpm run pack:dir ».");
  process.exit(1);
}

const worker = join(
  dirname(executable),
  'resources',
  'app.asar.unpacked',
  'out',
  'main',
  'inspect.js',
);
const userData = mkdtempSync(join(tmpdir(), 'rs-poc-l03-packaged-'));
const file = join(userData, 'chapitre-fictif.txt');
writeFileSync(file, 'Il était une fois un roman fictif.');

const rootOnLinux = process.platform === 'linux' && process.getuid?.() === 0;
const app = await _electron.launch({
  executablePath: executable,
  args: [
    ...(rootOnLinux ? ['--no-sandbox'] : []),
    `--user-data-dir=${userData}`,
    `--rs-workspace=${join(userData, 'Documents', 'Roman Studio')}`,
  ],
});

const results = [];
const check = (label, ok) => {
  results.push(ok);
  console.log(`${ok ? 'OK    ' : 'ÉCHEC '} ${label}`);
};

try {
  const page = await app.firstWindow();
  await page.waitForSelector('[data-testid=offline]');

  check(
    'application empaquetée',
    await app.evaluate(({ app: electronApp }) => electronApp.isPackaged),
  );
  check(
    'écran du socle : schéma 14',
    (await page.textContent('[data-testid=schema-version]')) === 'schéma 14',
  );
  check('worker sorti de app.asar', existsSync(worker));

  await app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, file);
  // Analyse de démonstration : section Diagnostic des Réglages (L05.03).
  await page.click('nav button:has-text("Réglages")');
  await page.click('text=Analyser un fichier texte…');
  await page.waitForSelector('[data-testid=inspection]:not(:has-text("Aucun"))');
  const message = await page.textContent('[data-testid=inspection]');
  check(
    `analyse par le worker isolé : « ${message} »`,
    message === 'chapitre-fictif.txt : 7 mots, 34 caractères',
  );

  // Sauvegarde (L08.03) : moteur intégré au bundle, archive relue puis publiée.
  const backup = await page.evaluate(
    "window.romanStudio.invoke('backups:run', { requestId: crypto.randomUUID(), payload: {} })",
  );
  const backups = join(userData, 'Documents', 'Roman Studio', 'Sauvegardes');
  const names = existsSync(backups) ? readdirSync(backups) : [];
  check(
    'sauvegarde .rsbackup vérifiée et publiée',
    backup?.ok === true &&
      names.includes(backup.data.name) &&
      names.includes(`${backup.data.name}.sha256`),
  );
} finally {
  await app.close();
  rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

const conform = results.every(Boolean);
console.log(conform ? 'CONFORME' : 'NON CONFORME');
process.exit(conform ? 0 : 1);
