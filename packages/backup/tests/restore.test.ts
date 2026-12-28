import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it } from 'vitest';

import {
  migrateDatabase,
  migrations,
  openDatabase,
  SqliteAnnotationStore,
  SqliteManuscriptStore,
} from '@roman-studio/database';

import { BackupError } from '../src/errors.ts';
import { RESTORE_POINTS } from '../src/faults.ts';
import {
  applyPendingRestore,
  prepareRestore,
  RESTORE_FOLDER,
  scheduleRestore,
  type RestoreOutcome,
} from '../src/restore.ts';
import { BackupService, type BackupEvent } from '../src/service.ts';
import { FaultyFileSystem } from './fixtures/faultyFileSystem.ts';
import {
  fictiveWorkspace,
  MANUSCRIPT,
  textOf,
  type FictiveWorkspace,
} from './fixtures/workspace.ts';
import { backupOf, list, published } from './helpers.ts';

/**
 * Restauration complète (L08.05 ; REQ-FUN-073.04) : relecture et
 * extraction dans une zone isolée, bascule au démarrage, ancien ou nouvel
 * espace, jamais un mélange. Données fictives uniquement.
 */

const CHILD = fileURLToPath(new URL('./fixtures/backupChild.ts', import.meta.url));
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

let workspace: FictiveWorkspace;
let services: BackupService[] = [];

afterEach(() => {
  for (const service of services) {
    service.stop();
  }
  services = [];
  workspace.dispose();
});

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

/** Empreinte de l'espace actif : texte du roman et chaque fichier (base exceptée). */
async function fingerprint(): Promise<string> {
  const { layout } = workspace;
  const database = openDatabase(layout.database, { readOnly: true });
  let text: string;

  try {
    text = textOf((await new SqliteManuscriptStore(database).head(MANUSCRIPT)).state);
  } finally {
    database.close();
  }

  const files: string[] = [];
  const walk = (folder: string) => {
    if (!existsSync(folder)) {
      return;
    }
    for (const name of readdirSync(folder).sort()) {
      const path = join(folder, name);
      if (statSync(path).isDirectory()) {
        walk(path);
      } else {
        files.push(`${relative(dirname(layout.database), path)} ${sha(readFileSync(path))}`);
      }
    }
  };
  walk(layout.assets);
  walk(layout.sources);
  return JSON.stringify({ text, files });
}

/**
 * Espace avec une sauvegarde de l'état « ANCIEN TEXTE », puis modifié
 * (nouveau texte, nouvelle image) : l'état actif diffère de la sauvegarde.
 */
async function prepared() {
  workspace = await fictiveWorkspace();
  await workspace.edit('État sauvegardé : la lanterne tourne.');
  const backup = await backupOf(workspace);
  const backupPrint = await fingerprint();

  await workspace.edit('État actuel, plus récent.');
  await workspace.assetStore.importBytes(Buffer.concat([PNG, Buffer.from('image ajoutée après')]));
  const currentPrint = await fingerprint();
  expect(currentPrint).not.toBe(backupPrint);
  return { backup, backupPrint, currentPrint };
}

const options = () => ({
  workspace: workspace.layout,
  runtime: workspace.runtime,
  migrations,
});

/** Prépare et inscrit la restauration, puis ferme la base (comme avant le redémarrage). */
async function schedule(archivePath: string) {
  const plan = await prepareRestore({ ...options(), archivePath });
  await scheduleRestore({ plan, runtime: workspace.runtime, safetyAt: new Date().toISOString() });
  workspace.database.close();
  return plan;
}

/** Ni zone isolée, ni état de restauration restants. */
function expectNoLeftovers() {
  expect(list(join(dirname(workspace.layout.database), RESTORE_FOLDER))).toEqual([]);
  expect(existsSync(join(workspace.runtime, 'restauration.json'))).toBe(false);
}

function runChild(description: Record<string, unknown>) {
  return new Promise<{ code: number | null; signal: NodeJS.Signals | null; stderr: string }>(
    (resolve, reject) => {
      const child = spawn(
        process.execPath,
        [
          '--experimental-strip-types',
          '--no-warnings',
          CHILD,
          JSON.stringify({
            layout: workspace.layout,
            destination: workspace.destination,
            runtime: workspace.runtime,
            ...description,
          }),
        ],
        { stdio: ['ignore', 'ignore', 'pipe'] },
      );
      let stderr = '';
      child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
      child.on('error', reject);
      child.on('exit', (code, signal) => resolve({ code, signal, stderr }));
    },
  );
}

