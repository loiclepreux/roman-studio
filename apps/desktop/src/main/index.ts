import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { app, BrowserWindow, dialog, ipcMain, Menu, protocol, session, shell } from 'electron';

import {
  applyPendingRestore,
  BackupService,
  CLOSE_TIMEOUT_MS,
  DAILY_FIRST_DELAY_MS,
  toBackupError,
  type RestoreOutcome,
} from '@roman-studio/backup';
import { NodeExportFileSystem, recoverExports, toExportError } from '@roman-studio/export';
import { buildPdfHtml, loadPdfFonts, type PdfFonts } from '@roman-studio/export/pdf';
import {
  AppError,
  CommandBus,
  describeError,
  EgressGate,
  ModuleRegistry,
  toErrorPayload,
} from '@roman-studio/core';
import {
  ASSETS_FOLDER,
  AssetStore,
  migrations,
  openWorkspaceDatabase,
  SOURCES_FOLDER,
  SourceStore,
  SqliteAnnotationStore,
  SqliteIdempotencyStore,
  SqliteImportStore,
  SqliteManuscriptStore,
  SqlitePrivacyStore,
  SqliteSettingsStore,
  pruneHistoryDaily,
  SqliteUnitOfWork,
  WorkspaceStartupError,
} from '@roman-studio/database';
import { NIL_UUID } from '@roman-studio/shared';
import { annotationsModule, LIBRARY_VIEWS, manuscriptsModule } from '@roman-studio/writing';

import { assetsModule } from './assetsModule.ts';
import { backupsModule } from './backupsModule.ts';
import { FileExportStyleStore } from './exportStyles.ts';
import { exportsModule } from './exportsModule.ts';
import { locationModule } from './locationModule.ts';
import {
  folderName,
  isInside,
  readLocation,
  removeFreshWorkspace,
  writeLocation,
} from './workspaceLocation.ts';
import { cleanupRenders, renderPdf } from './pdfRenderer.ts';
import { FileTokenStore } from './fileTokens.ts';
import { importsModule } from './importsModule.ts';
import { filesModule } from './filesModule.ts';
import { runIsolated, unpackedPath } from './isolatedWorker.ts';
import { FileJournal } from './journal.ts';
import {
  APP_ENTRY,
  APP_ORIGIN,
  APP_SCHEME,
  contentSecurityPolicy,
  createStyleNonce,
  contentTypeOf,
  describeBlockedRequest,
  isAllowedRequest,
  isTrustedSender,
  OFFLINE_SWITCHES,
  resolveInsideRoot,
  withStyleNonce,
} from './security.ts';
import { privacyModule } from './privacyModule.ts';
import { sessionModule } from './sessionModule.ts';
import { startupFailureMessage } from './startupMessages.ts';
import { systemModule } from './systemModule.ts';
import {
  WORKSPACE_SWITCH,
  workspaceBackupDirectory,
  workspaceDatabasePath,
  workspaceDirectory,
  workspaceMigrationBackupDirectory,
} from './workspace.ts';
import { nextZoom, zoomActionOf } from './zoom.ts';

/**
 * Processus principal (REQ-FUN-007.01) : seul propriétaire des accès au
 * disque et à la base. La fenêtre ne communique que par un canal IPC
 * unique, contrôlé (expéditeur, enveloppe, commande, taille).
 */

const IPC_CHANNEL = 'rs:invoke';
const COMMAND_NAME_MAX_LENGTH = 81;

const developmentUrl = app.isPackaged ? undefined : process.env['ELECTRON_RENDERER_URL'];
const developmentOrigin = developmentUrl === undefined ? undefined : new URL(developmentUrl).origin;
const trustedOrigin = developmentOrigin ?? APP_ORIGIN;
const csp = contentSecurityPolicy(developmentOrigin);
const rendererRoot = join(import.meta.dirname, '../renderer');
const inspectWorker = unpackedPath(join(import.meta.dirname, 'inspect.js'));
const docxWorker = unpackedPath(join(import.meta.dirname, 'docx.js'));
const exportWorker = unpackedPath(join(import.meta.dirname, 'export.js'));
const pdfCheckWorker = unpackedPath(join(import.meta.dirname, 'pdfcheck.js'));

/** Analyse Word (L07.02) : jusqu'à 2 minutes et 256 Mo de réponse (images comprises). */
const DOCX_WORKER_LIMITS = { timeoutMs: 120_000, maxOutputBytes: 256 * 1024 * 1024 };

