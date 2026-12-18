import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { _electron, type ElectronApplication, type Page } from 'playwright-core';

// Sans séparateur final : sous Windows, un chemin terminé par « \ » empêche
// Playwright de prendre la main sur Electron (diagnostic du 2026-12-14).
const APP_DIRECTORY = dirname(dirname(fileURLToPath(import.meta.url)));
const electronPath = createRequire(join(APP_DIRECTORY, 'package.json'))('electron') as string;

function inheritedEnvironment(): Record<string, string> {
  return Object.fromEntries(
    Object.entries(process.env).filter(
      (entry): entry is [string, string] => entry[1] !== undefined,
    ),
  );
}

export interface LaunchedApp {
  readonly app: ElectronApplication;
  readonly page: Page;
  readonly userData: string;
  /** Espace de travail de l'essai (jamais les vrais Documents). */
  readonly workspace: string;
  journal(): Record<string, unknown>[];
  /** Ferme l'application ; keepData garde le profil pour une relance. */
  close(closing?: { readonly keepData?: boolean }): Promise<void>;
  /**
   * Coupe brutalement le processus principal, sans fermeture propre
   * (scénario de réception du chapitre 27). Le profil est gardé.
   */
  kill(): Promise<void>;
}

/**
 * Lance l'application construite (out/) avec un dossier de données
 * temporaire, préfixé « rs-poc » comme les autres campagnes.
 */
export async function launchApp(
  options: {
    readonly env?: Readonly<Record<string, string>>;
    /** Prépare l'espace de travail avant le lancement (base existante fictive). */
    readonly prepareWorkspace?: (workspace: string) => void | Promise<void>;
    /** Relance sur un profil existant (redémarrage ; L05.04). */
    readonly userData?: string;
  } = {},
): Promise<LaunchedApp> {
  if (!existsSync(join(APP_DIRECTORY, 'out', 'main', 'index.js'))) {
    throw new Error("Application non construite : lancer d'abord « pnpm run build ».");
  }

  const userData = options.userData ?? mkdtempSync(join(tmpdir(), 'rs-poc-l03-desktop-'));
  const workspace = join(userData, 'Documents', 'Roman Studio');
  // Le bac à sable Chromium ne démarre pas sous l'utilisateur root (Linux, CI).
  const rootOnLinux = process.platform === 'linux' && process.getuid?.() === 0;
  await options.prepareWorkspace?.(workspace);

  const app = await _electron.launch({
    executablePath: electronPath,
    args: [
      ...(rootOnLinux ? ['--no-sandbox'] : []),
      APP_DIRECTORY,
      `--user-data-dir=${userData}`,
      `--rs-workspace=${workspace}`,
    ],
    cwd: APP_DIRECTORY,
    ...(options.env === undefined ? {} : { env: { ...inheritedEnvironment(), ...options.env } }),
  });
  const page = await app.firstWindow();
  await page.waitForSelector('[data-testid=offline]');

  return {
    app,
    page,
    userData,
    workspace,
    journal() {
      const path = join(userData, 'logs', 'journal.jsonl');
      return existsSync(path)
        ? readFileSync(path, 'utf8')
            .trim()
            .split('\n')
            .map((line) => JSON.parse(line) as Record<string, unknown>)
        : [];
    },
    async kill() {
      const main = app.process();

      if (main.exitCode === null && main.signalCode === null) {
        const exited = new Promise((resolve) => main.once('exit', resolve));

        if (process.platform === 'win32' && main.pid !== undefined) {
          // Sous Windows, couper le processus principal laisse vivre ses
          // enfants (rendu, GPU), qui gardent le verrou d'instance unique :
          // la relance se fermerait aussitôt. On coupe donc tout l'arbre,
          // toujours sans fermeture propre.
          spawnSync('taskkill', ['/pid', String(main.pid), '/T', '/F'], { stdio: 'ignore' });
        } else {
          main.kill('SIGKILL');
        }

        await exited;
      }
    },
    async close(closing: { readonly keepData?: boolean } = {}) {
      await app.close();

      if (closing.keepData !== true) {
        rmSync(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
      }
    },
  };
}
