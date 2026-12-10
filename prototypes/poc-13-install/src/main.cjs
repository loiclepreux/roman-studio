/**
 * POC-13 partiel — essai 1 : application minimale à installer.
 * Affiche sa version et son dossier d'installation. N'écrit aucune donnée.
 */
/* global require */
/* eslint-disable @typescript-eslint/no-require-imports -- processus principal Electron, chargé en CommonJS */
'use strict';
const { app, BrowserWindow } = require('electron');

function createWindow() {
  const window = new BrowserWindow({
    width: 560,
    height: 240,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  const text = `POC-13 essai 1 — version ${app.getVersion()}\nInstallé dans : ${app.getAppPath()}`;
  window.loadURL(`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`);
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