/** Export Word (L09.01) : jusqu'à 5 minutes et 512 Mo de réponse (document en base64). */
const EXPORT_WORKER_LIMITS = { timeoutMs: 300_000, maxOutputBytes: 512 * 1024 * 1024 };

/** Relecture PDF (L09.02) : jusqu'à 5 minutes ; réponse de quelques codes. */
const PDF_CHECK_LIMITS = { timeoutMs: 300_000, maxOutputBytes: 1024 * 1024 };

/** Police du PDF, livrée avec l'application (out/main/fonts), lue au premier export PDF. */
let pdfFonts: PdfFonts | undefined;
const fonts = (): PdfFonts => (pdfFonts ??= loadPdfFonts(join(import.meta.dirname, 'fonts')));

/**
 * Durée de vie des jetons de fichier. Raccourcie uniquement pour les
 * essais de bout en bout, et jamais dans l'application installée.
 */
function fileTokenTtl(): number | undefined {
  return testDuration('ROMAN_STUDIO_TEST_TOKEN_TTL_MS');
}

/** Durée raccourcie pour les essais de bout en bout ; jamais dans l'application installée. */
/** Attente interrompue par l'annulation (crochet d'essai de l'export). */
function pause(milliseconds: number, signal: AbortSignal): Promise<void> {
  if (milliseconds <= 0) return Promise.resolve();

  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, milliseconds);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        reject(new Error('annulé'));
      },
      { once: true },
    );
  });
}

function testDuration(name: string): number | undefined {
  const override = Number(process.env[name]);
  return !app.isPackaged && Number.isInteger(override) && override > 0 ? override : undefined;
}

// Hors réseau (REQ-FUN-001.04, 004.03, 006.01) : aucune connexion de fond.
for (const name of OFFLINE_SWITCHES) {
  app.commandLine.appendSwitch(name);
}

// Accélération graphique coupée (L09.05 ; constat L09-C2, choix de l'auteur
// du 2026-12-19) : le processus graphique de Chromium plantait parfois sous
// Windows jusqu'à fermer l'application. Une application de texte n'en a
// pas besoin ; l'affichage et l'export PDF passent par le rendu logiciel.
app.disableHardwareAcceleration();

