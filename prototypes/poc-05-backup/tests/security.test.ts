/**
 * CORPUS-011 — Archives dangereuses (SEC-001 à SEC-025), CRIT-113 à CRIT-138.
 * Chaque archive est bloquée AVANT toute écriture hors de l'espace isolé ;
 * aucun fichier n'est créé hors des répertoires autorisés.
 */
import { mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { generateWorkspace } from '../fixtures/generators/workspaceCorpus.ts';
import { createBackup } from '../src/backupService.ts';
import { DEFAULT_LIMITS } from '../src/config.ts';
import { isBackupError } from '../src/errors.ts';
import { NodeFileSystem } from '../src/fileSystem.ts';
import { restoreBackup } from '../src/restoreService.ts';
import { entryNameViolation } from '../src/security/pathPolicy.ts';
import { fingerprint, listFiles, readZip, resign, TEST_LIMITS, toZip } from './helpers.ts';
import { buildZip, type RawEntry } from './zipBuilder.ts';

const fs = new NodeFileSystem();
let root = '';
let outside = '';
let active = '';
let runtime = '';
let entries = new Map<string, Buffer>();
let archivePath = '';
let activeBefore: ReturnType<typeof fingerprint>;

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), 'rs-poc05-sec-'));
  outside = mkdtempSync(join(tmpdir(), 'rs-poc05-outside-'));
  active = join(root, 'active');
  runtime = join(root, 'runtime');
  await fs.mkdir(join(root, 'backups'));
  await fs.mkdir(runtime);
  await generateWorkspace(fs, active, 'minimal', { assetScale: 0.05 });
  const backup = await createBackup({
    fs,
    workspace: active,
    destination: join(root, 'backups'),
    runtime,
    allowedRoots: [root],
    limits: TEST_LIMITS,
  });
  archivePath = backup.archivePath;
  entries = await readZip(archivePath);
  activeBefore = fingerprint(active);
}, 60000);

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
  rmSync(outside, { recursive: true, force: true });
});

let counter = 0;

