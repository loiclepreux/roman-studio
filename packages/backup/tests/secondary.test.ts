import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { migrations } from '@roman-studio/database';

import { BackupService, type BackupEvent } from '../src/service.ts';
import { FaultyFileSystem } from './fixtures/faultyFileSystem.ts';
import { fictiveWorkspace, type FictiveWorkspace } from './fixtures/workspace.ts';
import { list, matchesChecksum, published, trialRestore } from './helpers.ts';

/**
 * Second dossier (L08.04 ; REQ-FUN-073.03) : clé USB, NAS ou dossier
 * synchronisé. Chaque sauvegarde y est copiée et vérifiée ; un second
 * dossier absent ou défaillant n'affecte jamais la copie locale.
 */

let workspace: FictiveWorkspace;
let services: BackupService[] = [];

afterEach(() => {
  for (const service of services) {
    service.stop();
  }
  services = [];
  workspace.dispose();
});

/** Second dossier fictif (« clé USB »), dans le dossier temporaire de l'essai. */
function usbKey(): string {
  const folder = join(workspace.root, 'cle-usb', 'Sauvegardes Roman');
  mkdirSync(folder, { recursive: true });
  return folder;
}

async function serviceOf(fs?: FaultyFileSystem) {
  const events: BackupEvent[] = [];
  const changes = workspace.database.prepare('SELECT total_changes() AS changes');
  const service = new BackupService({
    workspace: workspace.layout,
    destination: workspace.destination,
    runtime: workspace.runtime,
    migrations,
    appVersion: '0.1.0',
    changes: () => Number(changes.get()?.['changes']),
    onEvent: (event) => events.push(event),
    ...(fs === undefined ? {} : { fs }),
  });
  services.push(service);
  await service.start();
  return { service, events };
}

/** Aucun reste de copie dans le dossier. */
function expectNoPartial(folder: string) {
  expect(list(folder).filter((name) => name.endsWith('.partial'))).toEqual([]);
  for (const name of list(folder).filter((entry) => entry.endsWith('.sha256'))) {
    expect(list(folder)).toContain(name.slice(0, -'.sha256'.length));
  }
}

describe('Copie vers le second dossier', () => {
  it('chaque sauvegarde est copiée, identique et vérifiée ; la liste montre les deux dossiers', async () => {
    workspace = await fictiveWorkspace();
    const folder = usbKey();
    const { service, events } = await serviceOf();
    await service.setSecondary(folder);

    const result = await service.run('manual');

    expect(published(folder)).toEqual([result.name]);
    expect(readFileSync(join(folder, result.name)).equals(readFileSync(result.archivePath))).toBe(
      true,
    );
    expect(matchesChecksum(folder, result.name)).toBe(true);
    expect(service.lastCopy).toMatchObject({ ok: true });
    expect(events).toEqual([
      expect.objectContaining({ trigger: 'manual', outcome: 'published', secondary: 'copied' }),
    ]);
    // Jamais de chemin dans les événements à journaliser.
    expect(JSON.stringify(events)).not.toContain('cle-usb');

    expect(await service.list()).toEqual([
      expect.objectContaining({ name: result.name, local: true, secondary: true }),
    ]);

    const restored = await trialRestore(join(folder, result.name));
    rmSync(restored.target, { recursive: true, force: true });
    expect(restored.text).toBe('Le phare de l’île fictive veille sur la baie.');
  });

  it('CA-073.03 — second dossier débranché : la copie échoue, la sauvegarde locale est intacte', async () => {
    workspace = await fictiveWorkspace();
    const folder = usbKey();
    const { service, events } = await serviceOf();
    await service.setSecondary(folder);
    const first = await service.run('manual');

    // Clé débranchée.
    rmSync(join(workspace.root, 'cle-usb'), { recursive: true, force: true });
    await workspace.edit('Écrit pendant que la clé est débranchée.');
    const second = await service.run('close');

    expect(published(workspace.destination)).toEqual([second.name]);
    expect(matchesChecksum(workspace.destination, second.name)).toBe(true);
    const restored = await trialRestore(second.archivePath);
    rmSync(restored.target, { recursive: true, force: true });
    expect(restored.text).toBe('Écrit pendant que la clé est débranchée.');

    expect(service.lastCopy).toMatchObject({ ok: false, code: 'DESTINATION_UNAVAILABLE' });
    expect(service.failure).toBeUndefined();
    expect(events.at(-1)).toMatchObject({
      trigger: 'close',
      outcome: 'published',
      secondary: 'failed',
      secondaryCode: 'DESTINATION_UNAVAILABLE',
    });
    expect(first.name).not.toBe(second.name);

    // Clé rebranchée : la copie se fait à la sauvegarde suivante.
    mkdirSync(folder, { recursive: true });
    const third = await service.run('manual');
    expect(published(folder)).toEqual([third.name]);
    expect(service.lastCopy).toMatchObject({ ok: true });
  });

  it('copie abîmée pendant l’écriture : détectée, rien de publié dans le second dossier', async () => {
    workspace = await fictiveWorkspace();
    const folder = usbKey();
    const fs = new FaultyFileSystem([
      { operation: 'write', match: /cle-usb.*\.partial$/u, code: 'CORRUPT', afterBytes: 900 },
    ]);
    const { service } = await serviceOf(fs);
    await service.setSecondary(folder);

    const result = await service.run('manual');

    expect(service.lastCopy).toMatchObject({ ok: false, code: 'INTEGRITY' });
    expect(list(folder)).toEqual([]);
    expect(matchesChecksum(workspace.destination, result.name)).toBe(true);
  });

  it('second dossier plein : copie refusée, rien de publié, sauvegarde locale gardée', async () => {
    workspace = await fictiveWorkspace();
    const folder = usbKey();
    const fs = new FaultyFileSystem([
      { operation: 'write', match: /cle-usb.*\.partial$/u, code: 'ENOSPC', afterBytes: 2048 },
    ]);
    const { service } = await serviceOf(fs);
    await service.setSecondary(folder);

    const result = await service.run('manual');

    expect(service.lastCopy).toMatchObject({ ok: false, code: 'NO_SPACE' });
    expectNoPartial(folder);
    expect(published(folder)).toEqual([]);
    expect(published(workspace.destination)).toEqual([result.name]);
  });

  it('rotation dans le second dossier, selon la même règle', async () => {
    workspace = await fictiveWorkspace();
    const folder = usbKey();
    const { service } = await serviceOf();
    await service.setSecondary(folder);

    await service.run('manual');
    await service.run('manual');
    const last = await service.run('manual');

    // Même jour : seule la plus récente est gardée, dans les deux dossiers.
    expect(published(folder)).toEqual([last.name]);
    expect(published(workspace.destination)).toEqual([last.name]);
  });

  it('second dossier retenu d’un démarrage à l’autre ; « Retirer » arrête les copies sans rien effacer', async () => {
    workspace = await fictiveWorkspace();
    const folder = usbKey();
    const first = await serviceOf();
    await first.service.setSecondary(folder);
    const copied = await first.service.run('manual');

    const next = await serviceOf();
    expect(next.service.secondary).toBe(folder);
    await next.service.removeSecondary();
    expect(next.service.secondary).toBeUndefined();
    await workspace.edit('Après retrait du second dossier.');
    await next.service.run('manual');

    expect(published(folder)).toEqual([copied.name]);
    const third = await serviceOf();
    expect(third.service.secondary).toBeUndefined();
  });
});