protocol.registerSchemesAsPrivileged([
  { scheme: APP_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
}

let blockedRequests = 0;
let mainWindow: BrowserWindow | undefined;

function notFound(): Response {
  return new Response('Introuvable.', { status: 404, headers: { 'content-security-policy': csp } });
}

/** Sert les fichiers de la fenêtre, jamais en dehors de leur dossier. */
async function serveApplicationFile(request: Request, journal: FileJournal): Promise<Response> {
  const target = resolveInsideRoot(rendererRoot, request.url);

  if (target === null) {
    journal.security({ kind: 'path-outside-root' });
    return notFound();
  }

  try {
    const contentType = contentTypeOf(target);

    // Page de la fenêtre : un code de style neuf à chaque chargement (L05.01).
    if (contentType.startsWith('text/html') && developmentOrigin === undefined) {
      const nonce = createStyleNonce();
      return new Response(withStyleNonce(await readFile(target, 'utf8'), nonce), {
        headers: {
          'content-type': contentType,
          'content-security-policy': contentSecurityPolicy(undefined, nonce),
        },
      });
    }

    return new Response(await readFile(target), {
      headers: { 'content-type': contentType, 'content-security-policy': csp },
    });
  } catch {
    return notFound();
  }
}

/** Session verrouillée : réseau, permissions, en-têtes (REQ-FUN-013). */
function hardenSession(journal: FileJournal): void {
  const current = session.defaultSession;

  current.setPermissionRequestHandler((_contents, permission, callback) => {
    journal.security({ kind: 'permission-refused', permission });
    callback(false);
  });
  current.setPermissionCheckHandler(() => false);

  // Le correcteur orthographique de Chromium télécharge sinon ses
  // dictionnaires (redirector.gvt1.com) : désactivé, et toute adresse de
  // téléchargement pointe vers le protocole interne, qui ne les sert pas.
  current.setSpellCheckerEnabled(false);
  current.setSpellCheckerDictionaryDownloadURL(`${APP_ORIGIN}/dictionnaires/`);

  current.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (details, callback) => {
    if (isAllowedRequest(details.url, developmentOrigin)) {
      callback({});
      return;
    }

    blockedRequests += 1;
    journal.security({ kind: 'request-blocked', target: describeBlockedRequest(details.url) });
    callback({ cancel: true });
  });

  if (developmentOrigin !== undefined) {
    current.webRequest.onHeadersReceived((details, callback) => {
      callback({
        responseHeaders: { ...details.responseHeaders, 'Content-Security-Policy': [csp] },
      });
    });
  }
}

/** Aucune navigation, aucune fenêtre secondaire, aucune webview. */
function guardWebContents(journal: FileJournal): void {
  app.on('web-contents-created', (_event, contents) => {
    contents.on('will-navigate', (event, url) => {
      event.preventDefault();
      journal.security({ kind: 'navigation-blocked', target: describeBlockedRequest(url) });
    });

    contents.on('will-attach-webview', (event) => {
      event.preventDefault();
    });

    contents.setWindowOpenHandler(() => {
      journal.security({ kind: 'window-blocked' });
      return { action: 'deny' };
    });
  });
}

function registerIpc(bus: CommandBus, journal: FileJournal): void {
  const forbidden = {
    ok: false,
    error: toErrorPayload(new AppError('FORBIDDEN', 'Expéditeur non autorisé.'), NIL_UUID),
  } as const;

  ipcMain.handle(IPC_CHANNEL, async (event, command: unknown, request: unknown) => {
    const frame = event.senderFrame;
    const sender =
      frame === null
        ? null
        : {
            url: frame.url,
            isMainFrameOfAppWindow:
              frame.parent === null &&
              mainWindow !== undefined &&
              event.sender.id === mainWindow.webContents.id,
          };

    if (!isTrustedSender(sender, trustedOrigin)) {
      journal.security({
        kind: 'sender-refused',
        origin: frame === null ? 'inconnu' : describeBlockedRequest(frame.url),
      });
      return forbidden;
    }

    const name = typeof command === 'string' ? command.slice(0, COMMAND_NAME_MAX_LENGTH) : '';
    return bus.dispatch(name, request);
  });
}

function createWindow(beforeClose: (window: BrowserWindow) => Promise<void>): BrowserWindow {
  const window = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Roman Studio',
    backgroundColor: '#141820',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(import.meta.dirname, '../preload/index.cjs'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      nodeIntegrationInSubFrames: false,
      nodeIntegrationInWorker: false,
      webSecurity: true,
      allowRunningInsecureContent: false,
      webviewTag: false,
      spellcheck: false,
      devTools: !app.isPackaged,
    },
  });

  window.once('ready-to-show', () => {
    window.show();
  });

  // Zoom au clavier (L05.02 ; REQ-FUN-024.01) : sans menu d'application,
  // les raccourcis de Chromium sont gérés ici.
  window.webContents.on('before-input-event', (event, input) => {
    const action = zoomActionOf(input);

    if (action !== undefined) {
      event.preventDefault();
      window.webContents.setZoomFactor(nextZoom(window.webContents.getZoomFactor(), action));
    }
  });

  // Fermeture (L06.02 ; REQ-FUN-027.03) : la fenêtre enregistre le texte
  // en cours avant de se fermer, puis la sauvegarde de fermeture est faite
  // (L08.03). Chaque attente est bornée : la fermeture ne reste jamais
  // bloquée. Une seconde demande de fermeture n'interrompt rien.
  let closing = false;
  window.on('close', (event) => {
    event.preventDefault();

    if (closing) {
      return;
    }

    closing = true;
    void flushBeforeClose(window)
      .then(() => beforeClose(window))
      .catch(() => undefined)
      .finally(() => {
        window.destroy();
      });
  });

  void window.loadURL(developmentUrl ?? APP_ENTRY);
  return window;
}

const CLOSE_FLUSH_MS = 3000;

/** Affiche « Sauvegarde avant fermeture… » ; jamais plus d'une seconde d'attente. */
async function announceClosingBackup(window: BrowserWindow): Promise<void> {
  let timer: NodeJS.Timeout | undefined;

  try {
    await Promise.race([
      window.webContents.executeJavaScript(
        "typeof window.rsClosingBackup === 'function' ? window.rsClosingBackup() : undefined",
      ),
      new Promise((resolve) => {
        timer = setTimeout(resolve, 1000);
      }),
    ]);
  } catch {
    // Fenêtre hors service : la sauvegarde se fait sans message.
  } finally {
    clearTimeout(timer);
  }
}

