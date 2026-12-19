/**
 * Vérification de l'application empaquetée (L03.05) : lance l'exécutable
 * de release/<plateforme>-unpacked avec un dossier de données temporaire,
 * puis contrôle l'écran du socle, le worker isolé hors de app.asar
 * (REQ-FUN-007.04, 013.03) et une sauvegarde complète (L08.03). Données
 * fictives uniquement.
 */
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { _electron } from 'playwright-core';

const RELEASE = join(dirname(dirname(fileURLToPath(import.meta.url))), 'release');
const EXECUTABLES = { win32: 'Roman Studio.exe', linux: 'roman-studio' };

const unpacked = existsSync(RELEASE)
  ? readdirSync(RELEASE).find((name) => name.endsWith('-unpacked'))
  : undefined;
// --executable=<chemin> : application installée (essai de l'installateur, L09.04).
const given = process.argv.find((argument) => argument.startsWith('--executable='));
const executable =
  given !== undefined
    ? given.slice('--executable='.length)
    : unpacked === undefined
      ? undefined
      : join(RELEASE, unpacked, EXECUTABLES[process.platform] ?? '');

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

  // Accélération graphique coupée (L09.05 ; constat L09-C2).
  const gpu = await app.evaluate(({ app: electronApp }) => ({
    enabled: electronApp.isHardwareAccelerationEnabled(),
    status: electronApp.getGPUFeatureStatus(),
  }));
  check('accélération graphique coupée', !gpu.enabled && gpu.status.gpu_compositing !== 'enabled');

  // Export Word (L09.01) : worker « export » sorti de app.asar, document
  // relu par le worker « docx », puis publié dans le dossier choisi.
  check('worker « export » sorti de app.asar', existsSync(join(dirname(worker), 'export.js')));
  const call = (name, payload) =>
    page.evaluate(
      ([command, value]) =>
        globalThis.romanStudio.invoke(command, {
          requestId: crypto.randomUUID(),
          commandId: crypto.randomUUID(),
          payload: value,
        }),
      [name, payload],
    );
  const exportFolder = join(userData, 'Exports');
  mkdirSync(exportFolder, { recursive: true });
  await app.evaluate(
    ({ dialog }, chosen) => {
      dialog.showSaveDialog = () => Promise.resolve({ canceled: false, filePath: chosen });
    },
    join(exportFolder, 'Roman fictif.docx'),
  );
  const novel = await call('manuscripts:createNovel', { title: 'Roman fictif' });
  const prepared = await call('exports:prepare', { manuscriptId: novel?.data?.manuscriptId });
  await call('exports:chooseDestination', { exportId: prepared?.data?.exportId });
  const exported = await call('exports:confirm', {
    exportId: prepared?.data?.exportId,
    replace: false,
  });
  check(
    'export Word vérifié et publié',
    exported?.ok === true &&
      readdirSync(exportFolder).includes('Roman fictif.docx') &&
      readFileSync(join(exportFolder, 'Roman fictif.docx')).subarray(0, 2).toString() === 'PK',
  );

  // Export PDF (L09.02) : police livrée, rendu par la fenêtre cachée, relu
  // par le worker « pdfcheck » sorti de app.asar, puis publié.
  check('worker « pdfcheck » sorti de app.asar', existsSync(join(dirname(worker), 'pdfcheck.js')));
  await app.evaluate(
    ({ dialog }, chosen) => {
      dialog.showSaveDialog = () => Promise.resolve({ canceled: false, filePath: chosen });
    },
    join(exportFolder, 'Roman fictif.pdf'),
  );
  const preparedPdf = await call('exports:prepare', {
    manuscriptId: novel?.data?.manuscriptId,
    format: 'pdf',
  });
  await call('exports:chooseDestination', { exportId: preparedPdf?.data?.exportId });
  const exportedPdf = await call('exports:confirm', {
    exportId: preparedPdf?.data?.exportId,
    replace: false,
  });
  check(
    'export PDF vérifié et publié',
    exportedPdf?.ok === true &&
      readFileSync(join(exportFolder, 'Roman fictif.pdf')).subarray(0, 5).toString() === '%PDF-',
  );
} finally {
  await app.close();
  rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}

const conform = results.every(Boolean);
console.log(conform ? 'CONFORME' : 'NON CONFORME');
process.exit(conform ? 0 : 1);
