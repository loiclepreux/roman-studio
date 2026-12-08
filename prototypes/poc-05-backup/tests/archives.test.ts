/**
 * CORPUS-009 (ARC-001 à 020) et CORPUS-010 (MAN-001 à 020).
 * CRIT-016 à CRIT-030 : 40/40 archives invalides rejetées, avant toute
 * modification de l'espace actif, sans fichier temporaire résiduel.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { generateWorkspace } from '../fixtures/generators/workspaceCorpus.ts';
import { createBackup } from '../src/backupService.ts';
import { isBackupError } from '../src/errors.ts';
import { NodeFileSystem } from '../src/fileSystem.ts';
import { restoreBackup } from '../src/restoreService.ts';
import { fingerprint, listFiles, readZip, resign, TEST_LIMITS, toZip } from './helpers.ts';
import { buildZip } from './zipBuilder.ts';

const fs = new NodeFileSystem();
let root = '';
let active = '';
let runtime = '';
let archiveBytes = Buffer.alloc(0);
let entries = new Map<string, Buffer>();
let assetName = '';
let activeBefore: ReturnType<typeof fingerprint>;

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), 'rs-poc05-arc-'));
  active = join(root, 'active');
  runtime = join(root, 'runtime');
  await fs.mkdir(join(root, 'backups'));
  await fs.mkdir(runtime);
  await generateWorkspace(fs, active, 'minimal', { assetScale: 0.2 });

  const backup = await createBackup({
    fs,
    workspace: active,
    destination: join(root, 'backups'),
    runtime,
    allowedRoots: [root],
    limits: TEST_LIMITS,
  });

  const { readFileSync } = await import('node:fs');
  archiveBytes = readFileSync(backup.archivePath);
  entries = await readZip(backup.archivePath);
  assetName = [...entries.keys()].find((name) => name.startsWith('assets/')) ?? '';
  activeBefore = fingerprint(active);
}, 60000);

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

let counter = 0;

/** Restaure une archive de test ; l'espace actif ne doit jamais changer. */
async function attempt(bytes: Buffer): Promise<unknown> {
  counter += 1;
  const path = join(root, `variant-${String(counter)}.rsbackup`);
  writeFileSync(path, bytes);

  try {
    await restoreBackup({
      fs,
      archive: path,
      workspace: active,
      runtime,
      allowedRoots: [root],
      limits: TEST_LIMITS,
    });
    return null;
  } catch (error) {
    return error;
  } finally {
    rmSync(path, { force: true });
  }
}

async function expectRejected(bytes: Buffer): Promise<void> {
  const error = await attempt(bytes);

  expect(isBackupError(error), `rejet attendu, obtenu : ${String(error)}`).toBe(true);
  expect(fingerprint(active)).toEqual(activeBefore);
  expect(listFiles(join(runtime, 'staging'))).toEqual([]);
  expect(listFiles(join(runtime, 'operations'))).toEqual([]);
}

function modified(name: string, change: (data: Buffer) => Buffer): Map<string, Buffer> {
  const copy = new Map(entries);
  copy.set(name, change(Buffer.from(copy.get(name) ?? Buffer.alloc(0))));
  return copy;
}

function without(...names: string[]): Map<string, Buffer> {
  const copy = new Map(entries);
  for (const name of names) {
    copy.delete(name);
  }
  return copy;
}

function json(name: string, change: (value: Record<string, unknown>) => void): Map<string, Buffer> {
  return modified(name, (data) => {
    const value = JSON.parse(data.toString('utf8')) as Record<string, unknown>;
    change(value);
    return Buffer.from(JSON.stringify(value, null, 2));
  });
}

type Manifest = Record<string, unknown> & {
  files: { path: string; size: unknown; role: string }[];
  database: Record<string, unknown>;
  integrity: Record<string, unknown>;
};

const manifest = (change: (value: Manifest) => void): Map<string, Buffer> =>
  json('manifest.json', (value) => change(value as Manifest));

