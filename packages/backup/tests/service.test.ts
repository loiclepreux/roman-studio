import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { migrations } from '@roman-studio/database';

import { BackupService, DAY_MS, type BackupEvent } from '../src/service.ts';
import { fictiveWorkspace, type FictiveWorkspace } from './fixtures/workspace.ts';
import { backupOf, list, matchesChecksum, published, trialRestore } from './helpers.ts';

/**
 * Sauvegardes automatiques (L08.03 ; choix de l'auteur) : à la fermeture
 * si la base a changé, une fois par jour, une seule à la fois, attente de
 * fermeture bornée et échec signalé au démarrage suivant.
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

function serviceOf(options: { now?: () => Date; destination?: string } = {}) {
  const events: BackupEvent[] = [];
  const changes = workspace.database.prepare('SELECT total_changes() AS changes');
  const service = new BackupService({
    workspace: workspace.layout,
    destination: options.destination ?? workspace.destination,
    runtime: workspace.runtime,
    migrations,
    appVersion: '0.1.0',
    changes: () => Number(changes.get()?.['changes']),
    onEvent: (event) => events.push(event),
    ...(options.now === undefined ? {} : { now: options.now }),
  });
  services.push(service);
  return { service, events };
}

/** Déclencheur inscrit dans le manifeste (archive relue en entier). */
async function manifestTrigger(name: string) {
  const restored = await trialRestore(join(workspace.destination, name));
  rmSync(restored.target, { recursive: true, force: true });
  return restored.manifest.trigger;
}

describe('À la fermeture', () => {
  it('rien n’a changé depuis l’ouverture : aucune sauvegarde', async () => {
    workspace = await fictiveWorkspace();
    const { service, events } = serviceOf();
    await service.start();

    expect(service.needsCloseBackup()).toBe(false);
    expect(await service.atClose()).toBe('skipped');
    expect(published(workspace.destination)).toEqual([]);
    expect(events).toEqual([]);
  });

  it('le roman a changé : sauvegarde de fermeture publiée', async () => {
    workspace = await fictiveWorkspace();
    const { service, events } = serviceOf();
    await service.start();
    await workspace.edit('Modifié pendant la séance.');

    expect(service.needsCloseBackup()).toBe(true);
    expect(await service.atClose()).toBe('published');
    const [archive] = published(workspace.destination);
    expect(await manifestTrigger(archive ?? '')).toBe('close');
    expect(events).toEqual([
      expect.objectContaining({ trigger: 'close', outcome: 'published', files: 4, deleted: 0 }),
    ]);
    // Des nombres seulement dans les événements à journaliser.
    expect(JSON.stringify(events)).not.toContain(workspace.root);
  });

  it('modifications déjà sauvegardées : rien de plus à la fermeture', async () => {
    workspace = await fictiveWorkspace();
    const { service } = serviceOf();
    await service.start();
    await workspace.edit('Modifié puis sauvegardé.');
    await service.run('manual');

    expect(service.hasChanges()).toBe(false);
    expect(await service.atClose()).toBe('skipped');
    expect(published(workspace.destination)).toHaveLength(1);
  });

  it('délai dépassé : rien de publié, échec signalé au démarrage suivant, puis effacé', async () => {
    workspace = await fictiveWorkspace({ imageBytes: 4 * 1024 * 1024 });
    const { service, events } = serviceOf();
    await service.start();
    await workspace.edit('Modifié juste avant de fermer.');

    expect(await service.atClose(1)).toBe('timeout');
    expect(published(workspace.destination)).toEqual([]);
    expect(list(workspace.destination).filter((name) => name.endsWith('.partial'))).toEqual([]);
    expect(events).toEqual([{ trigger: 'close', outcome: 'timeout', code: 'CANCELLED' }]);

    // Démarrage suivant : l'échec est retenu.
    const next = serviceOf();
    await next.service.start();
    expect(next.service.failure).toMatchObject({ trigger: 'close', reason: 'timeout' });

    // Une sauvegarde réussie l'efface.
    await next.service.run('manual');
    expect(next.service.failure).toBeUndefined();
    const third = serviceOf();
    await third.service.start();
    expect(third.service.failure).toBeUndefined();
  });

  it('l’auteur a pris connaissance de l’échec : il n’est plus signalé', async () => {
    workspace = await fictiveWorkspace();
    // Dossier de sauvegarde impossible à créer : un fichier porte son nom.
    mkdirSync(join(workspace.root, 'Roman Studio'), { recursive: true });
    writeFileSync(workspace.destination, 'fichier fictif');
    const { service, events } = serviceOf();
    await service.start();
    await workspace.edit('Modifié.');

    expect(await service.atClose()).toBe('failed');
    expect(events).toEqual([expect.objectContaining({ trigger: 'close', outcome: 'failed' })]);

    const next = serviceOf();
    await next.service.start();
    expect(next.service.failure).toMatchObject({ trigger: 'close', reason: 'error' });
    await next.service.dismissFailure();

    const third = serviceOf();
    await third.service.start();
    expect(third.service.failure).toBeUndefined();
  });
});