describe('Restauration réussie', () => {
  it('l’espace revient à l’identique de la sauvegarde ; le dossier « Sauvegardes » n’est pas touché', async () => {
    const { backup, backupPrint } = await prepared();
    const backupsBefore = list(workspace.destination);
    await schedule(backup.archivePath);

    const outcome = await applyPendingRestore(options());

    expect(outcome).toMatchObject({ outcome: 'restored', restoredAt: backup.manifest.createdAt });
    expect(await fingerprint()).toBe(backupPrint);
    expect(list(workspace.destination)).toEqual(backupsBefore);
    expectNoLeftovers();
    // Démarrage suivant : rien à faire.
    expect(await applyPendingRestore(options())).toEqual({ outcome: 'none' });
  });

  it('notes privées et commentaires compris : rendus par la restauration (L12.02)', async () => {
    workspace = await fictiveWorkspace();
    const annotations = new SqliteAnnotationStore(workspace.database);
    const head = await workspace.store.head(MANUSCRIPT);
    const scene = head.state.chapters[0]?.scenes[0];
    const quote = 'phare';
    const text = await workspace.text();
    const from = text.indexOf(quote);
    const note = annotations.createNote({
      manuscriptId: MANUSCRIPT,
      sceneId: scene?.id ?? '',
      body: 'Note privée fictive.',
      author: 'Auteur',
      now: '2026-12-28T09:00:00.000Z',
    });
    const comment = annotations.createComment({
      manuscriptId: MANUSCRIPT,
      anchor: {
        blockId: scene?.blocks[0]?.id ?? '',
        revisionId: head.revision.revisionId,
        from,
        to: from + quote.length,
        quote,
        prefix: text.slice(0, from),
        suffix: text.slice(from + quote.length, from + quote.length + 32),
        quoteHash: createHash('sha256').update(quote).digest('hex'),
        state: 'attached',
      },
      body: 'Commentaire fictif.',
      author: 'Auteur',
      now: '2026-12-28T09:01:00.000Z',
    });
    annotations.setStatus(comment.id, 'resolved', 'Auteur', '2026-12-28T09:02:00.000Z');
    const saved = annotations.list(MANUSCRIPT);
    const backup = await backupOf(workspace);

    annotations.delete(note.id);
    annotations.delete(comment.id);
    expect(annotations.list(MANUSCRIPT)).toEqual([]);
    await schedule(backup.archivePath);

    expect(await applyPendingRestore(options())).toMatchObject({ outcome: 'restored' });
    const database = openDatabase(workspace.layout.database);
    try {
      const restored = new SqliteAnnotationStore(database);
      expect(restored.list(MANUSCRIPT)).toEqual(saved);
      expect(restored.events(comment.id).map((event) => event.action)).toEqual([
        'created',
        'resolved',
      ]);
    } finally {
      database.close();
    }
  });

  it('sauvegarde d’un schéma plus ancien : restaurée, puis migrée comme au démarrage', async () => {
    workspace = await fictiveWorkspace({ migrations: migrations.slice(0, 13) });
    await workspace.edit('Écrit avec une version plus ancienne.');
    const backup = await backupOf(workspace);
    expect(backup.manifest.database.schemaVersion).toBe(13);
    await workspace.edit('Plus récent.');
    await schedule(backup.archivePath);

    expect(await applyPendingRestore(options())).toMatchObject({ outcome: 'restored' });
    const database = openDatabase(workspace.layout.database);
    try {
      expect(migrateDatabase(database, migrations)).toEqual([14, 15]);
      const head = await new SqliteManuscriptStore(database).head(MANUSCRIPT);
      expect(textOf(head.state)).toBe('Écrit avec une version plus ancienne.');
    } finally {
      database.close();
    }
  });
});

