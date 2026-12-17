import { spawn } from 'node:child_process';

import { AppError } from '@roman-studio/core';

/**
 * Processus isolés pour les traitements lourds (REQ-FUN-007.04).
 *
 * Electron est relancé en mode Node avec le modèle de permissions de Node :
 * le processus ne peut lire que son propre script, ni écrire, ni lancer de
 * processus, de thread ou de module natif. Il ne reçoit qu'un environnement
 * minimal (aucune clé d'API) et ses données par l'entrée standard.
 *
 * Sous Windows, libuv recopie toujours dans l'environnement d'un processus
 * lancé une liste fixe de variables du système (PATH, TEMP, USERNAME…) :
 * aucune n'est un secret ; les tests vérifient qu'aucune autre ne passe.
 *
 * Constat du 2026-12-14 : dans un utilityProcess d'Electron 45, l'option
 * --permission est acceptée puis ignorée ; elle n'est appliquée qu'en mode
 * Node (ELECTRON_RUN_AS_NODE). Le modèle de permissions de Node 24 ne
 * bloque pas le réseau : le code des workers n'en importe aucun module
 * (contrôlé par les tests).
 */

export const WORKER_TIMEOUT_MS = 30_000;
export const WORKER_OUTPUT_MAX_BYTES = 1024 * 1024;

/**
 * Chemin d'un worker dans l'application installée. Le modèle de
 * permissions refuse la lecture de l'archive app.asar (constat L03.05) :
 * les workers en sont sortis (asarUnpack) et lancés depuis
 * app.asar.unpacked, avec la lecture de leur seul fichier.
 */
export function unpackedPath(path: string): string {
  return path.replace(/([\\/])app\.asar([\\/])/u, '$1app.asar.unpacked$2');
}

export function isolatedArguments(script: string): string[] {
  return ['--permission', `--allow-fs-read=${script}`, script];
}

/** Environnement minimal : rien n'est hérité du processus principal. */
export function isolatedEnvironment(
  platform: NodeJS.Platform = process.platform,
): NodeJS.ProcessEnv {
  const environment: NodeJS.ProcessEnv = { ELECTRON_RUN_AS_NODE: '1' };

  // Windows exige SystemRoot pour démarrer certains services du système.
  if (platform === 'win32') {
    environment['SystemRoot'] = process.env['SystemRoot'] ?? 'C:\\Windows';
  }

  return environment;
}

export interface IsolatedOptions {
  /** Exécutable Electron ; par défaut celui du processus courant. */
  readonly executable?: string;
  readonly timeoutMs?: number;
  /** Taille maximale de la réponse (L07.01 : un roman importé dépasse 1 Mo). */
  readonly maxOutputBytes?: number;
}

/** Exécute un script isolé : requête JSON en entrée, réponse JSON en sortie. */
export function runIsolated(
  script: string,
  input: unknown,
  options: IsolatedOptions = {},
): Promise<unknown> {
  const failed = () => new AppError('IO_ERROR', 'Le traitement isolé a échoué.');

  return new Promise((resolve, reject) => {
    const child = spawn(options.executable ?? process.execPath, isolatedArguments(script), {
      env: isolatedEnvironment(),
      stdio: ['pipe', 'pipe', 'ignore'],
      windowsHide: true,
    });

    const chunks: Buffer[] = [];
    let received = 0;
    let settled = false;

    const settle = (error: AppError | undefined, value?: unknown) => {
      if (settled) {
        return;
      }

      settled = true;
      clearTimeout(timer);

      if (error === undefined) {
        resolve(value);
      } else {
        child.kill();
        reject(error);
      }
    };

    const timer = setTimeout(() => {
      settle(new AppError('IO_ERROR', 'Le traitement isolé n’a pas répondu à temps.'));
    }, options.timeoutMs ?? WORKER_TIMEOUT_MS);

    child.stdout.on('data', (chunk: Buffer) => {
      received += chunk.length;

      if (received > (options.maxOutputBytes ?? WORKER_OUTPUT_MAX_BYTES)) {
        settle(failed());
        return;
      }

      chunks.push(chunk);
    });

    child.on('error', () => {
      settle(failed());
    });

    child.on('close', (code) => {
      if (code !== 0) {
        settle(failed());
        return;
      }

      try {
        settle(undefined, JSON.parse(Buffer.concat(chunks).toString('utf8')) as unknown);
      } catch {
        settle(failed());
      }
    });

    child.stdin.on('error', () => undefined);
    child.stdin.end(JSON.stringify(input));
  });
}
