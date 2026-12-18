import { createHash } from 'node:crypto';
import {
  copyFileSync,
  createWriteStream,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { finished } from 'node:stream/promises';

import { ZipArchive } from 'archiver';
import { afterEach, describe, expect, it } from 'vitest';
import yauzl from 'yauzl';

import { migrations } from '@roman-studio/database';

import { BackupError } from '../src/errors.ts';
import { NodeFileSystem } from '../src/fileSystem.ts';
import { inventory } from '../src/rotation.ts';
import { checkDatabase, validateArchive } from '../src/validator.ts';
import { fictiveWorkspace, type FictiveWorkspace } from './fixtures/workspace.ts';
import { backupOf } from './helpers.ts';

/**
 * Archive altérée ou dangereuse (L08.03, repris du POC-05) : toute
 * altération est détectée avant qu'une archive soit publiée ou restaurée.
 */

let workspace: FictiveWorkspace;
let scratch: string;

afterEach(() => {
  workspace.dispose();
  rmSync(scratch, { recursive: true, force: true });
});

async function prepared() {
  workspace = await fictiveWorkspace();
  scratch = mkdtempSync(join(tmpdir(), 'rs-poc-l08-archive-'));
  return backupOf(workspace);
}

let attempt = 0;
async function validationCode(archive: string): Promise<string | undefined> {
  attempt += 1;
  return validateArchive(new NodeFileSystem(), archive, {
    migrations,
    scratch: join(scratch, `essai-${String(attempt)}`),
  }).then(
    () => undefined,
    (error: unknown) => (error instanceof BackupError ? error.code : 'autre'),
  );
}

/** Entrées d'une archive, en mémoire. */
async function entriesOf(path: string): Promise<Map<string, Buffer>> {
  const zip = await yauzl.openPromise(path, { lazyEntries: true, autoClose: false });
  const entries = new Map<string, Buffer>();

  try {
    for await (const entry of zip.eachEntry()) {
      const chunks: Buffer[] = [];
      for await (const chunk of await zip.openReadStreamPromise(entry)) {
        chunks.push(chunk as Buffer);
      }
      entries.set(entry.fileName, Buffer.concat(chunks));
    }
  } finally {
    zip.close();
  }

  return entries;
}

/** Réécrit une archive avec des entrées modifiées. */
async function rewrite(path: string, entries: ReadonlyMap<string, Buffer>): Promise<void> {
  const output = createWriteStream(path);
  const archive = new ZipArchive({ zlib: { level: 6 } });
  archive.pipe(output);
  for (const [name, data] of entries) {
    archive.append(data, { name, date: new Date(0) });
  }
  await archive.finalize();
  await finished(output);
}

describe('Archive altérée détectée', () => {
  it('un octet modifié : empreinte et relecture en échec', async () => {
    const result = await prepared();
    const bytes = readFileSync(result.archivePath);
    const middle = Math.floor(bytes.length / 2);
    bytes[middle] = (bytes[middle] ?? 0) ^ 0xff;
    writeFileSync(result.archivePath, bytes);

    const listed = await inventory(new NodeFileSystem(), workspace.destination);
    expect(listed.find((entry) => entry.name === result.name)?.status).toBe('corrupted');
    expect(['INVALID_ARCHIVE', 'INTEGRITY']).toContain(await validationCode(result.archivePath));
  });

  it('archive tronquée', async () => {
    const result = await prepared();
    const bytes = readFileSync(result.archivePath);
    writeFileSync(result.archivePath, bytes.subarray(0, bytes.length - 200));
    expect(await validationCode(result.archivePath)).toBe('INVALID_ARCHIVE');
  });

  it('image retirée de l’archive, empreintes recalculées : le manifeste ne concorde plus', async () => {
    const result = await prepared();
    const entries = await entriesOf(result.archivePath);
    const image = workspace.files.images[0] ?? '';
    entries.delete(`ressources/${image.slice(0, 2)}/${image}`);
    const checksums = JSON.parse(entries.get('checksums.json')?.toString() ?? '{}') as {
      files: { path: string }[];
    };
    checksums.files = checksums.files.filter((file) => !file.path.includes(image));
    entries.set('checksums.json', Buffer.from(JSON.stringify(checksums)));
    const copy = join(scratch, 'modifiee.rsbackup');
    await rewrite(copy, entries);
    // Manifeste et empreintes ne concordent plus.
    expect(await validationCode(copy)).toBe('INVALID_MANIFEST');
  });

  it('image au contenu changé, empreintes recalculées : différente de son nom', async () => {
    const result = await prepared();
    const entries = await entriesOf(result.archivePath);
    const image = workspace.files.images[0] ?? '';
    const name = `ressources/${image.slice(0, 2)}/${image}`;
    const altered = Buffer.from(entries.get(name) ?? Buffer.alloc(0));
    altered[altered.length - 1] = (altered.at(-1) ?? 0) ^ 0xff;
    entries.set(name, altered);
    const checksums = JSON.parse(entries.get('checksums.json')?.toString() ?? '{}') as {
      files: { path: string; sha256: string }[];
    };
    for (const file of checksums.files) {
      if (file.path === name) {
        file.sha256 = createHash('sha256').update(altered).digest('hex');
      }
    }
    entries.set('checksums.json', Buffer.from(JSON.stringify(checksums)));
    const copy = join(scratch, 'image-changee.rsbackup');
    await rewrite(copy, entries);
    expect(await validationCode(copy)).toBe('INTEGRITY');
  });

  it('fichier non déclaré ajouté', async () => {
    const result = await prepared();
    const entries = await entriesOf(result.archivePath);
    entries.set(`sources/${'a'.repeat(64)}.docx`, Buffer.from('intrus'));
    const copy = join(scratch, 'intrus.rsbackup');
    await rewrite(copy, entries);
    expect(await validationCode(copy)).toBe('INVALID_ARCHIVE');
  });

  it('chemin dangereux dans l’archive : refusé avant toute écriture', async () => {
    const result = await prepared();
    for (const name of ['../hors-espace.txt', 'database/roman-studio.db-wal', 'ressources/ab/x']) {
      const entries = await entriesOf(result.archivePath);
      entries.set(name, Buffer.from('intrus'));
      const copy = join(scratch, `dangereuse-${String(name.length)}.rsbackup`);
      await rewrite(copy, entries);
      expect(await validationCode(copy)).toBe('UNSAFE_ARCHIVE');
    }
  });

  it('manifeste d’une version de format inconnue', async () => {
    const result = await prepared();
    const entries = await entriesOf(result.archivePath);
    const manifest = JSON.parse(entries.get('manifest.json')?.toString() ?? '{}') as object;
    entries.set('manifest.json', Buffer.from(JSON.stringify({ ...manifest, formatVersion: 2 })));
    const copy = join(scratch, 'format.rsbackup');
    await rewrite(copy, entries);
    expect(await validationCode(copy)).toBe('INCOMPATIBLE');
  });
});

describe('Contrôle de la base copiée', () => {
  async function copiedDatabase() {
    await prepared();
    const entries = await entriesOf(
      join(
        workspace.destination,
        (await inventory(new NodeFileSystem(), workspace.destination))[0]?.name ?? '',
      ),
    );
    const path = join(scratch, 'base.db');
    writeFileSync(path, entries.get('database/roman-studio.db') ?? Buffer.alloc(0));
    const image = workspace.files.images;
    const files = {
      assets: new Map(image.map((sha256) => [sha256, 2048])),
      sources: new Set([workspace.files.source]),
    };
    return { path, files };
  }

  it('base conforme : version du schéma rendue', async () => {
    const { path, files } = await copiedDatabase();
    expect(checkDatabase(path, files, migrations)).toBe(14);
  });

  it('migration d’une version inconnue de l’application', async () => {
    const { path, files } = await copiedDatabase();
    const database = new DatabaseSync(path);
    database.exec("UPDATE schema_migrations SET checksum = 'falsifiee' WHERE version = 3");
    database.close();
    expect(() => checkDatabase(path, files, migrations)).toThrow(
      expect.objectContaining({ code: 'INCOMPATIBLE' }),
    );
    expect(() => checkDatabase(path, files, migrations.slice(0, 13))).toThrow(
      expect.objectContaining({ code: 'INCOMPATIBLE' }),
    );
  });

  it('clé étrangère rompue', async () => {
    const { path, files } = await copiedDatabase();
    const database = new DatabaseSync(path);
    database.exec('PRAGMA foreign_keys = OFF');
    database.exec('DELETE FROM asset_links');
    database.exec(
      "INSERT INTO asset_links SELECT 'inconnu', p.id, a.sha256, a.created_at FROM assets AS a, projects AS p LIMIT 1",
    );
    database.close();
    expect(() => checkDatabase(path, files, migrations)).toThrow(
      expect.objectContaining({ code: 'INTEGRITY' }),
    );
  });

  it('image ou document cité absent, ou fichier en trop', async () => {
    const { path, files } = await copiedDatabase();
    const [first] = workspace.files.images;
    const missingImage = { ...files, assets: new Map([[first ?? '', 2048]]) };
    const missingSource = { ...files, sources: new Set<string>() };
    const extra = { ...files, sources: new Set([workspace.files.source, 'b'.repeat(64)]) };

    for (const variant of [missingImage, missingSource, extra]) {
      expect(() => checkDatabase(path, variant, migrations)).toThrow(
        expect.objectContaining({ code: 'INTEGRITY' }),
      );
    }
  });

  it('base abîmée', async () => {
    const { path, files } = await copiedDatabase();
    const bytes = readFileSync(path);
    bytes.fill(0x41, 4096, 8192);
    const broken = join(scratch, 'abimee.db');
    writeFileSync(broken, bytes);
    copyFileSync(broken, path);
    expect(() => checkDatabase(path, files, migrations)).toThrow(
      expect.objectContaining({ code: 'INTEGRITY' }),
    );
  });
});