describe('Refus : l’espace actif reste intact', () => {
  async function refusedCode(promise: Promise<unknown>) {
    return promise.then(
      () => 'accepté',
      (error: unknown) => (error instanceof BackupError ? error.code : 'autre'),
    );
  }

  it('CA-073.04 — archive altérée : restauration refusée, rien d’inscrit, espace intact', async () => {
    const { backup, currentPrint } = await prepared();
    const bytes = readFileSync(backup.archivePath);
    const middle = Math.floor(bytes.length / 2);
    bytes[middle] = (bytes[middle] ?? 0) ^ 0xff;
    writeFileSync(backup.archivePath, bytes);

    expect(['INVALID_ARCHIVE', 'INTEGRITY']).toContain(
      await refusedCode(prepareRestore({ ...options(), archivePath: backup.archivePath })),
    );
    expectNoLeftovers();
    workspace.database.close();
    expect(await applyPendingRestore(options())).toEqual({ outcome: 'none' });
    expect(await fingerprint()).toBe(currentPrint);
  });

  it('sauvegarde d’une version plus récente de l’application : refusée', async () => {
    const { backup } = await prepared();
    expect(
      await refusedCode(
        prepareRestore({
          ...options(),
          migrations: migrations.slice(0, 13),
          archivePath: backup.archivePath,
        }),
      ),
    ).toBe('INCOMPATIBLE');
    expectNoLeftovers();
  });

  it('disque plein pendant l’extraction : refusée, zone isolée retirée', async () => {
    const { backup } = await prepared();
    const fs = new FaultyFileSystem([
      { operation: 'write', match: /\.restauration/u, code: 'ENOSPC', afterBytes: 4096 },
    ]);
    expect(
      await refusedCode(prepareRestore({ ...options(), fs, archivePath: backup.archivePath })),
    ).toBe('NO_SPACE');
    expectNoLeftovers();
  });

  it('une restauration attend déjà le redémarrage : la seconde est refusée', async () => {
    const { backup } = await prepared();
    const plan = await prepareRestore({ ...options(), archivePath: backup.archivePath });
    await scheduleRestore({ plan, runtime: workspace.runtime });
    expect(
      await refusedCode(prepareRestore({ ...options(), archivePath: backup.archivePath })),
    ).toBe('LOCKED');
  });
});

describe('Bascule en échec : l’ancien espace revient', () => {
  it('base restaurée abîmée dans la zone isolée : contrôle en échec, annulée', async () => {
    const { backup, currentPrint } = await prepared();
    const plan = await schedule(backup.archivePath);
    const extracted = join(
      dirname(workspace.layout.database),
      RESTORE_FOLDER,
      plan.id,
      'espace',
      'database',
      'roman-studio.db',
    );
    const bytes = readFileSync(extracted);
    bytes.fill(0x41, 4096, 12_288);
    writeFileSync(extracted, bytes);

    expect(await applyPendingRestore(options())).toMatchObject({
      outcome: 'cancelled',
      code: 'INTEGRITY',
    });
    expect(await fingerprint()).toBe(currentPrint);
    expectNoLeftovers();
  });

  it('dossier absent avant la bascule : retiré à l’annulation, rien du nouvel espace ne reste', async () => {
    const { backup } = await prepared();
    // Espace actif sans documents importés ; la sauvegarde en contient.
    rmSync(workspace.layout.sources, { recursive: true, force: true });
    const plan = await schedule(backup.archivePath);
    const currentPrint = await fingerprint();
    const extracted = join(
      dirname(workspace.layout.database),
      RESTORE_FOLDER,
      plan.id,
      'espace',
      'database',
      'roman-studio.db',
    );
    const bytes = readFileSync(extracted);
    bytes.fill(0x41, 4096, 12_288);
    writeFileSync(extracted, bytes);

    expect(await applyPendingRestore(options())).toMatchObject({ outcome: 'cancelled' });
    expect(existsSync(workspace.layout.sources)).toBe(false);
    expect(await fingerprint()).toBe(currentPrint);
    expectNoLeftovers();
  });

  it('renommage refusé au milieu de la bascule (dossier verrouillé) : annulée', async () => {
    const { backup, currentPrint } = await prepared();
    await schedule(backup.archivePath);
    const fs = new FaultyFileSystem([
      { operation: 'rename', match: /espace[\\/]sources$/u, code: 'EBUSY' },
    ]);

    expect(await applyPendingRestore({ ...options(), fs })).toMatchObject({
      outcome: 'cancelled',
    });
    expect(await fingerprint()).toBe(currentPrint);
    expectNoLeftovers();
  });
});

describe('Coupure pendant la bascule : ancien ou nouvel espace, jamais un mélange', () => {
  for (const point of RESTORE_POINTS.filter((name) => name !== 'restore:extract')) {
    it(`coupure à « ${point} », puis démarrage suivant`, async () => {
      const { backup, backupPrint, currentPrint } = await prepared();
      await schedule(backup.archivePath);

      const run = await runChild({ restore: true, crashAt: point });
      expect(run.stderr).toBe('');
      expect(run.signal === 'SIGKILL' || run.code === 1).toBe(true);

      const outcome = await applyPendingRestore(options());
      const print = await fingerprint();

      if (point === 'restore:cleanup') {
        // Contrôle réussi avant la coupure : restauration terminée.
        expect(outcome).toMatchObject({ outcome: 'restored' });
        expect(print).toBe(backupPrint);
      } else {
        expect(outcome).toMatchObject({ outcome: 'cancelled', code: 'INTERRUPTED' });
        expect(print).toBe(currentPrint);
      }
      expectNoLeftovers();
    }, 60_000);
  }

  it('coupure pendant l’annulation elle-même, puis démarrage suivant', async () => {
    const { backup, currentPrint } = await prepared();
    await schedule(backup.archivePath);
    await runChild({ restore: true, crashAt: 'restore:switch' });
    // L'annulation est coupée juste avant son nettoyage.
    const second = await runChild({ restore: true, crashAt: 'restore:cleanup' });
    expect(second.signal === 'SIGKILL' || second.code === 1).toBe(true);

    expect(await applyPendingRestore(options())).toMatchObject({ outcome: 'cancelled' });
    expect(await fingerprint()).toBe(currentPrint);
    expectNoLeftovers();
  }, 60_000);

  it('coupure pendant l’extraction (application ouverte) : rien d’inscrit, zone retirée au démarrage', async () => {
    const { backup, currentPrint } = await prepared();
    const run = await runChild({ prepare: backup.archivePath, crashAt: 'restore:extract' });
    expect(run.signal === 'SIGKILL' || run.code === 1).toBe(true);
    workspace.database.close();

    expect(await applyPendingRestore(options())).toEqual({ outcome: 'none' });
    expect(await fingerprint()).toBe(currentPrint);
    expectNoLeftovers();
  }, 60_000);
});

