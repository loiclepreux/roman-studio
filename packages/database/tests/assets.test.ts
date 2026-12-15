import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';

import { describe, expect, it } from 'vitest';

import { AppError } from '@roman-studio/core';

import { AssetStore, detectMediaType } from '../src/assets.ts';
import { openDatabase } from '../src/connection.ts';
import { migrateDatabase } from '../src/migrations.ts';
import { ASSET_MAX_BYTES, migrations } from '../src/schema/index.ts';
import { withTempDirectory } from './helpers.ts';

/**
 * Ressources (L04.03a ; REQ-FUN-015.01, 015.02). Images fictives : une
 * signature PNG ou JPEG suivie d'octets générés.
 */

const CHILD = fileURLToPath(new URL('./fixtures/assetChild.ts', import.meta.url));
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const NOW = '2026-12-15T10:00:00.000Z';

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');

/** Image fictive : signature puis octets déterministes. */
function fakeImage(signature: Buffer, size: number, seed: number): Buffer {
  const bytes = Buffer.alloc(size);
  signature.copy(bytes);

  for (let index = signature.length; index < size; index += 1) {
    bytes[index] = (index * 31 + seed) & 0xff;
  }

  return bytes;
}

async function withStore(
  work: (context: {
    directory: string;
    root: string;
    database: DatabaseSync;
    store: AssetStore;
    write: (name: string, bytes: Buffer) => string;
    rows: () => number;
    files: () => string[];
  }) => Promise<void>,
): Promise<void> {
  await withTempDirectory(async (directory) => {
    const database = openDatabase(join(directory, 'roman-studio.db'));
    const root = join(directory, 'ressources');

    try {
      migrateDatabase(database, migrations);
      const sources = join(directory, 'sources');
      mkdirSync(sources);

      await work({
        directory,
        root,
        database,
        store: new AssetStore(database, root, { now: () => NOW }),
        write(name, bytes) {
          const path = join(sources, name);
          writeFileSync(path, bytes);
          return path;
        },
        rows: () => Number(database.prepare('SELECT count(*) AS n FROM assets').get()?.['n']),
        files: () => storedFiles(root),
      });
    } finally {
      database.close();
    }
  });
}

/** Fichiers rangés (hors dossier de préparation). */
function storedFiles(root: string): string[] {
  if (!existsSync(root)) {
    return [];
  }

  return readdirSync(root)
    .filter((name) => /^[0-9a-f]{2}$/u.test(name))
    .flatMap((prefix) => readdirSync(join(root, prefix)).map((name) => join(root, prefix, name)));
}

function partials(root: string): string[] {
  const staging = join(root, '.staging');
  return existsSync(staging) ? readdirSync(staging) : [];
}

async function rejection(promise: Promise<unknown>): Promise<AppError> {
  const error = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  );

  if (!(error instanceof AppError)) {
    throw new Error(`erreur typée attendue : ${String(error)}`);
  }

  return error;
}

describe('Ressources adressées par empreinte (L04.03a, CA-015.01)', () => {
  it('deux imports du même contenu : un seul fichier, une seule ligne', async () => {
    await withStore(async ({ store, write, rows, files }) => {
      const image = fakeImage(PNG, 50_000, 1);
      const first = await store.importFile(write('couverture.png', image));
      const second = await store.importFile(write('copie-de-couverture.png', image));

      expect(first).toEqual({
        sha256: sha(image),
        size: 50_000,
        mediaType: 'image/png',
        deduplicated: false,
      });
      expect(second).toEqual({ ...first, deduplicated: true });
      expect(rows()).toBe(1);
      expect(files()).toEqual([store.filePath(sha(image))]);
      expect(readFileSync(store.filePath(sha(image))).equals(image)).toBe(true);
      expect(store.get(sha(image))).toEqual({
        sha256: sha(image),
        size: 50_000,
        mediaType: 'image/png',
      });
    });
  });

  it('deux contenus différents : deux fichiers rangés sous leur empreinte', async () => {
    await withStore(async ({ store, write, rows, files }) => {
      const png = fakeImage(PNG, 2_000, 2);
      const jpeg = fakeImage(JPEG, 3_000, 3);
      await store.importFile(write('a.png', png));
      await store.importFile(write('b.jpg', jpeg));

      expect(rows()).toBe(2);
      expect(files().sort()).toEqual([store.filePath(sha(png)), store.filePath(sha(jpeg))].sort());
      expect(store.filePath(sha(png))).toContain(join('ressources', sha(png).slice(0, 2)));
    });
  });
});

