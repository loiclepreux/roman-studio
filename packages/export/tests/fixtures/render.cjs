/**
 * Rendu PDF des essais (L09.02) : Electron en processus à part, fenêtre
 * cachée sans JavaScript, comme dans l'application. Entrée : dossier
 * contenant document.html ; sortie : document.pdf dans ce dossier.
 */
/* global require, process */
/* eslint-disable @typescript-eslint/no-require-imports -- processus principal Electron, chargé en CommonJS */
'use strict';
const { app, BrowserWindow, session } = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const folder = process.argv[process.argv.length - 1];
const url = pathToFileURL(path.join(folder, 'document.html')).href;

app.disableHardwareAcceleration();
app
  .whenReady()
  .then(async () => {
    const current = session.fromPartition('rs-essai-pdf', { cache: false });
    current.setSpellCheckerEnabled(false);
    current.webRequest.onBeforeRequest((details, callback) => {
      callback(details.url === url || details.url.startsWith('data:') ? {} : { cancel: true });
    });
    const window = new BrowserWindow({
      show: false,
      webPreferences: { session: current, sandbox: true, javascript: false, spellcheck: false },
    });
    await window.loadURL(url);
    const pdf = await window.webContents.printToPDF({
      preferCSSPageSize: true,
      printBackground: true,
      displayHeaderFooter: false,
      generateTaggedPDF: true,
      generateDocumentOutline: true,
    });
    fs.writeFileSync(path.join(folder, 'document.pdf'), pdf);
    app.exit(0);
  })
  .catch(() => app.exit(2));
