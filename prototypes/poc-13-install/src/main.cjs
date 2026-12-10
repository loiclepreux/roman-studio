/**
 * POC-13 partiel — essai 2 : l'application écrit des données fictives hors
 * de son dossier d'installation, puis les retrouve après désinstallation et
 * réinstallation.
 *
 * - Projet fictif : Documents\Roman Studio POC-13\projet-fictif-01.json
 * - Réglages fictifs : dossier de données de l'application (AppData\Roaming)
 *
 * Un fichier existant n'est jamais réécrit (ouverture en mode « wx ») :
 * l'application se contente de le relire et de comparer son empreinte
 * SHA-256 au contenu d'origine.
 */
/* global require */
/* eslint-disable @typescript-eslint/no-require-imports -- processus principal Electron, chargé en CommonJS */
'use strict';
const { app, BrowserWindow } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const PROJET = `${JSON.stringify(
  {
    format: 'poc13-projet-fictif',
    version: 1,
    titre: 'Le Phare des Brumes (roman fictif)',
    chapitres: [
      {
        numero: 1,
        titre: 'La lanterne',
        texte: 'Texte fictif du chapitre un. Accents : é è à ç ô œ.',
      },
      { numero: 2, titre: 'Marée basse', texte: 'Texte fictif du chapitre deux.' },
    ],
  },
  null,
  2,
)}\n`;
const REGLAGES = `${JSON.stringify({ format: 'poc13-reglages', version: 1, theme: 'clair' }, null, 2)}\n`;

function sha256(texte) {
  return crypto.createHash('sha256').update(texte).digest('hex');
}

function verifier(fichier, contenu) {
  fs.mkdirSync(path.dirname(fichier), { recursive: true });
  let etat = 'retrouvé';
  try {
    fs.writeFileSync(fichier, contenu, { flag: 'wx' });
    etat = 'créé';
  } catch (erreur) {
    if (erreur.code !== 'EEXIST') {
      throw erreur;
    }
  }
  const empreinte = sha256(fs.readFileSync(fichier));
  const conforme = empreinte === sha256(contenu) ? 'oui' : 'NON';
  return `${fichier}\n  état : ${etat} — identique à l'origine : ${conforme}\n  SHA-256 : ${empreinte}`;
}

function rapport() {
  const projet = path.join(
    app.getPath('documents'),
    'Roman Studio POC-13',
    'projet-fictif-01.json',
  );
  const reglages = path.join(app.getPath('userData'), 'reglages-fictifs.json');
  return [
    `POC-13 essai 2 — version ${app.getVersion()}`,
    `Installé dans : ${app.getAppPath()}`,
    '',
    verifier(projet, PROJET),
    '',
    verifier(reglages, REGLAGES),
  ].join('\n');
}

function createWindow() {
  let text;
  try {
    text = rapport();
  } catch (erreur) {
    text = `POC-13 essai 2 — ERREUR : ${erreur.message}`;
  }
  const window = new BrowserWindow({
    width: 900,
    height: 360,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  window.loadURL(`data:text/plain;charset=utf-8,${encodeURIComponent(text)}`);
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
