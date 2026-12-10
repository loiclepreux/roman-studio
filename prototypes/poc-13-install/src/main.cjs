/**
 * POC-13 partiel — application d'essai : elle écrit des données fictives hors
 * de son dossier d'installation, puis les retrouve après désinstallation et
 * réinstallation.
 *
 * - Projet fictif : Documents\Roman Studio POC-13\projet-fictif-01.json
 * - Réglages fictifs : dossier de données de l'application (AppData\Roaming)
 *
 * Un fichier existant n'est jamais réécrit (ouverture en mode « wx ») :
 * l'application se contente de le relire et de comparer son empreinte
 * SHA-256 au contenu d'origine.
 *
 * Mode rapport (essai 3, cycles automatiques) : lancée avec
 * --rapport=<chemin>, l'application n'ouvre aucune fenêtre, écrit le
 * résultat en JSON dans <chemin> puis se ferme (code 0 si tout est conforme,
 * 1 sinon).
 */
/* global require, process */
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

const OPTION_RAPPORT = '--rapport=';
const cheminRapport = process.argv
  .find((argument) => argument.startsWith(OPTION_RAPPORT))
  ?.slice(OPTION_RAPPORT.length);

function sha256(texte) {
  return crypto.createHash('sha256').update(texte).digest('hex');
}

function verifier(nom, fichier, contenu) {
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
  return { nom, fichier, etat, conforme: empreinte === sha256(contenu), sha256: empreinte };
}

function examiner() {
  try {
    const fichiers = [
      verifier(
        'projet',
        path.join(app.getPath('documents'), 'Roman Studio POC-13', 'projet-fictif-01.json'),
        PROJET,
      ),
      verifier('reglages', path.join(app.getPath('userData'), 'reglages-fictifs.json'), REGLAGES),
    ];
    return {
      version: app.getVersion(),
      installe: app.getAppPath(),
      ok: fichiers.every((f) => f.conforme),
      fichiers,
    };
  } catch (erreur) {
    return {
      version: app.getVersion(),
      installe: app.getAppPath(),
      ok: false,
      erreur: erreur.message,
    };
  }
}

function texte(resultat) {
  const lignes = [`POC-13 — version ${resultat.version}`, `Installé dans : ${resultat.installe}`];
  if (resultat.erreur) {
    lignes.push('', `ERREUR : ${resultat.erreur}`);
  }
  for (const f of resultat.fichiers ?? []) {
    lignes.push(
      '',
      f.fichier,
      `  état : ${f.etat} — identique à l'origine : ${f.conforme ? 'oui' : 'NON'}`,
      `  SHA-256 : ${f.sha256}`,
    );
  }
  return lignes.join('\n');
}

function afficher(resultat) {
  const window = new BrowserWindow({
    width: 900,
    height: 360,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  });
  window.loadURL(`data:text/plain;charset=utf-8,${encodeURIComponent(texte(resultat))}`);
}

app.whenReady().then(() => {
  const resultat = examiner();
  if (cheminRapport) {
    fs.writeFileSync(cheminRapport, `${JSON.stringify(resultat, null, 2)}\n`);
    app.exit(resultat.ok ? 0 : 1);
    return;
  }
  afficher(resultat);
});
app.on('window-all-closed', () => app.quit());
