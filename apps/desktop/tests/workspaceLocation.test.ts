import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { locationModule, type LocationModuleDependencies } from '../src/main/locationModule.ts';
import {
  checkLocation,
  folderName,
  isInside,
  readLocation,
  removeFreshWorkspace,
  writeLocation,
} from '../src/main/workspaceLocation.ts';

/**
 * Emplacement des romans choisi au premier lancement (L09.04 ;
 * REQ-FUN-076.03, D24). Dossiers fictifs, temporaires.
 */

let root: string;
let current: string;
let userData: string;
let install: string;

beforeEach(() => {
  // Préfixe « rs-poc » : voir packages/database/tests/helpers.ts.
  root = mkdtempSync(join(tmpdir(), 'rs-poc-l09-location-'));
  current = join(root, 'Documents', 'Roman Studio');
  userData = join(root, 'AppData', 'Roman Studio');
  install = join(root, 'Programs', 'Roman Studio');
  for (const folder of [current, userData, install]) mkdirSync(folder, { recursive: true });
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

const context = () => ({ current, forbidden: [install, userData] });

describe('Contrôle du dossier choisi', () => {
  it('dossier neuf ou vide : accepté, créé si besoin, sans reste', async () => {
    const fresh = join(root, 'D', 'Mes romans');
    expect(await checkLocation(fresh, context())).toBeUndefined();
    expect(readdirSync(fresh)).toEqual([]);

    mkdirSync(join(root, 'Vide'));
    expect(await checkLocation(join(root, 'Vide'), context())).toBeUndefined();
  });

  it('espace Roman Studio existant : accepté', async () => {
    const existing = join(root, 'Ancien espace');
    mkdirSync(existing);
    writeFileSync(join(existing, 'roman-studio.db'), '');
    mkdirSync(join(existing, 'ressources'));

    expect(await checkLocation(existing, context())).toBeUndefined();
  });

  it('refus : réseau, programme, réglages, non vide, relatif, dans l’espace actuel', async () => {
    const full = join(root, 'Rempli');
    mkdirSync(full);
    writeFileSync(join(full, 'fichier.txt'), 'fictif');

    expect(await checkLocation('\\\\serveur\\partage\\romans', context())).toBe('NETWORK');
    expect(await checkLocation('//serveur/partage/romans', context())).toBe('NETWORK');
    expect(await checkLocation(join(install, 'romans'), context())).toBe('INSIDE_APPLICATION');
    expect(await checkLocation(userData, context())).toBe('INSIDE_APPLICATION');
    expect(await checkLocation(full, context())).toBe('NOT_EMPTY');
    expect(await checkLocation('romans', context())).toBe('NOT_ABSOLUTE');
    expect(await checkLocation(join(current, 'sous-dossier'), context())).toBe('INSIDE_CURRENT');
    expect(await checkLocation(join(root, 'Documents'), context())).toBe('INSIDE_CURRENT');
    expect(await checkLocation(current, context())).toBeUndefined();
    expect(readdirSync(full)).toEqual(['fichier.txt']);
  });

  it('dossier où l’on ne peut pas écrire : refusé', async () => {
    const blocked = join(root, 'fichier-et-pas-dossier');
    writeFileSync(blocked, 'fictif');
    expect(await checkLocation(join(blocked, 'romans'), context())).toBe('NOT_WRITABLE');
  });

  it('noms de dossier seulement ; inclusion des chemins', () => {
    expect(folderName(join(root, 'D', 'Mes romans'))).toBe('Mes romans');
    expect(isInside(current, join(current, 'a'))).toBe(true);
    expect(isInside(current, `${current}-bis`)).toBe(false);
  });
});

describe('Fichier emplacement.json', () => {
  it('absent ou abîmé : aucun choix (Documents\\Roman Studio)', async () => {
    expect(await readLocation(userData)).toBeUndefined();
    writeFileSync(join(userData, 'emplacement.json'), '{');
    expect(await readLocation(userData)).toBeUndefined();
    writeFileSync(
      join(userData, 'emplacement.json'),
      JSON.stringify({ version: 1, workspace: 'relatif' }),
    );
    expect(await readLocation(userData)).toBeUndefined();
  });

  it('écrit puis relu, sans fichier provisoire', async () => {
    const location = { version: 1 as const, workspace: join(root, 'D'), moved: true };
    await writeLocation(userData, location);

    expect(await readLocation(userData)).toEqual(location);
    expect(readdirSync(userData)).toEqual(['emplacement.json']);
  });
});

describe('Retrait de l’ancien espace vide', () => {
  it('espace neuf (base, dossiers vides, sauvegardes) : retiré', async () => {
    writeFileSync(join(current, 'roman-studio.db'), '');
    writeFileSync(join(current, 'roman-studio.db-wal'), '');
    mkdirSync(join(current, 'ressources'));
    mkdirSync(join(current, 'Sauvegardes'));

    expect(await removeFreshWorkspace(current)).toBe(true);
    expect(existsSync(current)).toBe(false);
  });

  it('un fichier de l’auteur, une image ou un document importé : jamais retiré', async () => {
    writeFileSync(join(current, 'roman-studio.db'), '');
    writeFileSync(join(current, 'notes.txt'), 'fictif');
    expect(await removeFreshWorkspace(current)).toBe(false);

    rmSync(join(current, 'notes.txt'));
    mkdirSync(join(current, 'ressources', 'ab'), { recursive: true });
    expect(await removeFreshWorkspace(current)).toBe(false);

    rmSync(join(current, 'ressources'), { recursive: true });
    mkdirSync(join(current, 'sources'));
    writeFileSync(join(current, 'sources', 'original.docx'), 'fictif');
    expect(await removeFreshWorkspace(current)).toBe(false);
    expect(existsSync(join(current, 'roman-studio.db'))).toBe(true);
  });
});

describe('Commandes « location » (CA-076.03)', () => {
  const setup = (overrides: Partial<LocationModuleDependencies> = {}) => {
    const saved: string[] = [];
    let restarts = 0;
    let chosen: string | undefined = join(root, 'D', 'Mes romans');
    const module = locationModule({
      current,
      isDefault: true,
      moved: false,
      context,
      isEmpty: () => Promise.resolve(true),
      chooseFolder: () => Promise.resolve(chosen),
      save: (folder) => {
        saved.push(folder);
        return Promise.resolve();
      },
      restart: () => {
        restarts += 1;
      },
      ...overrides,
    });
    const run = (name: string) => {
      const command = module.commands.find((candidate) => candidate.name === name);
      if (command === undefined) throw new Error(name);
      return command.execute({}, {} as never);
    };
    return {
      run,
      saved,
      restarts: () => restarts,
      choose: (folder: string | undefined) => {
        chosen = folder;
      },
    };
  };

  it('état : nom du dossier seulement', async () => {
    expect(await setup().run('location:get')).toEqual({
      name: 'Roman Studio',
      isDefault: true,
      changeable: true,
      moved: false,
    });
  });

  it('choisir puis appliquer : inscrit et redémarre', async () => {
    const app = setup();
    expect(await app.run('location:choose')).toEqual({ name: 'Mes romans', same: false });
    expect(await app.run('location:apply')).toEqual({ restarting: true, name: 'Mes romans' });
    expect(app.saved).toEqual([join(root, 'D', 'Mes romans')]);
    expect(app.restarts()).toBe(1);

    // Un second « appliquer » sans nouveau choix est refusé.
    await expect(app.run('location:apply')).rejects.toMatchObject({ code: 'INVALID' });
  });

  it('un roman existe : choix refusé, rien d’inscrit', async () => {
    const app = setup({ isEmpty: () => Promise.resolve(false) });
    await expect(app.run('location:choose')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(app.saved).toEqual([]);
  });

  it('roman créé entre le choix et l’application : refusé', async () => {
    let empty = true;
    const app = setup({ isEmpty: () => Promise.resolve(empty) });
    await app.run('location:choose');
    empty = false;
    await expect(app.run('location:apply')).rejects.toMatchObject({ code: 'FORBIDDEN' });
    expect(app.restarts()).toBe(0);
  });

  it('annulé, refusé, ou dossier devenu inutilisable avant l’application', async () => {
    const app = setup();
    app.choose(undefined);
    await expect(app.run('location:choose')).rejects.toMatchObject({ code: 'CANCELLED' });

    app.choose(join(install, 'romans'));
    await expect(app.run('location:choose')).rejects.toMatchObject({ code: 'INVALID' });
    await expect(app.run('location:apply')).rejects.toMatchObject({ code: 'INVALID' });

    const later = join(root, 'Plus tard');
    app.choose(later);
    await app.run('location:choose');
    writeFileSync(join(later, 'arrivé-entre-temps.txt'), 'fictif');
    await expect(app.run('location:apply')).rejects.toMatchObject({ code: 'INVALID' });
    expect(app.saved).toEqual([]);
  });

  it('enregistrement impossible : erreur claire, pas de redémarrage', async () => {
    const app = setup({ save: () => Promise.reject(new Error('disque fictif plein')) });
    await app.run('location:choose');
    await expect(app.run('location:apply')).rejects.toMatchObject({ code: 'IO_ERROR' });
    expect(app.restarts()).toBe(0);
  });
});