describe('Une fois par jour', () => {
  it('due sans sauvegarde de moins de 24 heures', async () => {
    workspace = await fictiveWorkspace();
    const { service } = serviceOf();
    await service.start();
    expect(await service.isDue()).toBe(true);

    await service.run('manual');
    expect(await service.isDue()).toBe(false);

    const later = serviceOf({ now: () => new Date(Date.now() + DAY_MS + 60_000) });
    await later.service.start();
    expect(await later.service.isDue()).toBe(true);
  });

  it('sauvegarde quotidienne lancée après le délai, puis plus avant 24 heures', async () => {
    workspace = await fictiveWorkspace();
    const { service, events } = serviceOf();
    await service.start();
    service.scheduleDaily(10, 20);

    await expect.poll(() => published(workspace.destination).length, { timeout: 10_000 }).toBe(1);
    const [archive] = published(workspace.destination);
    expect(await manifestTrigger(archive ?? '')).toBe('daily');

    // Vérifications suivantes : une sauvegarde de moins de 24 heures existe.
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(published(workspace.destination)).toHaveLength(1);
    expect(events.filter((event) => event.outcome === 'published')).toHaveLength(1);
  });

  it('pas due : aucune sauvegarde quotidienne', async () => {
    workspace = await fictiveWorkspace();
    await backupOf(workspace);
    const { service } = serviceOf();
    await service.start();
    service.scheduleDaily(10, 20);

    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(published(workspace.destination)).toHaveLength(1);
  });
});

describe('Une seule sauvegarde à la fois', () => {
  it('deux demandes simultanées : l’une après l’autre, deux archives valides', async () => {
    workspace = await fictiveWorkspace();
    const { service } = serviceOf();
    await service.start();

    const [first, second] = await Promise.all([service.run('manual'), service.run('manual')]);
    expect(first.name).not.toBe(second.name);
    // La seconde a fait tourner la rotation : la plus récente du jour reste.
    expect(published(workspace.destination)).toEqual([second.name]);
    expect(matchesChecksum(workspace.destination, second.name)).toBe(true);
    expect(service.running).toBe(false);
  });

  it('la fermeture attend la sauvegarde en cours', async () => {
    workspace = await fictiveWorkspace();
    const { service } = serviceOf();
    await service.start();
    const running = service.run('manual');

    expect(service.needsCloseBackup()).toBe(true);
    expect(await service.atClose()).toBe('skipped');
    // Terminée avant que la fermeture rende la main.
    expect(service.running).toBe(false);
    expect(published(workspace.destination)).toHaveLength(1);
    await running;
  });

  it('pendant la fermeture, aucune autre sauvegarde ne démarre', async () => {
    workspace = await fictiveWorkspace();
    const { service } = serviceOf();
    await service.start();
    await workspace.edit('Modifié.');
    await service.atClose(1);

    await expect(service.run('daily')).rejects.toMatchObject({ code: 'CANCELLED' });
  });
});

describe('État retenu', () => {
  it('écritures de l’état dans l’ordre des demandes ; « settled » attend la dernière', async () => {
    workspace = await fictiveWorkspace();
    mkdirSync(join(workspace.root, 'cle'), { recursive: true });
    const { service } = serviceOf();
    await service.start();

    // Demandes lancées sans attendre, comme un clic juste avant de quitter.
    void service.setSecondary(join(workspace.root, 'cle'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    void service.removeSecondary();
    void service.dismissFailure();
    await service.settled();

    const next = serviceOf();
    await next.service.start();
    expect(next.service.secondary).toBeUndefined();
  });
});

describe('Reprise au démarrage', () => {
  it('restes d’une sauvegarde interrompue retirés et journalisés', async () => {
    workspace = await fictiveWorkspace();
    mkdirSync(workspace.destination, { recursive: true });
    const partial = 'roman-studio-20261217-120000-0a1b2c3d.rsbackup.partial';
    const orphan = 'roman-studio-20261216-120000-0a1b2c3e.rsbackup.sha256';
    writeFileSync(join(workspace.destination, partial), 'archive interrompue');
    writeFileSync(join(workspace.destination, orphan), 'empreinte orpheline');
    writeFileSync(join(workspace.destination, 'notes.txt'), 'fichier de l’auteur');

    const { service, events } = serviceOf();
    await service.start();

    expect(list(workspace.destination)).toEqual(['notes.txt']);
    expect(events).toEqual([
      { trigger: 'startup', outcome: 'recovered', operations: 0, kept: 0, removed: 2 },
    ]);
  });
});
