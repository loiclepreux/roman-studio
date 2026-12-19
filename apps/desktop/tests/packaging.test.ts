import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { stagePackage, UNPACKED_WORKERS } from '../scripts/builder-config.mjs';

/**
 * Installateur Windows (L09.04 ; REQ-FUN-076.01) : réglages de
 * l'installateur et icône. L'essai complet (installation, lancement,
 * désinstallation) est scripts/check-installer.mjs, sur Windows.
 */

const APP_DIRECTORY = fileURLToPath(new URL('..', import.meta.url));
const source = JSON.parse(readFileSync(join(APP_DIRECTORY, 'package.json'), 'utf8')) as {
  productName: string;
  version: string;
  devDependencies: { electron: string };
};
const config = stagePackage(source) as {
  build: {
    asarUnpack: string[];
    win: { icon: string };
    nsis: Record<string, unknown>;
  };
};

describe('Installateur par utilisateur (CA-076.01)', () => {
  it('assisté, sans droits d’administrateur, en français', () => {
    expect(config.build.nsis).toMatchObject({
      oneClick: false,
      perMachine: false,
      allowElevation: false,
      allowToChangeInstallationDirectory: true,
      installerLanguages: ['fr_FR'],
      language: '1036',
    });
  });

  it('la désinstallation ne retire jamais romans, sauvegardes ni réglages (D24)', () => {
    expect(config.build.nsis['deleteAppDataOnUninstall']).toBe(false);
  });

  it('chaque worker isolé est sorti de app.asar', () => {
    const workers = readdirSync(join(APP_DIRECTORY, 'src', 'worker'))
      .filter((file) => file.endsWith('.ts'))
      .map((file) => file.replace(/\.ts$/u, '').toLowerCase());

    expect([...UNPACKED_WORKERS].sort()).toEqual(workers.sort());
    expect(config.build.asarUnpack).toEqual(UNPACKED_WORKERS.map((name) => `out/main/${name}.js`));
  });

  it('icône Windows : fichier ICO de 16 à 256 pixels', () => {
    const icon = readFileSync(join(APP_DIRECTORY, 'assets', config.build.win.icon));
    const count = icon.readUInt16LE(4);
    const sizes = Array.from({ length: count }, (_value, index) => {
      const width = icon.readUInt8(6 + index * 16);
      return width === 0 ? 256 : width;
    });

    expect(icon.readUInt16LE(0)).toBe(0);
    expect(icon.readUInt16LE(2)).toBe(1);
    expect(sizes).toEqual(expect.arrayContaining([16, 32, 48, 256]));
    expect(existsSync(join(APP_DIRECTORY, 'scripts', 'check-installer.mjs'))).toBe(true);
  });
});