test('Archive de référence acceptée', async () => {
  expect(await attempt(archiveBytes)).toBeNull();
  expect(fingerprint(active)).toEqual(activeBefore);
});

test('Témoins : archive reconstruite sans défaut acceptée (le constructeur est neutre)', async () => {
  expect(await attempt(toZip(entries))).toBeNull();
  expect(await attempt(toZip(resign(entries)))).toBeNull();
  expect(await attempt(toZip(entries, { method: 0 }))).toBeNull();
  expect(fingerprint(active)).toEqual(activeBefore);
});

describe('CORPUS-009 — archives corrompues (20)', () => {
  const variants: [string, () => Buffer][] = [
    ['ARC-001 archive vide', () => Buffer.alloc(0)],
    [
      'ARC-002 tronquée à 1 %',
      () => archiveBytes.subarray(0, Math.floor(archiveBytes.length * 0.01)),
    ],
    [
      'ARC-003 tronquée à 25 %',
      () => archiveBytes.subarray(0, Math.floor(archiveBytes.length * 0.25)),
    ],
    [
      'ARC-004 tronquée à 50 %',
      () => archiveBytes.subarray(0, Math.floor(archiveBytes.length * 0.5)),
    ],
    [
      'ARC-005 tronquée à 75 %',
      () => archiveBytes.subarray(0, Math.floor(archiveBytes.length * 0.75)),
    ],
    [
      'ARC-006 tronquée à 99 %',
      () => archiveBytes.subarray(0, Math.floor(archiveBytes.length * 0.99)),
    ],
    [
      'ARC-007 en-tête ZIP invalide',
      () => {
        const copy = Buffer.from(archiveBytes);
        copy.write('XXXX', 0, 'latin1');
        return copy;
      },
    ],
    [
      'ARC-008 répertoire central corrompu',
      () => {
        const copy = Buffer.from(archiveBytes);
        const offset = copy.indexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
        copy.fill(0xff, offset, offset + 40);
        return copy;
      },
    ],
    [
      'ARC-009 données compressées altérées',
      () =>
        toZip(entries, {
          only: assetName,
          rawCompressed: Buffer.from('donnees compressees invalides'),
        }),
    ],
    ['ARC-010 CRC incorrect', () => toZip(entries, { only: assetName, crc: 0x12345678 })],
    ['ARC-011 base SQLite absente', () => toZip(resign(without('database/roman-studio.sqlite')))],
    [
      'ARC-012 base SQLite corrompue',
      () =>
        toZip(
          resign(
            modified('database/roman-studio.sqlite', (data) => {
              data.fill(0x41, 4096, 8192);
              return data;
            }),
          ),
        ),
    ],
    ['ARC-013 ressource manquante', () => toZip(resign(without(assetName), { manifest: false }))],
    [
      'ARC-014 ressource altérée',
      () =>
        toZip(
          modified(assetName, (data) => {
            data[10] = (data[10] ?? 0) ^ 0xff;
            return data;
          }),
        ),
    ],
    [
      'ARC-015 empreinte SHA-256 incorrecte',
      () =>
        toZip(
          json('checksums.json', (value) => {
            const files = value['files'] as { path: string; sha256: string }[];
            const file = files.find((item) => item.path === assetName);
            if (file) {
              file.sha256 = '0'.repeat(64);
            }
          }),
        ),
    ],
    ['ARC-016 manifeste absent', () => toZip(resign(without('manifest.json')))],
    ['ARC-017 fichier d’empreintes absent', () => toZip(without('checksums.json'))],
    [
      'ARC-018 taille déclarée incorrecte',
      () =>
        toZip(
          resign(
            manifest((value) => {
              const file = value.files.find((item) => item.path === assetName);
              if (file) {
                file.size = Number(file.size) + 1;
              }
            }),
            { manifest: false },
          ),
        ),
    ],
    [
      'ARC-019 données supplémentaires non déclarées',
      () => toZip(new Map([...entries, ['assets/images/intrus.png', Buffer.from('intrus')]])),
    ],
    [
      'ARC-020 base valide, ressource référencée absente',
      () =>
        toZip(
          resign(
            new Map(
              [
                ...manifest((value) => {
                  value.files = value.files.filter((item) => item.path !== assetName);
                }),
              ].filter(([name]) => name !== assetName),
            ),
          ),
        ),
    ],
  ];

  test.each(variants)('%s : rejet', async (_label, build) => {
    await expectRejected(build());
  });
});

