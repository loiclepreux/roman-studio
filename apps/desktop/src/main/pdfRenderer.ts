import { randomUUID } from 'node:crypto';
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { BrowserWindow, session, type Session } from 'electron';

/**
 * Rendu du PDF (L09.02, repris du POC-14A ; REQ-FUN-064.01) : une fenêtre
 * Chromium cachée, coupée de tout, imprime le document HTML produit par
 * l'application.
 *
 * - session à part, en mémoire : aucune permission, correcteur
 *   orthographique coupé, toute requête refusée sauf le document lui-même
 *   et les URL de données (polices, images) ;
 * - sans JavaScript, sans Node.js, sans préchargement, bac à sable : la
 *   fenêtre n'a aucun accès aux commandes de l'application ;
 * - le document est écrit dans un dossier de travail privé de
 *   l'application, effacé après le rendu (et au démarrage s'il reste).
 */

const PARTITION = 'rs-export-pdf';
const RENDER_TIMEOUT_MS = 120_000;

let configured: Session | undefined;

function renderSession(): Session {
  if (configured !== undefined) return configured;

  const current = session.fromPartition(PARTITION, { cache: false });
  current.setPermissionRequestHandler((_contents, _permission, callback) => {
    callback(false);
  });
  current.setPermissionCheckHandler(() => false);
  current.setSpellCheckerEnabled(false);
  current.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (details, callback) => {
    // Seuls le document en cours (fichier du dossier de rendu) et les URL de données passent.
    if (details.url.startsWith('data:') || isPendingDocument(details.url)) {
      callback({});
      return;
    }

    callback({ cancel: true });
  });
  configured = current;
  return current;
}

/** Documents en cours de rendu (chemins de fichier autorisés). */
const pending = new Set<string>();

/** Chemin comparable : Windows ne distingue pas les majuscules. */
const pathKey = (path: string) => {
  const absolute = resolve(path).normalize('NFC');
  return process.platform === 'win32' ? absolute.toLowerCase() : absolute;
};

/** Le chemin de l'URL (encodage, majuscules) désigne un document en cours de rendu. */
function isPendingDocument(url: string): boolean {
  if (!url.startsWith('file:')) return false;

  try {
    return pending.has(pathKey(fileURLToPath(url)));
  } catch {
    return false;
  }
}

export interface RenderOptions {
  /** Dossier de travail privé (dans le dossier de l'application). */
  readonly workDirectory: string;
  readonly signal?: AbortSignal | undefined;
  readonly timeoutMs?: number | undefined;
}

export class RenderError extends Error {
  override readonly name = 'RenderError';

  constructor(
    readonly code: 'CANCELLED' | 'IO_ERROR',
    message: string,
  ) {
    super(message);
  }
}

/** Imprime le document en PDF ; le dossier de travail est toujours effacé. */
export async function renderPdf(html: string, options: RenderOptions): Promise<Buffer> {
  const folder = join(options.workDirectory, `rendu-${randomUUID()}`);
  const file = join(folder, 'document.html');
  const url = pathToFileURL(file).href;
  let window: BrowserWindow | undefined;
  let timer: NodeJS.Timeout | undefined;
  const abort = () => window?.destroy();

  try {
    await mkdir(folder, { recursive: true });
    await writeFile(file, html, { encoding: 'utf8', flag: 'wx' });
    pending.add(pathKey(file));

    window = new BrowserWindow({
      show: false,
      width: 794,
      height: 1123,
      webPreferences: {
        session: renderSession(),
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        nodeIntegrationInSubFrames: false,
        nodeIntegrationInWorker: false,
        javascript: false,
        webSecurity: true,
        webviewTag: false,
        spellcheck: false,
        navigateOnDragDrop: false,
        devTools: false,
      },
    });
    options.signal?.addEventListener('abort', abort, { once: true });

    const target = window;
    const rendering = (async () => {
      await target.loadURL(url);
      return target.webContents.printToPDF({
        preferCSSPageSize: true,
        printBackground: true,
        displayHeaderFooter: false,
        generateTaggedPDF: true,
        generateDocumentOutline: true,
      });
    })();
    const timeout = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        reject(new RenderError('IO_ERROR', 'Le rendu du PDF n’a pas abouti à temps.'));
      }, options.timeoutMs ?? RENDER_TIMEOUT_MS);
    });

    try {
      return await Promise.race([rendering, timeout]);
    } catch (error) {
      if (options.signal?.aborted === true) {
        throw new RenderError('CANCELLED', 'Exportation annulée.');
      }

      throw error instanceof RenderError
        ? error
        : new RenderError('IO_ERROR', 'Le rendu du PDF a échoué.');
    }
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', abort);
    pending.delete(pathKey(file));

    if (window !== undefined && !window.isDestroyed()) window.destroy();

    await rm(folder, { recursive: true, force: true, maxRetries: 3 }).catch(() => undefined);
  }
}

/** Au démarrage : dossiers de rendu laissés par une coupure. */
export async function cleanupRenders(workDirectory: string): Promise<void> {
  const names = await readdir(workDirectory).catch(() => [] as string[]);

  await Promise.all(
    names
      .filter((name) => name.startsWith('rendu-'))
      .map((name) => rm(join(workDirectory, name), { recursive: true, force: true })),
  );
}
