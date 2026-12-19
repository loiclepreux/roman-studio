/**
 * Configuration d'electron-builder (L03.05 ; L09.04) : package.json de
 * l'application empaquetée, à partir de celui d'apps/desktop. Partagée par
 * pack-dir.mjs et ses essais.
 *
 * - Les workers isolés sont sortis de app.asar (asarUnpack) : le modèle
 *   de permissions de Node refuse la lecture de l'archive.
 * - Installateur Windows (REQ-FUN-076.01) : assisté, en français, pour
 *   l'utilisateur seul (sans droits d'administrateur, dans
 *   %LOCALAPPDATA%\Programs\Roman Studio). La désinstallation retire le
 *   programme seulement : romans, sauvegardes et réglages restent (D24).
 *   Icône tirée du logo provisoire (assets/icon.ico).
 */

/** Workers isolés, lus hors de app.asar. */
export const UNPACKED_WORKERS = ['inspect', 'docx', 'export', 'pdfcheck'];

export function stagePackage(source) {
  return {
    name: 'roman-studio',
    productName: source.productName,
    version: source.version,
    description: source.description,
    author: source.author,
    license: source.license,
    private: true,
    type: 'module',
    main: './out/main/index.js',
    build: {
      appId: 'fr.romanstudio.app',
      productName: source.productName,
      electronVersion: source.devDependencies.electron,
      directories: { output: '..' },
      files: ['out/**/*', 'package.json'],
      asarUnpack: UNPACKED_WORKERS.map((name) => `out/main/${name}.js`),
      npmRebuild: false,
      win: { icon: 'icon.ico', target: [{ target: 'nsis', arch: ['x64'] }] },
      nsis: {
        oneClick: false,
        perMachine: false,
        allowElevation: false,
        allowToChangeInstallationDirectory: true,
        createStartMenuShortcut: true,
        createDesktopShortcut: true,
        shortcutName: 'Roman Studio',
        uninstallDisplayName: 'Roman Studio',
        deleteAppDataOnUninstall: false,
        installerLanguages: ['fr_FR'],
        language: '1036',
        installerIcon: 'icon.ico',
        uninstallerIcon: 'icon.ico',
        artifactName: 'Roman-Studio-Installation-${version}.${ext}',
      },
    },
  };
}
