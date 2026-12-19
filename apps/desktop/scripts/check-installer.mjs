/**
 * Essai de l'installateur Windows (L09.04 ; REQ-FUN-076.01, CA-076.01) :
 * installation sans fenêtre dans un dossier temporaire, lancement du
 * programme installé, désinstallation, puis contrôle de ce qui reste.
 *
 * - Windows seulement ; à lancer après « pnpm run pack:installer ».
 * - Le programme installé est lancé avec un profil et un espace fictifs,
 *   temporaires (scripts check-packaged.mjs et check-network.mjs) : les
 *   vrais Documents et réglages ne sont jamais touchés.
 * - Refus si Roman Studio est déjà installé pour cet utilisateur :
 *   l'essai remplacerait cette installation.
 * - Pendant l'essai, un raccourci « Roman Studio » apparaît un instant sur
 *   le bureau et dans le menu Démarrer ; la désinstallation les retire.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_DIRECTORY = dirname(dirname(fileURLToPath(import.meta.url)));
const RELEASE = join(APP_DIRECTORY, 'release');
const UNINSTALL_KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Uninstall';

if (process.platform !== 'win32') {
  console.log('IGNORÉ  essai de l’installateur : Windows seulement.');
  process.exit(0);
}

let failed = false;
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'OK    ' : 'ÉCHEC '} ${label}${detail === '' ? '' : ` : ${detail}`}`);
  if (!ok) failed = true;
};

/** Entrée « Roman Studio » des applications installées de l'utilisateur. */
const registered = () => {
  const result = spawnSync('reg', ['query', UNINSTALL_KEY, '/s', '/f', 'Roman Studio', '/d'], {
    encoding: 'utf8',
  });
  return result.status === 0 && /DisplayName\s+REG_SZ\s+Roman Studio/u.test(result.stdout);
};

const installer = existsSync(RELEASE)
  ? readdirSync(RELEASE).find((name) => /^Roman-Studio-Installation-.*\.exe$/u.test(name))
  : undefined;

if (installer === undefined) {
  console.error("Installateur introuvable : lancer d'abord « pnpm run pack:installer ».");
  process.exit(1);
}

if (registered()) {
  console.error(
    'Roman Studio est déjà installé pour cet utilisateur : l’essai le remplacerait. Désinstallez-le d’abord (vos romans restent), ou lancez l’essai sur un autre compte Windows.',
  );
  process.exit(1);
}

const root = mkdtempSync(join(tmpdir(), 'rs-poc-l09-installer-'));
const installDirectory = join(root, 'Programmes', 'Roman Studio');
const executable = join(installDirectory, 'Roman Studio.exe');
const uninstaller = join(installDirectory, 'Uninstall Roman Studio.exe');
const startMenu = join(
  process.env['APPDATA'] ?? join(homedir(), 'AppData', 'Roaming'),
  'Microsoft',
  'Windows',
  'Start Menu',
  'Programs',
  'Roman Studio.lnk',
);
const desktop = join(homedir(), 'Desktop', 'Roman Studio.lnk');

const waitFor = async (condition, seconds) => {
  for (let elapsed = 0; elapsed < seconds * 4; elapsed += 1) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  return condition();
};

/** Dossiers de l'auteur : la désinstallation ne doit jamais les retirer. */
const kept = [
  join(homedir(), 'Documents', 'Roman Studio'),
  join(process.env['APPDATA'] ?? join(homedir(), 'AppData', 'Roaming'), 'Roman Studio'),
].map((path) => [path, existsSync(path)]);

try {
  // 1. Installation sans fenêtre (/S), dans le dossier d'essai (/D, en dernier, sans guillemets).
  // NSIS lit /D tel quel, espaces compris : surtout pas de guillemets ajoutés.
  const install = spawnSync(join(RELEASE, installer), ['/S', `/D=${installDirectory}`], {
    stdio: 'inherit',
    windowsHide: true,
    windowsVerbatimArguments: true,
  });
  check('installation sans droits d’administrateur', install.status === 0);
  check('programme installé', await waitFor(() => existsSync(executable), 60));
  check('désinstalleur présent', existsSync(uninstaller));
  check('inscrit dans « Applications installées »', registered());
  check('raccourci du menu Démarrer', existsSync(startMenu));

  // 2. Le programme installé : écran, worker, sauvegarde, export Word et PDF, réseau coupé.
  for (const script of ['check-packaged.mjs', 'check-network.mjs']) {
    const run = spawnSync(
      process.execPath,
      [join(APP_DIRECTORY, 'scripts', script), `--executable=${executable}`],
      { stdio: 'inherit', cwd: APP_DIRECTORY },
    );
    check(`programme installé : ${script}`, run.status === 0);
  }

  // 3. Désinstallation sans fenêtre (le désinstalleur se copie et rend la main aussitôt).
  const uninstall = spawnSync(uninstaller, ['/S'], { stdio: 'inherit', windowsHide: true });
  check('désinstallation lancée', uninstall.status === 0);
  check('programme retiré', await waitFor(() => !existsSync(executable), 120));
  check('retiré des « Applications installées »', await waitFor(() => !registered(), 30));
  check('raccourcis retirés', !existsSync(startMenu) && !existsSync(desktop));
  // Vos vrais romans et réglages : présents avant, toujours présents après (D24).
  check(
    'romans et réglages de l’auteur intacts (D24)',
    kept.every(([path, before]) => existsSync(path) === before),
  );
} finally {
  rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}

console.log(failed ? 'NON CONFORME' : 'CONFORME');
process.exit(failed ? 1 : 0);
