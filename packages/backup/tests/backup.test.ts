import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { BackupError } from '../src/errors.ts';
import { assetCandidates, sourceFile } from '../src/workspace.ts';
import { FaultyFileSystem } from './fixtures/faultyFileSystem.ts';
import { fictiveWorkspace, type FictiveWorkspace } from './fixtures/workspace.ts';
import { backupOf, list, matchesChecksum, published, sha256, trialRestore } from './helpers.ts';

/**
 * Moteur de sauvegarde (L08.03 ; REQ-FUN-073.01). Données fictives
 * uniquement, dossiers temporaires « rs-poc ».
 */

let workspace: FictiveWorkspace;
const cleanup: string[] = [];

afterEach(() => {
  workspace.dispose();
  for (const path of cleanup.splice(0)) {
    rmSync(path, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  }
});

async function expectCode(promise: Promise<unknown>, code: string) {
  const error = await promise.then(
    () => undefined,
    (failure: unknown) => failure,
  );
  expect(error).toBeInstanceOf(BackupError);
  expect((error as BackupError).code).toBe(code);
}

/** Aucun reste : ni archive provisoire, ni copie temporaire, ni opération inscrite. */
function expectNoLeftovers() {
  expect(list(workspace.destination).filter((name) => name.endsWith('.partial'))).toEqual([]);
  expect(list(join(workspace.runtime, 'staging'))).toEqual([]);
  expect(list(join(workspace.runtime, 'operations'))).toEqual([]);
}

describe('CA-073.01 — sauvegarde valide et restaurable', () => {
  it('une sauvegarde faite pendant l’écriture est restaurée à l’identique', async () => {
    workspace = await fictiveWorkspace();
    await workspace.edit('Version sauvegardée : la lanterne tourne.');

    const result = await backupOf(workspace, {
      // L'auteur écrit pendant la sauvegarde, juste après la copie de la base.
      onCaptured: () => workspace.edit('Écrit pendant la sauvegarde.'),
    });

    expect(await workspace.text()).toBe('Écrit pendant la sauvegarde.');
    expect(published(workspace.destination)).toEqual([result.name]);
    expect(matchesChecksum(workspace.destination, result.name)).toBe(true);
    expectNoLeftovers();

    const restored = await trialRestore(result.archivePath);
    cleanup.push(restored.target);
    // Photographie cohérente : l'état à l'instant de la copie, rien d'hybride.
    expect(restored.text).toBe('Version sauvegardée : la lanterne tourne.');

    // Images et document importé : identiques octet pour octet.
    for (const image of workspace.files.images) {
      const original = readFileSync(assetCandidates(workspace.layout, image)[0] ?? '');
      const copy = readFileSync(join(restored.root, 'ressources', image.slice(0, 2), image));
      expect(copy.equals(original)).toBe(true);
      expect(sha256(copy)).toBe(image);
    }

    const source = workspace.files.source;
    expect(
      readFileSync(join(restored.root, 'sources', `${source}.docx`)).equals(
        readFileSync(sourceFile(workspace.layout, source)),
      ),
    ).toBe(true);
  });

  it('l’archive ne contient que la base, les images et les documents importés', async () => {
    workspace = await fictiveWorkspace();
    // Restes qui ne doivent jamais partir dans une sauvegarde.
    writeFileSync(join(workspace.layout.assets, 'notes.txt'), 'hors espace');
    mkdirSync(join(workspace.layout.sources, '.attente'), { recursive: true });

    const result = await backupOf(workspace, { trigger: 'close' });
    const paths = result.manifest.files.map((file) => `${file.role} ${file.path}`).sort();
    const [first, second] = workspace.files.images;

    expect(paths).toEqual(
      [
        'database database/roman-studio.db',
        `asset ressources/${(first ?? '').slice(0, 2)}/${first ?? ''}`,
        `asset ressources/${(second ?? '').slice(0, 2)}/${second ?? ''}`,
        `source sources/${workspace.files.source}.docx`,
      ].sort(),
    );
    expect(result.files).toBe(4);
    expect(result.manifest).toMatchObject({
      format: 'rsbackup',
      formatVersion: 1,
      trigger: 'close',
      database: { schemaVersion: 14 },
      statistics: {
        projects: 1,
        manuscripts: 1,
        revisions: 2,
        snapshots: 0,
        assets: 2,
        sources: 1,
      },
    });

    // Des nombres seulement : ni titre ni texte dans le manifeste.
    const manifest = JSON.stringify(result.manifest);
    expect(manifest).not.toContain('Roman fictif');
    expect(manifest).not.toContain('phare');
    expect(manifest).not.toContain('roman-fictif.docx');
  });

  it('une image en cours d’effacement (mise de côté) est encore sauvegardée', async () => {
    workspace = await fictiveWorkspace();
    const image = workspace.files.images[1] ?? '';
    const [current, retired] = assetCandidates(workspace.layout, image) as [string, string];
    mkdirSync(join(workspace.layout.assets, '.retires'), { recursive: true });
    renameSync(current, retired);

    const result = await backupOf(workspace);
    const restored = await trialRestore(result.archivePath);
    cleanup.push(restored.target);
    expect(
      readFileSync(join(restored.root, 'ressources', image.slice(0, 2), image)).equals(
        readFileSync(retired),
      ),
    ).toBe(true);
  });

  it('deux sauvegardes à la suite donnent deux archives distinctes et valides', async () => {
    workspace = await fictiveWorkspace();
    // Sans rotation : le même jour, seule la plus récente serait gardée.
    const first = await backupOf(workspace, { retention: null });
    await workspace.edit('Deuxième version.');
    const second = await backupOf(workspace, { retention: null });

    expect(first.name).not.toBe(second.name);
    expect(published(workspace.destination).sort()).toEqual([first.name, second.name].sort());
    const restored = await trialRestore(second.archivePath);
    cleanup.push(restored.target);
    expect(restored.text).toBe('Deuxième version.');
  });
});

describe('Échecs : rien de publié, sauvegardes précédentes intactes', () => {
  async function withPrevious() {
    workspace = await fictiveWorkspace();
    const previous = await backupOf(workspace);
    const before = readFileSync(previous.archivePath);
    return {
      name: previous.name,
      intact: () => {
        expect(published(workspace.destination)).toEqual([previous.name]);
        expect(readFileSync(previous.archivePath).equals(before)).toBe(true);
        expect(matchesChecksum(workspace.destination, previous.name)).toBe(true);
        expectNoLeftovers();
      },
    };
  }

  it('image citée par la base mais absente du disque', async () => {
    const previous = await withPrevious();
    const image = workspace.files.images[0] ?? '';
    rmSync(assetCandidates(workspace.layout, image)[0] ?? '');
    await expectCode(backupOf(workspace), 'SOURCE_INVALID');
    previous.intact();
  });

  it('image modifiée sur le disque (même taille, contenu différent)', async () => {
    const previous = await withPrevious();
    const path = assetCandidates(workspace.layout, workspace.files.images[0] ?? '')[0] ?? '';
    const bytes = readFileSync(path);
    bytes[bytes.length - 1] = (bytes.at(-1) ?? 0) ^ 0xff;
    writeFileSync(path, bytes);
    await expectCode(backupOf(workspace), 'SOURCE_INVALID');
    previous.intact();
  });

  it('disque plein avant de commencer', async () => {
    const previous = await withPrevious();
    const fs = new FaultyFileSystem();
    fs.simulatedAvailableBytes = 10_000;
    await expectCode(backupOf(workspace, { fs }), 'NO_SPACE');
    previous.intact();
  });

  it('disque plein pendant l’écriture de l’archive', async () => {
    const previous = await withPrevious();
    const fs = new FaultyFileSystem([
      { operation: 'write', match: /\.partial$/u, code: 'ENOSPC', afterBytes: 4096 },
    ]);
    await expectCode(backupOf(workspace, { fs }), 'NO_SPACE');
    previous.intact();
  });

  it('corruption silencieuse pendant l’écriture : détectée à la relecture', async () => {
    const previous = await withPrevious();
    const fs = new FaultyFileSystem([
      { operation: 'write', match: /\.partial$/u, code: 'CORRUPT', afterBytes: 1500 },
    ]);
    const error = await backupOf(workspace, { fs }).then(
      () => undefined,
      (failure: unknown) => failure,
    );
    expect(['INVALID_ARCHIVE', 'INTEGRITY']).toContain((error as BackupError).code);
    previous.intact();
  });

  it('erreur de lecture pendant la relecture de l’archive', async () => {
    const previous = await withPrevious();
    const fs = new FaultyFileSystem([{ operation: 'read', match: /\.partial$/u, code: 'EIO' }]);
    await expectCode(backupOf(workspace, { fs }), 'IO_ERROR');
    previous.intact();
  });

  it('échec du renommage final (publication)', async () => {
    const previous = await withPrevious();
    const fs = new FaultyFileSystem([{ operation: 'rename', match: /\.partial$/u, code: 'EPERM' }]);
    await expectCode(backupOf(workspace, { fs }), 'PERMISSION');
    previous.intact();
  });

  it('annulation en cours de route', async () => {
    const previous = await withPrevious();
    const controller = new AbortController();
    await expectCode(
      backupOf(workspace, {
        control: { signal: controller.signal },
        onCaptured: () => controller.abort(),
      }),
      'CANCELLED',
    );
    previous.intact();
  });

  it('dossier de sauvegarde dans un dossier sauvegardé : refusé', async () => {
    workspace = await fictiveWorkspace();
    await expectCode(
      backupOf(workspace, { destination: join(workspace.layout.assets, 'copies') }),
      'DESTINATION_FORBIDDEN',
    );
    expect(list(join(workspace.layout.assets, 'copies'))).toEqual([]);
  });

  it('dossier de sauvegarde absent et non créé : indisponible', async () => {
    workspace = await fictiveWorkspace();
    await expectCode(backupOf(workspace, { createDestination: false }), 'DESTINATION_UNAVAILABLE');
  });
});