describe('Restauration depuis l’application (service)', () => {
  async function serviceOf(fs?: FaultyFileSystem, restoreOutcome?: RestoreOutcome) {
    const events: BackupEvent[] = [];
    const changes = workspace.database.isOpen
      ? workspace.database.prepare('SELECT total_changes() AS changes')
      : undefined;
    const service = new BackupService({
      workspace: workspace.layout,
      destination: workspace.destination,
      runtime: workspace.runtime,
      migrations,
      appVersion: '0.1.0',
      changes: () => Number(changes?.get()?.['changes'] ?? 0),
      onEvent: (event) => events.push(event),
      ...(fs === undefined ? {} : { fs }),
      ...(restoreOutcome === undefined ? {} : { restoreOutcome }),
    });
    services.push(service);
    await service.start();
    return { service, events };
  }

  it('sauvegarde « avant restauration » d’abord, puis inscription ; au démarrage, message à afficher', async () => {
    const { backup, backupPrint, currentPrint } = await prepared();
    const { service, events } = await serviceOf();

    const result = await service.restore(backup.name, 'local');

    expect(result.restoredAt).toBe(backup.manifest.createdAt);
    expect(events).toEqual([expect.objectContaining({ trigger: 'restore', outcome: 'published' })]);
    // Plus aucune sauvegarde d'ici le redémarrage.
    await expect(service.run('manual')).rejects.toMatchObject({ code: 'CANCELLED' });

    // L'état d'avant est dans la sauvegarde « avant restauration ».
    const [safety] = published(workspace.destination);
    workspace.database.close();
    const outcome = await applyPendingRestore(options());
    expect(await fingerprint()).toBe(backupPrint);

    const next = await serviceOf(undefined, outcome);
    expect(next.service.restoreNotice).toMatchObject({
      outcome: 'restored',
      restoredAt: backup.manifest.createdAt,
      safetyAt: expect.any(String),
    });
    await next.service.dismissRestore();
    expect(next.service.restoreNotice).toBeUndefined();

    // La sauvegarde « avant restauration » rend l'état d'avant.
    const plan = await prepareRestore({
      ...options(),
      archivePath: join(workspace.destination, safety ?? ''),
    });
    await scheduleRestore({ plan, runtime: workspace.runtime });
    await applyPendingRestore(options());
    expect(await fingerprint()).toBe(currentPrint);
  });

  it('sauvegarde « avant restauration » en échec : pas de restauration, rien d’inscrit', async () => {
    const { backup, currentPrint } = await prepared();
    const fs = new FaultyFileSystem([
      { operation: 'rename', match: /Sauvegardes.*\.partial$/u, code: 'EPERM' },
    ]);
    const { service } = await serviceOf(fs);

    await expect(service.restore(backup.name, 'local')).rejects.toMatchObject({
      code: 'PERMISSION',
    });
    expect(service.failure).toBeUndefined();
    expectNoLeftovers();
    workspace.database.close();
    expect(await applyPendingRestore(options())).toEqual({ outcome: 'none' });
    expect(await fingerprint()).toBe(currentPrint);
  });

  it('nom de sauvegarde inconnu ou dangereux : refusé', async () => {
    await prepared();
    const { service } = await serviceOf();
    for (const name of ['../roman-studio.db', 'roman-studio-20261218-120000-00000000.rsbackup']) {
      await expect(service.restore(name, 'local')).rejects.toMatchObject({
        code: 'DESTINATION_UNAVAILABLE',
      });
    }
    await expect(service.restore('x', 'secondary')).rejects.toMatchObject({
      code: 'DESTINATION_UNAVAILABLE',
    });
  });
});