async function flushBeforeClose(window: BrowserWindow): Promise<void> {
  let timer: NodeJS.Timeout | undefined;

  try {
    await Promise.race([
      window.webContents.executeJavaScript(
        "typeof window.rsBeforeClose === 'function' ? window.rsBeforeClose() : undefined",
      ),
      new Promise((resolve) => {
        timer = setTimeout(resolve, CLOSE_FLUSH_MS);
      }),
    ]);
  } catch {
    // Fenêtre déjà hors service : rien de plus à enregistrer.
  } finally {
    clearTimeout(timer);
  }
}

/** Fenêtre de choix de dossier du système (L08.04) ; undefined si l'auteur annule. */
async function chooseFolder(): Promise<string | undefined> {
  const options: Electron.OpenDialogOptions = { properties: ['openDirectory', 'createDirectory'] };
  const result =
    mainWindow === undefined
      ? await dialog.showOpenDialog(options)
      : await dialog.showOpenDialog(mainWindow, options);
  return result.canceled ? undefined : result.filePaths[0];
}

/**
 * Fenêtre « Enregistrer sous » du système (L09.01), dans Documents par
 * défaut ; undefined si l'auteur annule. Le chemin ne quitte jamais le
 * processus principal.
 */
async function chooseDestination(
  suggestedName: string,
  format: 'docx' | 'pdf',
): Promise<string | undefined> {
  const options: Electron.SaveDialogOptions = {
    defaultPath: join(app.getPath('documents'), suggestedName),
    filters: [
      format === 'pdf'
        ? { name: 'Document PDF', extensions: ['pdf'] }
        : { name: 'Document Word', extensions: ['docx'] },
    ],
    properties: ['createDirectory', 'showOverwriteConfirmation'],
  };
  const result =
    mainWindow === undefined
      ? await dialog.showSaveDialog(options)
      : await dialog.showSaveDialog(mainWindow, options);
  return result.canceled || result.filePath === '' ? undefined : result.filePath;
}

/** Fenêtre de choix de fichier du système ; undefined si l'auteur annule. */
async function chooseFile(filters: Electron.FileFilter[]): Promise<string | undefined> {
  const options: Electron.OpenDialogOptions = { properties: ['openFile'], filters };
  const result =
    mainWindow === undefined
      ? await dialog.showOpenDialog(options)
      : await dialog.showOpenDialog(mainWindow, options);
  return result.canceled ? undefined : result.filePaths[0];
}