describe('Types et taille (L04.03a)', () => {
  it('type reconnu au contenu, jamais à l’extension', async () => {
    await withStore(async ({ store, write }) => {
      expect(detectMediaType(PNG)).toBe('image/png');
      expect(detectMediaType(JPEG)).toBe('image/jpeg');
      expect(detectMediaType(Buffer.from('GIF89a'))).toBeUndefined();

      // PNG nommé .jpg : enregistré comme PNG.
      const disguised = await store.importFile(write('photo.jpg', fakeImage(PNG, 1_000, 4)));
      expect(disguised.mediaType).toBe('image/png');
    });
  });

  it('format refusé (texte nommé .png, GIF, fichier vide) : rien n’est écrit', async () => {
    await withStore(async ({ root, store, write, rows, files }) => {
      for (const [name, bytes] of [
        ['texte.png', Buffer.from('Ceci est un texte fictif, pas une image.')],
        ['anime.gif', Buffer.from('GIF89a, contenu fictif')],
        ['vide.png', Buffer.alloc(0)],
      ] as const) {
        const error = await rejection(store.importFile(write(name, bytes)));
        expect(error.code).toBe('INVALID');
        expect(error.message).toContain('PNG et JPEG');
      }

      expect(rows()).toBe(0);
      expect(files()).toEqual([]);
      expect(partials(root)).toEqual([]);
    });
  });

  it('25 Mo acceptés ; un octet de plus refusé, sans rien écrire', async () => {
    await withStore(async ({ root, store, write, rows }) => {
      const limit = await store.importFile(write('limite.png', fakeImage(PNG, ASSET_MAX_BYTES, 5)));
      expect(limit.size).toBe(ASSET_MAX_BYTES);

      const error = await rejection(
        store.importFile(write('trop.png', fakeImage(PNG, ASSET_MAX_BYTES + 1, 6))),
      );
      expect(error.code).toBe('INVALID');
      expect(error.message).toContain('25 Mo');
      expect(rows()).toBe(1);
      expect(partials(root)).toEqual([]);
    });
  }, 30_000);

  it('fichier illisible : IO_ERROR, sans chemin dans le message', async () => {
    await withStore(async ({ directory, store }) => {
      const error = await rejection(store.importFile(join(directory, 'absent.png')));
      expect(error.code).toBe('IO_ERROR');
      expect(error.message).not.toContain(directory);
    });
  });

  it('la base refuse une ressource modifiée, un type ou une taille hors limites', async () => {
    await withStore(async ({ database, store, write }) => {
      const image = fakeImage(PNG, 1_000, 7);
      await store.importFile(write('a.png', image));
      const insert = database.prepare(
        'INSERT INTO assets (sha256, size, media_type, created_at) VALUES (?, ?, ?, ?)',
      );

      expect(() =>
        database.prepare('UPDATE assets SET size = 2 WHERE sha256 = ?').run(sha(image)),
      ).toThrow(/RS_IMMUTABLE/u);
      expect(() => insert.run('b'.repeat(64), 10, 'image/gif', NOW)).toThrow(/constraint/u);
      expect(() => insert.run('c'.repeat(64), ASSET_MAX_BYTES + 1, 'image/png', NOW)).toThrow(
        /constraint/u,
      );
      expect(() => insert.run('pas-une-empreinte', 10, 'image/png', NOW)).toThrow(/constraint/u);
    });
  });
});

describe('Copie en deux temps (L04.03a, CA-015.02)', () => {
  it('restes de copies interrompues : jamais enregistrés, effacés au démarrage', async () => {
    await withStore(async ({ root, store, rows }) => {
      mkdirSync(join(root, '.staging'), { recursive: true });
      writeFileSync(join(root, '.staging', 'interrompue.partial'), fakeImage(PNG, 500, 8));

      expect(rows()).toBe(0);
      expect(store.cleanupStaging()).toBe(1);
      expect(partials(root)).toEqual([]);
    });
  });

  it('processus tué pendant la copie, à des moments variés : aucune ressource incomplète enregistrée', async () => {
    await withStore(async ({ directory, root, database, store, write }) => {
      const image = fakeImage(PNG, 12 * 1024 * 1024, 9);
      const source = write('grande.png', image);
      const expected = sha(image);
      const dbPath = join(directory, 'roman-studio.db');

      for (const delayMs of [0, 2, 5, 10, 20, 40, 80, 300]) {
        await killDuringImport(dbPath, root, source, delayMs);

        // Toute ligne désigne un fichier complet et conforme à son empreinte.
        for (const row of database.prepare('SELECT sha256 FROM assets').all()) {
          const stored = readFileSync(store.filePath(String(row['sha256'])));
          expect(sha(stored)).toBe(row['sha256']);
        }

        // Tout fichier rangé est complet : son nom est son empreinte.
        for (const file of storedFiles(root)) {
          expect(sha(readFileSync(file))).toBe(expected);
        }
      }

      store.cleanupStaging();
      expect(partials(root)).toEqual([]);

      // Nouvel essai : réussi, sans doublon.
      const imported = await store.importFile(source);
      expect(imported.sha256).toBe(expected);
      expect(storedFiles(root)).toHaveLength(1);
      expect(Number(database.prepare('SELECT count(*) AS n FROM assets').get()?.['n'])).toBe(1);
    });
  }, 120_000);
});

/** Lance l'import dans un enfant, puis le tue `delayMs` après le début de la copie. */
function killDuringImport(
  path: string,
  root: string,
  source: string,
  delayMs: number,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      ['--experimental-strip-types', '--no-warnings', CHILD, path, root, source],
      { stdio: ['ignore', 'pipe', 'pipe'] },
    );
    let stderr = '';
    child.stderr.on('data', (chunk: Buffer) => (stderr += chunk.toString()));
    child.stdout.on('data', (chunk: Buffer) => {
      if (chunk.toString().includes('pret')) {
        setTimeout(() => child.kill('SIGKILL'), delayMs);
      }
    });
    child.on('error', reject);
    child.on('exit', () => {
      if (stderr !== '') {
        reject(new Error(stderr));
      } else {
        resolve();
      }
    });
  });
}