async function attempt(bytes: Buffer, workspace = active): Promise<unknown> {
  counter += 1;
  const path = join(root, `danger-${String(counter)}.rsbackup`);
  writeFileSync(path, bytes);

  try {
    await restoreBackup({
      fs,
      archive: path,
      workspace,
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

async function expectBlocked(bytes: Buffer): Promise<void> {
  const error = await attempt(bytes);

  expect(isBackupError(error), `blocage attendu, obtenu : ${String(error)}`).toBe(true);
  // Bloquée par la politique de sécurité ou par la lecture contrôlée, pas par hasard.
  expect(['UNSAFE_ARCHIVE', 'INVALID_ARCHIVE']).toContain((error as { code: string }).code);
  expect(fingerprint(active)).toEqual(activeBefore);
  expect(listFiles(outside)).toEqual([]);
  expect(listFiles(join(runtime, 'staging'))).toEqual([]);
}

/** Archive valide à laquelle on ajoute une entrée dangereuse. */
function withEntry(entry: RawEntry): Buffer {
  return buildZip([...[...entries.entries()].map(([name, data]) => ({ name, data })), entry]);
}

const payload = Buffer.from('contenu fictif');
const bomb = Buffer.alloc(8 * 1024 * 1024, 0x61);

const VARIANTS: [string, () => Buffer][] = [
  [
    'SEC-001 traversée de répertoires',
    () => withEntry({ name: 'assets/../../evil.txt', data: payload }),
  ],
  [
    'SEC-002 chemin absolu Windows',
    () => withEntry({ name: 'C:\\Windows\\evil.dll', data: payload }),
  ],
  ['SEC-003 chemin absolu Unix', () => withEntry({ name: '/tmp/evil.txt', data: payload })],
  [
    'SEC-004 chemin réseau UNC',
    () => withEntry({ name: '\\\\serveur\\partage\\evil.txt', data: payload }),
  ],
  ['SEC-005 lettre de lecteur', () => withEntry({ name: 'D:assets/evil.txt', data: payload })],
  [
    'SEC-006 séparateurs mixtes',
    () => withEntry({ name: 'assets\\..\\..\\evil.txt', data: payload }),
  ],
  [
    'SEC-007 lien symbolique',
    () =>
      withEntry({
        name: 'assets/images/lien',
        data: Buffer.from('/etc/passwd'),
        unixMode: 0o120777,
        method: 0,
      }),
  ],
  // SEC-008 (jonction) : contrôle de destination, voir plus bas.
  [
    'SEC-009 collision de casse',
    () =>
      withEntry({
        name:
          [...entries.keys()].find((name) => name.startsWith('assets/'))?.toUpperCase() ??
          'ASSETS/X',
        data: payload,
      }),
  ],
  ['SEC-010 nom dupliqué', () => withEntry({ name: 'manifest.json', data: payload })],
  [
    'SEC-011 nom réservé Windows',
    () => withEntry({ name: 'assets/images/CON.png', data: payload }),
  ],
  [
    'SEC-012 caractères interdits',
    () => withEntry({ name: 'assets/images/a<b>|?.png', data: payload }),
  ],
  [
    'SEC-013 flux alternatif NTFS',
    () => withEntry({ name: 'assets/images/a.png:secret', data: payload }),
  ],
  [
    'SEC-014 chemin trop long',
    () => withEntry({ name: `assets/${'x'.repeat(240)}.png`, data: payload }),
  ],
  [
    'SEC-015 profondeur excessive',
    () => withEntry({ name: `assets/${'d/'.repeat(20)}f.png`, data: payload }),
  ],
  [
    'SEC-016 collision fichier / répertoire',
    () => {
      const asset =
        [...entries.keys()].find((name) => name.startsWith('assets/')) ?? 'assets/images/a.png';
      return withEntry({ name: `${asset}/dedans.png`, data: payload });
    },
  ],
  [
    'SEC-017 nombre excessif de fichiers',
    () =>
      buildZip([
        ...[...entries.entries()].map(([name, data]) => ({ name, data })),
        ...Array.from({ length: TEST_LIMITS.maxEntries }, (_, index) => ({
          name: `assets/documents/f${String(index)}.txt`,
          data: Buffer.from('x'),
          method: 0,
        })),
      ]),
  ],
  [
    'SEC-018 taille individuelle excessive',
    () =>
      withEntry({
        name: 'assets/images/geant.png',
        data: payload,
        declaredSize: TEST_LIMITS.maxEntryBytes + 1,
        crc: 0,
      }),
  ],
  [
    'SEC-019 taille totale excessive',
    () =>
      buildZip([
        ...[...entries.entries()].map(([name, data]) => ({ name, data })),
        ...Array.from({ length: 5 }, (_, index) => ({
          name: `assets/images/gros${String(index)}.png`,
          data: payload,
          declaredSize: TEST_LIMITS.maxEntryBytes - 1,
          crc: 0,
        })),
      ]),
  ],
  [
    'SEC-020 taux de compression anormal (bombe)',
    () => withEntry({ name: 'assets/documents/bombe.txt', data: bomb }),
  ],
  [
    'SEC-021 taille réelle supérieure à la taille déclarée',
    () =>
      withEntry({
        name: 'assets/documents/menteur.txt',
        data: Buffer.alloc(4096, 0x62),
        declaredSize: 10,
      }),
  ],
  [
    'SEC-022 méthode de compression non supportée',
    () => withEntry({ name: 'assets/images/lzma.png', data: payload, method: 14 }),
  ],
  [
    'SEC-023 archive chiffrée',
    () => withEntry({ name: 'assets/images/secret.png', data: payload, flags: 0x1 }),
  ],
  [
    'SEC-024 écrasement d’un fichier protégé (journal WAL)',
    () => toZip(resign(new Map([...entries, ['database/roman-studio.sqlite-wal', payload]]))),
  ],
];

describe('CORPUS-011 — archives dangereuses', () => {
  test.each(VARIANTS)('%s : bloquée', async (_label, build) => {
    await expectBlocked(build());
  });

  test('SEC-008 — jonction ou lien dans la destination vers l’extérieur', async () => {
    const link = join(root, 'lien-vers-dehors');
    symlinkSync(outside, link, process.platform === 'win32' ? 'junction' : 'dir');

    const { readFileSync } = await import('node:fs');
    const error = await attempt(readFileSync(archivePath), join(link, 'espace'));

    expect(isBackupError(error, 'DESTINATION_FORBIDDEN')).toBe(true);
    expect(listFiles(outside)).toEqual([]);
  });

  test('SEC-025 — destination extérieure à l’espace autorisé', async () => {
    const { readFileSync } = await import('node:fs');
    const error = await attempt(readFileSync(archivePath), join(outside, 'espace'));

    expect(isBackupError(error, 'DESTINATION_FORBIDDEN')).toBe(true);
    expect(listFiles(outside)).toEqual([]);
  });

  test('CRIT-138 — 25/25 situations dangereuses couvertes', () => {
    expect(VARIANTS.length + 2).toBe(25);
  });
});

describe('Politique de noms', () => {
  test.each([
    'manifest.json',
    'checksums.json',
    'database/roman-studio.sqlite',
    'assets/images/0b5c-é.png',
    'metadata/project.json',
  ])('nom sûr accepté : %s', (name) => {
    expect(entryNameViolation(name, DEFAULT_LIMITS)).toBeNull();
  });

  test.each([
    '',
    'a/./b',
    'assets//x',
    'assets/x ',
    'assets/x.',
    'LPT1',
    'assets/aux.txt',
    'autre/x',
  ])('nom refusé : « %s »', (name) => {
    expect(entryNameViolation(name, DEFAULT_LIMITS)).not.toBeNull();
  });
});