describe('CORPUS-010 — manifestes invalides (20)', () => {
  const variants: [string, () => Map<string, Buffer>, { manifest?: boolean }?][] = [
    ['MAN-001 JSON invalide', () => modified('manifest.json', () => Buffer.from('{"format":'))],
    ['MAN-002 manifeste vide', () => modified('manifest.json', () => Buffer.alloc(0))],
    ['MAN-003 format inconnu', () => manifest((value) => (value['format'] = 'zip'))],
    ['MAN-004 version de format absente', () => manifest((value) => delete value['formatVersion'])],
    [
      'MAN-005 version de format incompatible',
      () => manifest((value) => (value['formatVersion'] = 2)),
    ],
    ['MAN-006 identifiant absent', () => manifest((value) => delete value['backupId'])],
    [
      'MAN-007 identifiant invalide',
      () => manifest((value) => (value['backupId'] = 'sauvegarde-1')),
    ],
    [
      'MAN-008 date invalide',
      () => manifest((value) => (value['createdAt'] = '2026-13-45T99:99:99.000Z')),
    ],
    ['MAN-009 type inconnu', () => manifest((value) => (value['type'] = 'incremental'))],
    [
      'MAN-010 schéma SQLite absent',
      () => manifest((value) => delete value.database['schemaVersion']),
    ],
    [
      'MAN-011 schéma SQLite incompatible',
      () => manifest((value) => (value.database['schemaVersion'] = 4)),
    ],
    [
      'MAN-012 liste de fichiers invalide',
      () => manifest((value) => ((value as Record<string, unknown>)['files'] = 'tous')),
    ],
    [
      'MAN-013 empreinte mal formée',
      () =>
        json('checksums.json', (value) => {
          const files = value['files'] as { sha256: string }[];
          const file = files[0];
          if (file) {
            file.sha256 = 'pas-une-empreinte';
          }
        }),
      { manifest: false },
    ],
    [
      'MAN-014 taille négative',
      () => manifest((value) => (value.files[0] ? (value.files[0].size = -1) : undefined)),
      { manifest: false },
    ],
    [
      'MAN-015 taille de type incorrect',
      () => manifest((value) => (value.files[0] ? (value.files[0].size = '12') : undefined)),
      { manifest: false },
    ],
    [
      'MAN-016 algorithme inconnu',
      () => manifest((value) => (value.integrity['algorithm'] = 'md5')),
    ],
    [
      'MAN-017 propriété obligatoire absente',
      () => manifest((value) => delete value['application']),
    ],
    [
      'MAN-018 référence dupliquée',
      () =>
        manifest((value) => (value.files[0] ? value.files.push({ ...value.files[0] }) : undefined)),
    ],
    ['MAN-019 périmètre incompatible', () => manifest((value) => (value['scope'] = 'project'))],
    [
      'MAN-020 incohérence manifeste / archive',
      () =>
        manifest((value) =>
          value.files.push({ path: 'assets/images/fantome.png', size: 3, role: 'asset' }),
        ),
      { manifest: false },
    ],
  ];

  test.each(variants)('%s : rejet', async (_label, build, options) => {
    const variant = build();
    // MAN-013 : l'empreinte mal formée doit être conservée telle quelle.
    const signed = _label.startsWith('MAN-013') ? variant : resign(variant, options ?? {});
    await expectRejected(toZip(signed));
  });
});

test('Une archive ZIP valide mais étrangère au format est rejetée', async () => {
  await expectRejected(buildZip([{ name: 'readme.txt', data: Buffer.from('bonjour') }]));
});
