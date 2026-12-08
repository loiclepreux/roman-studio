/**
 * CORPUS-015 — Rotation GFS (7 quotidiennes, 4 hebdomadaires, 6 mensuelles),
 * CRIT-057 à CRIT-066 : 60 archives valides, 10 partielles, 10 corrompues,
 * 10 étrangères ; oracle indépendant ; protection `.keep` ; rien de non
 * valide n'est supprimé.
 */
import { createHash, randomBytes } from 'node:crypto';
import { readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, test } from 'vitest';

import { archiveName } from '../src/backupService.ts';
import {
  DEFAULT_RETENTION,
  inventory,
  rotateBackups,
  type RetentionPolicy,
} from '../src/retention.ts';
import { withSandbox } from './helpers.ts';

const DAY = 86_400_000;
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);

interface Planted {
  valid: { name: string; date: Date }[];
  protectedNames: string[];
  others: string[];
}

function sha(data: Buffer): string {
  return createHash('sha256').update(data).digest('hex');
}

function writeArchive(
  directory: string,
  name: string,
  options: { corrupt?: boolean; sidecar?: boolean } = {},
): void {
  const data = randomBytes(512);
  writeFileSync(join(directory, name), data);

  if (options.sidecar !== false) {
    const digest = options.corrupt ? sha(Buffer.from('autre contenu')) : sha(data);
    writeFileSync(join(directory, `${name}.sha256`), `${digest}  ${name}\n`);
  }
}

function idFor(index: number): string {
  return `${index.toString(16).padStart(8, '0')}-0000-4000-8000-000000000000`;
}

/** Corpus déterministe : 60 valides sur ~9 mois, dont des doublons de jour et de seconde. */
function plant(directory: string): Planted {
  const valid: Planted['valid'] = [];
  const offsets: number[] = [];

  // 20 jours consécutifs, puis une archive tous les 4 jours.
  for (let day = 0; day < 20; day += 1) {
    offsets.push(day * DAY);
  }
  for (let index = 0; offsets.length < 54; index += 1) {
    offsets.push((20 + index * 4) * DAY);
  }
  // Même jour (heures différentes) et même seconde (identifiants différents).
  offsets.push(2 * 3_600_000, 5 * 3_600_000, 3 * DAY + 60_000, 0, 0, 7 * DAY);

  offsets.forEach((offset, index) => {
    const date = new Date(NOW - offset);
    const name = archiveName(date, idFor(index));
    writeArchive(directory, name);
    valid.push({ name, date: new Date(Math.floor(date.getTime() / 1000) * 1000) });
  });

  // Deux anciennes archives protégées par `.keep`.
  const protectedNames = valid
    .slice()
    .sort((left, right) => left.date.getTime() - right.date.getTime())
    .slice(0, 2)
    .map((item) => item.name);
  for (const name of protectedNames) {
    writeFileSync(join(directory, `${name}.keep`), '');
  }

  const others: string[] = [];
  for (let index = 0; index < 10; index += 1) {
    const partial = `${archiveName(new Date(NOW - index * DAY - 1000), idFor(100 + index))}.partial`;
    writeFileSync(join(directory, partial), randomBytes(64));
    others.push(partial);

    const corrupted = archiveName(new Date(NOW - (index * 9 + 30) * DAY), idFor(200 + index));
    writeArchive(directory, corrupted, { corrupt: true });
    others.push(corrupted);

    const foreign =
      index % 2 === 0
        ? `notes-${String(index)}.txt`
        : `roman-studio-export-${String(index)}.rsbackup`;
    writeFileSync(join(directory, foreign), randomBytes(32));
    others.push(foreign);
  }

  // Archive sans empreinte : invérifiable, donc conservée.
  const unverifiable = archiveName(new Date(NOW - 200 * DAY), idFor(300));
  writeArchive(directory, unverifiable, { sidecar: false });
  others.push(unverifiable);

  return { valid, protectedNames, others };
}

