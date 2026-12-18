import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { NodeFileSystem } from '../src/fileSystem.ts';
import {
  archiveName,
  inventory,
  parseArchiveDate,
  periodKey,
  rotateBackups,
  selectKept,
  type InventoryItem,
} from '../src/rotation.ts';
import { fictiveWorkspace } from './fixtures/workspace.ts';
import { backupOf, published } from './helpers.ts';

/**
 * Rotation des sauvegardes (L08.03 ; CA-073.02) : 7 quotidiennes,
 * 4 hebdomadaires, 6 mensuelles ; la plus récente et les archives .keep
 * toujours gardées ; une archive altérée n'est ni comptée ni supprimée.
 */

const POLICY = { daily: 7, weekly: 4, monthly: 6 };
const directories: string[] = [];

afterEach(() => {
  for (const directory of directories.splice(0)) {
    rmSync(directory, { recursive: true, force: true });
  }
});

/** Date locale à midi (indépendante du fuseau de la machine d'essai). */
const noon = (year: number, month: number, day: number) => new Date(year, month - 1, day, 12);

const item = (date: Date, extra: Partial<InventoryItem> = {}): InventoryItem => ({
  name: archiveName(date, `${String(date.getTime()).padStart(8, '0').slice(-8)}`),
  status: 'valid',
  date,
  protected: false,
  ...extra,
});

/** Une sauvegarde par jour, à midi, du plus récent au plus ancien. */
function everyDay(until: Date, days: number): InventoryItem[] {
  return Array.from({ length: days }, (_, index) =>
    item(new Date(until.getFullYear(), until.getMonth(), until.getDate() - index, 12)),
  );
}

const day = (value: Date | null) => (value === null ? '' : periodKey(value, 'day'));

describe('CA-073.02 — règle de rotation', () => {
  it('une sauvegarde par jour pendant 400 jours : 14 gardées, les plus anciennes supprimées', () => {
    const items = everyDay(noon(2026, 12, 17), 400);
    const kept = selectKept(items, POLICY);
    const keptDays = items.filter((entry) => kept.has(entry.name)).map((entry) => day(entry.date));

    expect(keptDays).toEqual([
      // 7 quotidiennes
      '2026-12-17',
      '2026-12-16',
      '2026-12-15',
      '2026-12-14',
      '2026-12-13',
      '2026-12-12',
      '2026-12-11',
      // hebdomadaires (semaines ISO 49 et 48 ; 51 et 50 déjà gardées)
      '2026-12-06',
      // mensuelles (novembre à juillet ; décembre déjà gardé)
      '2026-11-30',
      '2026-11-29',
      '2026-10-31',
      '2026-09-30',
      '2026-08-31',
      '2026-07-31',
    ]);
    expect(kept.size).toBe(14);
  });

  it('plusieurs sauvegardes le même jour : seule la plus récente du jour compte', () => {
    const items = [
      item(new Date(2026, 11, 17, 18)),
      item(new Date(2026, 11, 17, 9)),
      item(new Date(2026, 11, 16, 20)),
      item(new Date(2026, 11, 16, 8)),
    ];
    const kept = selectKept(items, POLICY);
    expect(items.map((entry) => kept.has(entry.name))).toEqual([true, false, true, false]);
  });

  it('la plus récente et les archives .keep sont toujours gardées, même sans règle', () => {
    const items = everyDay(noon(2026, 12, 17), 30).map((entry, index) =>
      index === 20 ? { ...entry, protected: true } : entry,
    );
    const kept = selectKept(items, { daily: 0, weekly: 0, monthly: 0 });
    expect([...kept].sort()).toEqual([items[0]?.name, items[20]?.name].sort());
  });

  it('une archive altérée ne prend la place d’aucune archive valide', () => {
    const items = everyDay(noon(2026, 12, 17), 10).map((entry, index) =>
      index === 0 ? { ...entry, status: 'corrupted' as const } : entry,
    );
    const kept = selectKept(items, { daily: 2, weekly: 0, monthly: 0 });
    expect([...kept].sort()).toEqual([items[1]?.name, items[2]?.name].sort());
  });

  it('nom d’archive : date et heure locales, relues à l’identique', () => {
    const date = new Date(2026, 11, 18, 11, 50, 7);
    const name = archiveName(date, '0a1b2c3d-0000-4000-8000-000000000000');
    expect(name).toBe('roman-studio-20261218-115007-0a1b2c3d.rsbackup');
    expect(parseArchiveDate(name)?.getTime()).toBe(date.getTime());
    expect(parseArchiveDate('roman-studio-20260231-120000-0a1b2c3d.rsbackup')).toBeNull();
    expect(parseArchiveDate('roman-studio-20261218-120000-0a1b2c3d.rsbackup.partial')).toBeNull();
    expect(parseArchiveDate('notes.rsbackup')).toBeNull();
  });
});