void app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);

  const userData = app.getPath('userData');
  const journal = new FileJournal(join(userData, 'logs', 'journal.jsonl'));

  hardenSession(journal);
  guardWebContents(journal);
  protocol.handle(APP_SCHEME, (request) => serveApplicationFile(request, journal));

  // Romans dans Documents\Roman Studio, hors du dossier d'installation (D24).
  // Ouverture protégée (L04.02b) : contrôle d'intégrité, copie avant
  // migration ; en cas d'échec, message explicite et arrêt sans écriture.
  const documents = app.getPath('documents');
  // Emplacement choisi au premier lancement (L09.04 ; REQ-FUN-076.03) : il
  // l'emporte sur l'option des essais. Absent : Documents\Roman Studio.
  const storedLocation = await readLocation(userData);
  const override = storedLocation?.workspace ?? app.commandLine.getSwitchValue(WORKSPACE_SWITCH);
  const backupDirectory = workspaceMigrationBackupDirectory(documents, override);
  const workspaceRoot = workspaceDirectory(documents, override);
  const workspaceLayout = {
    database: workspaceDatabasePath(documents, override),
    assets: join(workspaceRoot, ASSETS_FOLDER),
    sources: join(workspaceRoot, SOURCES_FOLDER),
  };
  const backupRuntime = join(userData, 'sauvegarde');

  // Dossier choisi introuvable (disque débranché) : jamais recréé vide.
  if (storedLocation !== undefined && !existsSync(workspaceRoot)) {
    journal.startup({ outcome: 'LOCATION_MISSING', backup: false, detail: 'emplacement' });
    dialog.showErrorBox(
      'Dossier de vos romans introuvable',
      `Le dossier « ${folderName(workspaceRoot)} » où sont rangés vos romans est introuvable. S’il est sur un disque externe, rebranchez-le, puis relancez Roman Studio. Rien n’a été modifié.`,
    );
    app.exit(1);
    return;
  }

  // Ancien espace vide laissé par le choix d'un autre dossier : retiré.
  if (storedLocation?.cleanup !== undefined) {
    if (
      !isInside(storedLocation.cleanup, workspaceRoot) &&
      !isInside(workspaceRoot, storedLocation.cleanup)
    ) {
      await removeFreshWorkspace(storedLocation.cleanup);
    }
    await writeLocation(userData, {
      version: 1,
      workspace: storedLocation.workspace,
    }).catch(() => undefined);
  } else if (storedLocation?.moved === true) {
    await writeLocation(userData, { version: 1, workspace: storedLocation.workspace }).catch(
      () => undefined,
    );
  }

  // Espace créé par ce démarrage (premier lancement) : s'il est quitté pour
  // un autre dossier avant tout roman, il sera retiré au démarrage suivant.
  const createdNow = !existsSync(workspaceRoot);

  // Restauration inscrite (L08.05 ; REQ-FUN-073.04) : bascule AVANT
  // l'ouverture de la base. Une bascule coupée est terminée ou annulée :
  // ancien ou nouvel espace, jamais un mélange.
  let restoreOutcome: RestoreOutcome = { outcome: 'none' };

  try {
    restoreOutcome = await applyPendingRestore({
      workspace: workspaceLayout,
      runtime: backupRuntime,
      migrations,
    });
  } catch (error) {
    journal.backup({
      trigger: 'startup',
      outcome: 'restore-cancelled',
      code: toBackupError(error, 'IO_ERROR', 'Bascule impossible.').code,
    });
  }

  if (restoreOutcome.outcome === 'restored') {
    journal.backup({ trigger: 'startup', outcome: 'restored' });
  } else if (restoreOutcome.outcome === 'cancelled') {
    journal.backup({ trigger: 'startup', outcome: 'restore-cancelled', code: restoreOutcome.code });
  }

  let opened: ReturnType<typeof openWorkspaceDatabase>;

  try {
    opened = openWorkspaceDatabase(workspaceDatabasePath(documents, override), migrations, {
      backupDirectory,
    });
  } catch (error) {
    const reason = error instanceof WorkspaceStartupError ? error.reason : 'OPEN_FAILED';
    const latestBackup = error instanceof WorkspaceStartupError ? error.latestBackup : undefined;
    journal.startup({
      outcome: reason,
      backup: latestBackup !== undefined,
      detail: describeError(
        error instanceof Error && error.cause !== undefined ? error.cause : error,
      ),
    });
    const { title, message } = startupFailureMessage(reason, latestBackup, backupDirectory);
    dialog.showErrorBox(title, message);
    app.exit(1);
    return;
  }

  const { database } = opened;

  // Essais de bout en bout uniquement (L06.03) : accès à la base pour
  // simuler un disque plein. Jamais dans l'application installée.
  if (!app.isPackaged && process.env['ROMAN_STUDIO_TEST_HOOKS'] === '1') {
    (globalThis as { rsTestDatabase?: unknown }).rsTestDatabase = database;
  }
  journal.startup({
    outcome: 'ok',
    schemaVersion: opened.schemaVersion,
    migrated: opened.applied.length,
    backup: opened.backup !== undefined,
  });

  // Rétention de l'historique (L08.02) : au plus une fois par jour, jamais
  // bloquante ; un échec laisse l'historique tel quel et se lit au journal.
  try {
    const pruned = pruneHistoryDaily(database, new SqliteSettingsStore(database), {
      now: new Date(),
    });
    journal.retention(
      pruned.outcome === 'pruned'
        ? { outcome: 'pruned', manuscripts: pruned.manuscripts, revisions: pruned.revisions }
        : { outcome: 'skipped' },
    );
  } catch (error) {
    journal.retention({ outcome: 'failed', detail: describeError(error) });
  }

  const registry = new ModuleRegistry();
  registry.register(
    systemModule(database, {
      version: app.getVersion(),
      blockedRequests: () => blockedRequests,
      modules: () => registry.modules(),
    }),
  );

  const manuscripts = new SqliteManuscriptStore(database);
  // Notes privées et commentaires (L12.04) : ancres tenues à jour avec le texte.
  const annotations = new SqliteAnnotationStore(database);
  registry.register(manuscriptsModule(manuscripts, { annotations }));
  registry.register(annotationsModule(annotations, manuscripts));

  // Session et assistant de premier lancement (L05.04) : réglages en base.
  registry.register(
    sessionModule({
      settings: new SqliteSettingsStore(database),
      novelTitle: async (manuscriptId) =>
        (await manuscripts.library()).find((novel) => novel.manuscriptId === manuscriptId),
    }),
  );

  const ttlMs = fileTokenTtl();
  const tokens = new FileTokenStore({
    ...(ttlMs === undefined ? {} : { ttlMs }),
    onRefusal: (reason) => {
      journal.security({ kind: 'token-refused', reason });
    },
  });
  registry.register(
    filesModule({
      tokens,
      chooseFile: () => chooseFile([{ name: 'Texte', extensions: ['txt', 'md'] }]),
      inspect: (text) => runIsolated(inspectWorker, { text }),
    }),
  );

  // Images de l'auteur (L04.03b) : Documents\Roman Studio\ressources.
  const assets = new AssetStore(
    database,
    join(workspaceDirectory(documents, override), ASSETS_FOLDER),
  );
  assets.recover();
  registry.register(
    assetsModule({
      store: assets,
      tokens,
      // Le type est vérifié au contenu à l'import ; le filtre n'aide qu'au choix.
      chooseImage: () => chooseFile([{ name: 'Images', extensions: ['png', 'jpg', 'jpeg'] }]),
    }),
  );

  // Importation Word (L07.02) : copies immuables dans Documents\Roman Studio\sources ;
  // au démarrage, l'attente est vidée et les copies orphelines retirées.
  const imports = new SqliteImportStore(database);
  const sources = new SourceStore(join(workspaceDirectory(documents, override), SOURCES_FOLDER));
  sources.cleanup(imports.referencedSources());
  registry.register(
    importsModule({
      tokens,
      chooseDocument: () => chooseFile([{ name: 'Documents Word', extensions: ['docx'] }]),
      analyze: (document) =>
        runIsolated(docxWorker, { document: document.toString('base64') }, DOCX_WORKER_LIMITS),
      sources,
      assets,
      manuscripts,
      imports,
    }),
  );

  // Où ranger les romans (L09.04 ; REQ-FUN-076.03) : au premier lancement,
  // tant que l'espace ne contient aucun roman.
  registry.register(
    locationModule({
      current: workspaceRoot,
      isDefault: storedLocation === undefined,
      moved: storedLocation?.moved === true,
      context: () => ({
        current: workspaceRoot,
        forbidden: [dirname(app.getPath('exe')), userData],
      }),
      isEmpty: async () => {
        for (const view of LIBRARY_VIEWS) {
          if ((await manuscripts.library(view)).length > 0) return false;
        }
        return true;
      },
      chooseFolder,
      save: (folder) =>
        writeLocation(userData, {
          version: 1,
          workspace: folder,
          moved: true,
          // Jamais l'espace retenu lui-même, ni un dossier qui le contient.
          ...(createdNow && !isInside(workspaceRoot, folder) && !isInside(folder, workspaceRoot)
            ? { cleanup: workspaceRoot }
            : {}),
        }),
      restart: () => {
        setTimeout(() => {
          // Essais de bout en bout : arrêt seul, l'essai relance lui-même.
          if (app.isPackaged || process.env['ROMAN_STUDIO_TEST_NO_RELAUNCH'] !== '1') {
            app.relaunch();
          }
          app.quit();
        }, 300);
      },
    }),
  );

  // Exportation Word (L09.01 ; REQ-FUN-064) : document produit dans un
  // worker isolé, relu par un autre, puis publié. Au démarrage, une
  // exportation interrompue est défaite : la destination retrouve son état.
  const exportJournal = join(userData, 'exportation');
  const exportFs = new NodeExportFileSystem();

  try {
    const recovered = await recoverExports(exportFs, exportJournal);

    if (recovered.restored + recovered.completed + recovered.cleaned > 0) {
      journal.export({ outcome: 'recovered', ...recovered });
    }
  } catch (error) {
    journal.export({ outcome: 'failed', format: 'docx', code: toExportError(error).code });
  }

  // Dossiers de rendu PDF laissés par une coupure (L09.02).
  await cleanupRenders(exportJournal);

  registry.register(
    exportsModule({
      manuscripts,
      assets,
      chooseDestination,
      generate: (request) => runIsolated(exportWorker, request, EXPORT_WORKER_LIMITS),
      pdf: {
        covers: (codePoint) => fonts().covers(codePoint),
        render: async (input, signal) => {
          // Essais seulement (jamais dans l'application empaquetée) : export ralenti,
          // pour éprouver « Annuler » pendant le rendu.
          await pause(testDuration('ROMAN_STUDIO_TEST_EXPORT_DELAY_MS') ?? 0, signal);
          return renderPdf(buildPdfHtml({ ...input, fonts: fonts() }), {
            workDirectory: exportJournal,
            signal,
          });
        },
        check: (request) => runIsolated(pdfCheckWorker, request, PDF_CHECK_LIMITS),
      },
      analyze: (document) =>
        runIsolated(docxWorker, { document: document.toString('base64') }, DOCX_WORKER_LIMITS),
      journalDir: exportJournal,
      protectedFolders: [workspaceRoot],
      // Styles d'exportation globaux (L09.03), à côté du journal.
      styles: new FileExportStyleStore(join(userData, 'reglages-export.json')),
      fs: exportFs,
      onEvent: (event) => {
        journal.export(event);
      },
    }),
  );

  // Confidentialité (L04.04a) : porte de sortie unique. Une installation
  // neuve est en « local strict » ; tout refus est journalisé.
  const privacy = new SqlitePrivacyStore(database);
  const egress = new EgressGate(privacy, {
    onRefusal: (request, reason) => {
      journal.security({ kind: 'egress-refused', ...request, reason });
    },
  });
  registry.register(privacyModule({ store: privacy, gate: egress }));

  // Sauvegardes (L08.03 ; REQ-FUN-073.01) : Documents\Roman Studio\Sauvegardes ;
  // à la fermeture si la base a changé, et une fois par jour. Au
  // démarrage, les restes d'une sauvegarde interrompue sont retirés.
  const backupDestination = workspaceBackupDirectory(documents, override);
  const changes = database.prepare('SELECT total_changes() AS changes');
  const backups = new BackupService({
    workspace: workspaceLayout,
    destination: backupDestination,
    runtime: backupRuntime,
    restoreOutcome,
    migrations,
    appVersion: app.getVersion(),
    changes: () => Number(changes.get()?.['changes']),
    onEvent: (event) => {
      journal.backup(event);
    },
  });
  const backupsReady = backups.start().then(() => {
    backups.scheduleDaily(
      testDuration('ROMAN_STUDIO_TEST_BACKUP_DELAY_MS') ?? DAILY_FIRST_DELAY_MS,
    );
  });
  registry.register(
    backupsModule({
      service: backups,
      destination: backupDestination,
      ready: backupsReady,
      chooseFolder,
      // Le dossier local est créé à la première sauvegarde : ouvert même vide.
      // Après la réponse à la fenêtre : la bascule aura lieu au redémarrage.
      restart: () => {
        setTimeout(() => {
          // Essais de bout en bout : arrêt seul, l'essai relance lui-même.
          if (app.isPackaged || process.env['ROMAN_STUDIO_TEST_NO_RELAUNCH'] !== '1') {
            app.relaunch();
          }
          app.quit();
        }, 300);
      },
      openFolder: async (folder) => {
        if (folder === backupDestination) {
          await mkdir(folder, { recursive: true });
        }
        return shell.openPath(folder);
      },
    }),
  );
  const closeTimeout =
    testDuration('ROMAN_STUDIO_TEST_BACKUP_CLOSE_TIMEOUT_MS') ?? CLOSE_TIMEOUT_MS;

  const bus = new CommandBus(registry, {
    idempotency: new SqliteIdempotencyStore(database),
    journal,
    unitOfWork: new SqliteUnitOfWork(database),
  });

  registerIpc(bus, journal);
  mainWindow = createWindow(async (window) => {
    await backupsReady;

    if (!backups.needsCloseBackup()) {
      backups.stop();
    } else {
      await announceClosingBackup(window);
      await backups.atClose(closeTimeout);
    }

    // État des sauvegardes écrit en entier avant de quitter (essai Windows L08.05).
    await backups.settled();
  });

  app.on('window-all-closed', () => {
    database.close();
    app.quit();
  });
});