/** Oracle indépendant : plus récente par période, sur les N périodes les plus récentes. */
function oracle(planted: Planted, policy: RetentionPolicy): Set<string> {
  const ordered = planted.valid
    .slice()
    .sort(
      (left, right) =>
        right.date.getTime() - left.date.getTime() || right.name.localeCompare(left.name),
    );
  const kept = new Set<string>(planted.protectedNames);
  const first = ordered[0];
  if (first) {
    kept.add(first.name);
  }

  const isoWeek = (date: Date): string => {
    const thursday = new Date(date.getTime());
    thursday.setUTCHours(0, 0, 0, 0);
    thursday.setUTCDate(thursday.getUTCDate() + 3 - ((thursday.getUTCDay() + 6) % 7));
    const firstThursday = new Date(Date.UTC(thursday.getUTCFullYear(), 0, 4));
    const week =
      1 +
      Math.round(
        ((thursday.getTime() - firstThursday.getTime()) / DAY -
          3 +
          ((firstThursday.getUTCDay() + 6) % 7)) /
          7,
      );
    return `${String(thursday.getUTCFullYear())}-${String(week)}`;
  };

  const keys: [(date: Date) => string, number][] = [
    [
      (date) =>
        `${String(date.getUTCFullYear())}-${String(date.getUTCMonth())}-${String(date.getUTCDate())}`,
      policy.daily,
    ],
    [isoWeek, policy.weekly],
    [(date) => `${String(date.getUTCFullYear())}-${String(date.getUTCMonth())}`, policy.monthly],
  ];

  for (const [key, count] of keys) {
    const newestPerPeriod = new Map<string, string>();
    for (const item of ordered) {
      const period = key(item.date);
      if (!newestPerPeriod.has(period)) {
        newestPerPeriod.set(period, item.name);
      }
    }
    [...newestPerPeriod.values()].slice(0, count).forEach((name) => kept.add(name));
  }

  return kept;
}

describe('CORPUS-015 — rotation GFS', () => {
  test('CRIT-057..060 inventaire et ensemble conservé conforme à l’oracle', async () => {
    await withSandbox(async (sandbox) => {
      const planted = plant(sandbox.backups);
      const items = await inventory(sandbox.fs, sandbox.backups);

      expect(items.filter((item) => item.status === 'valid')).toHaveLength(60);
      expect(items.filter((item) => item.status === 'incomplete')).toHaveLength(10);
      expect(items.filter((item) => item.status === 'corrupted')).toHaveLength(10);
      expect(items.filter((item) => item.status === 'foreign')).toHaveLength(10);
      expect(items.filter((item) => item.status === 'unverifiable')).toHaveLength(1);

      const expected = oracle(planted, DEFAULT_RETENTION);
      const result = await rotateBackups(sandbox.fs, sandbox.backups, DEFAULT_RETENTION);

      expect(new Set(result.kept)).toEqual(expected);
      expect(result.deleted).toHaveLength(60 - expected.size);

      const remaining = new Set(readdirSync(sandbox.backups));
      for (const item of planted.valid) {
        expect(remaining.has(item.name)).toBe(expected.has(item.name));
        // Empreinte supprimée avec l'archive, conservée sinon.
        expect(remaining.has(`${item.name}.sha256`)).toBe(expected.has(item.name));
      }
    });
  });

  test('CRIT-062..064/066 rien de non valide n’est supprimé', async () => {
    await withSandbox(async (sandbox) => {
      const planted = plant(sandbox.backups);
      await rotateBackups(sandbox.fs, sandbox.backups, DEFAULT_RETENTION);
      const remaining = new Set(readdirSync(sandbox.backups));

      for (const name of planted.others) {
        expect(remaining.has(name)).toBe(true);
      }
    });
  });

  test('CRIT-061 archives protégées par .keep conservées', async () => {
    await withSandbox(async (sandbox) => {
      const planted = plant(sandbox.backups);
      await rotateBackups(sandbox.fs, sandbox.backups, { daily: 1, weekly: 0, monthly: 0 });
      const remaining = new Set(readdirSync(sandbox.backups));

      for (const name of planted.protectedNames) {
        expect(remaining.has(name)).toBe(true);
      }
      // La plus récente + les 2 protégées.
      const kept = planted.valid.filter((item) => remaining.has(item.name));
      expect(kept).toHaveLength(3);
    });
  });

  test('CRIT-060 la sauvegarde publiée survit à une homonyme de la même seconde', async () => {
    await withSandbox(async (sandbox) => {
      const date = new Date(NOW);
      const older = archiveName(date, 'ffffffff-0000-4000-8000-000000000000');
      const published = archiveName(date, '00000000-0000-4000-8000-000000000000');
      writeArchive(sandbox.backups, older);
      writeArchive(sandbox.backups, published);

      await rotateBackups(
        sandbox.fs,
        sandbox.backups,
        { daily: 1, weekly: 0, monthly: 0 },
        { protect: [published] },
      );

      expect(readdirSync(sandbox.backups)).toContain(published);
    });
  });

  test('CRIT-066 rotation idempotente', async () => {
    await withSandbox(async (sandbox) => {
      plant(sandbox.backups);
      await rotateBackups(sandbox.fs, sandbox.backups, DEFAULT_RETENTION);
      const before = readdirSync(sandbox.backups).sort();
      const second = await rotateBackups(sandbox.fs, sandbox.backups, DEFAULT_RETENTION);

      expect(second.deleted).toEqual([]);
      expect(readdirSync(sandbox.backups).sort()).toEqual(before);
    });
  });
});