describe('CA-073.02 — rotation sur disque', () => {
  /** Dossier de sauvegardes fictif : petites archives avec leur empreinte. */
  function folder(items: readonly InventoryItem[]) {
    const directory = mkdtempSync(join(tmpdir(), 'rs-poc-l08-rotation-'));
    directories.push(directory);

    for (const entry of items) {
      const content = Buffer.from(`archive fictive ${entry.name}`);
      writeFileSync(join(directory, entry.name), content);
      writeFileSync(
        join(directory, `${entry.name}.sha256`),
        `${createHash('sha256').update(content).digest('hex')}  ${entry.name}\n`,
      );
    }

    return directory;
  }

  it('au-delà de la limite, les plus anciennes sont supprimées selon la règle', async () => {
    const items = everyDay(noon(2026, 12, 17), 60);
    const directory = folder(items);
    const kept = selectKept(items, POLICY);

    const result = await rotateBackups(new NodeFileSystem(), directory, POLICY);

    expect(result.deleted.sort()).toEqual(
      items
        .filter((entry) => !kept.has(entry.name))
        .map((entry) => entry.name)
        .sort(),
    );
    expect(published(directory).sort()).toEqual([...kept].sort());
    // Ni archive sans empreinte, ni empreinte sans archive.
    expect(readdirSync(directory)).toHaveLength(kept.size * 2);
  });

  it('archives altérées, provisoires, sans empreinte ou étrangères : jamais supprimées', async () => {
    const items = everyDay(noon(2026, 12, 17), 20);
    const directory = folder(items);
    const corrupted = items[15]?.name ?? '';
    writeFileSync(join(directory, corrupted), 'archive abîmée');
    const keep = items[18]?.name ?? '';
    writeFileSync(join(directory, `${keep}.keep`), '');
    const extras = [
      'roman-studio-20261101-120000-aaaaaaaa.rsbackup.partial',
      'roman-studio-20261102-120000-bbbbbbbb.rsbackup',
      'notes-de-l-auteur.txt',
    ];
    for (const extra of extras) {
      writeFileSync(join(directory, extra), 'fictif');
    }

    const listed = await inventory(new NodeFileSystem(), directory);
    expect(listed.find((entry) => entry.name === corrupted)?.status).toBe('corrupted');

    const result = await rotateBackups(new NodeFileSystem(), directory, {
      daily: 3,
      weekly: 0,
      monthly: 0,
    });
    const remaining = readdirSync(directory);

    expect(result.deleted).not.toContain(corrupted);
    expect(result.deleted).not.toContain(keep);
    expect(remaining).toEqual(expect.arrayContaining([corrupted, keep, ...extras]));
    expect(published(directory).sort()).toEqual(
      [items[0]?.name, items[1]?.name, items[2]?.name, corrupted, keep].sort(),
    );
  });

  it('à la même seconde, celle qui vient d’être publiée compte comme la plus récente', async () => {
    const date = noon(2026, 12, 17);
    const older = { ...item(date), name: archiveName(date, 'ffffffff') };
    const newer = { ...item(date), name: archiveName(date, '00000000') };
    const directory = folder([older, newer]);

    const result = await rotateBackups(new NodeFileSystem(), directory, POLICY, {
      protect: [newer.name],
    });

    expect(result.deleted).toEqual([older.name]);
    expect(published(directory)).toEqual([newer.name]);
  });

  it('après une vraie sauvegarde : la règle s’applique, la nouvelle est gardée', async () => {
    const workspace = await fictiveWorkspace();

    try {
      await backupOf(workspace, { retention: null });
      await backupOf(workspace, { retention: null });
      const last = await backupOf(workspace, { retention: { daily: 1, weekly: 0, monthly: 0 } });

      expect(last.deleted).toHaveLength(2);
      expect(published(workspace.destination)).toEqual([last.name]);
    } finally {
      workspace.dispose();
    }
  });
});
