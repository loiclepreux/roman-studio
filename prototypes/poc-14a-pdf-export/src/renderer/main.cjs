/**
 * Processus principal Electron de rendu (§ 14.4) — un processus par
 * exportation. Entrée : chemin d'un fichier de tâche JSON
 * { html, output }. Sortie : PDF écrit dans `output`, compte rendu JSON
 * sur la sortie standard.
 *
 * Isolation : session éphémère, fenêtre masquée, bac à sable, isolation
 * de contexte, sans Node.js ni JavaScript, aucune IPC, aucune
 * permission ; toute requête autre que le document lui-même et les URL
 * de données est annulée et comptée ; navigation et fenêtres refusées.
 */
/* global require, process */
/* eslint-disable @typescript-eslint/no-require-imports -- processus principal Electron, chargé en CommonJS */
'use strict';
const { app, BrowserWindow, session } = require('electron');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const path = require('node:path');

/**
 * Tâche de rendu : seul message reçu par ce processus (aucune IPC).
 * Refusée si illisible (SEC-020) ou si elle désigne autre chose qu'un
 * document HTML et un PDF du dossier de la tâche (SEC-021).
 */
function readJob(jobFile) {
  try {
    const job = JSON.parse(fs.readFileSync(jobFile, 'utf8'));
    const keys = job && typeof job === 'object' ? Object.keys(job).sort().join(',') : '';
    const folder = path.dirname(path.resolve(jobFile));
    if (
      keys !== 'html,output' ||
      typeof job.html !== 'string' ||
      typeof job.output !== 'string' ||
      !job.html.endsWith('.html') ||
      !job.output.endsWith('.pdf') ||
      path.dirname(path.resolve(job.html)) !== folder ||
      path.dirname(path.resolve(job.output)) !== folder
    )
      return null;
    return job;
  } catch {
    return null;
  }
}

const job = readJob(process.argv[process.argv.length - 1]);
if (!job) {
  process.stderr.write(
    `${JSON.stringify({ code: 'RENDER_FAILED', message: 'Tâche de rendu invalide.' })}\n`,
  );
  process.exit(3);
}
const documentUrl = pathToFileURL(job.html).href;
const report = { blocked: [], navigations: 0, windows: 0 };

app.disableHardwareAcceleration();
app.on('web-contents-created', (_event, contents) => {
  contents.setWindowOpenHandler(() => {
    report.windows += 1;
    return { action: 'deny' };
  });
  contents.on('will-navigate', (event, url) => {
    if (url !== documentUrl) {
      report.navigations += 1;
      event.preventDefault();
    }
  });
  contents.on('will-redirect', (event) => {
    report.navigations += 1;
    event.preventDefault();
  });
});

function fail(code, message) {
  process.stderr.write(`${JSON.stringify({ code, message })}\n`);
  app.exit(2);
}

app
  .whenReady()
  .then(async () => {
    const ses = session.fromPartition(`rs-pdf-${String(process.pid)}`, { cache: false });
    ses.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
    ses.setPermissionCheckHandler(() => false);
    ses.webRequest.onBeforeRequest((details, callback) => {
      if (details.url === documentUrl || details.url.startsWith('data:')) return callback({});
      report.blocked.push(details.url.split(':')[0] ?? 'inconnu');
      return callback({ cancel: true });
    });
    const window = new BrowserWindow({
      show: false,
      width: 560,
      height: 794,
      webPreferences: {
        session: ses,
        sandbox: true,
        contextIsolation: true,
        nodeIntegration: false,
        nodeIntegrationInWorker: false,
        javascript: false,
        webSecurity: true,
        webviewTag: false,
        spellcheck: false,
        navigateOnDragDrop: false,
      },
    });
    await window.loadURL(documentUrl);
    const pdf = await window.webContents.printToPDF({
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: false,
      generateTaggedPDF: true,
      generateDocumentOutline: true,
    });
    fs.writeFileSync(job.output, pdf);
    window.destroy();
    process.stdout.write(`${JSON.stringify({ ok: true, bytes: pdf.length, ...report })}\n`);
    app.exit(0);
  })
  .catch((error) => fail('RENDER_FAILED', error instanceof Error ? error.message : String(error)));