describe('Reprise au démarrage dans le second dossier', () => {
  it('restes d’une copie interrompue retirés du second dossier, fichiers de l’auteur gardés', async () => {
    workspace = await fictiveWorkspace();
    const folder = usbKey();
    const first = await serviceOf();
    await first.service.setSecondary(folder);
    writeFileSync(join(folder, 'roman-studio-20261217-120000-0a1b2c3d.rsbackup.partial'), 'coupée');
    writeFileSync(join(folder, 'roman-studio-20261216-120000-0a1b2c3e.rsbackup.sha256'), 'seule');
    writeFileSync(join(folder, 'notes.txt'), 'fichier de l’auteur');

    const next = await serviceOf();

    expect(list(folder)).toEqual(['notes.txt']);
    expect(next.events).toEqual([
      { trigger: 'startup', outcome: 'recovered', operations: 0, kept: 0, removed: 2 },
    ]);
  });
});

describe('Choix du second dossier : refus', () => {
  it('dossier local, sous-dossier du local, dossier sauvegardé, absent, fichier, lecture seule', async () => {
    workspace = await fictiveWorkspace();
    mkdirSync(join(workspace.destination, 'copies'), { recursive: true });
    const file = join(workspace.root, 'fichier.txt');
    writeFileSync(file, 'fictif');
    const { service } = await serviceOf();

    const refused = async (folder: string, fs?: FaultyFileSystem) => {
      const target = fs === undefined ? service : (await serviceOf(fs)).service;
      return target.setSecondary(folder).then(
        () => 'accepté',
        (error: unknown) => (error as { code: string }).code,
      );
    };

    expect(await refused(workspace.destination)).toBe('DESTINATION_FORBIDDEN');
    expect(await refused(join(workspace.destination, 'copies'))).toBe('DESTINATION_FORBIDDEN');
    expect(await refused(join(workspace.layout.assets, 'ab'))).toBe('DESTINATION_FORBIDDEN');
    expect(await refused(join(workspace.root, 'absent'))).toBe('DESTINATION_UNAVAILABLE');
    expect(await refused(file)).toBe('DESTINATION_UNAVAILABLE');
    expect(
      await refused(
        usbKey(),
        new FaultyFileSystem([{ operation: 'access', match: /cle-usb/u, code: 'EACCES' }]),
      ),
    ).toBe('PERMISSION');
    expect(service.secondary).toBeUndefined();
  });
});
