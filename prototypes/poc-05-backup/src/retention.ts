/**
 * Inventaire et rotation des sauvegardes (BKP-047 à BKP-053).
 *
 * - Seules les archives `roman-studio-AAAAMMJJ-HHMMSS-xxxxxxxx.rsbackup`
 *   accompagnées d'une empreinte `.sha256` correcte sont des sauvegardes
 *   valides. Les archives `.partial`, corrompues ou sans empreinte, et tous
 *   les autres fichiers ne sont JAMAIS supprimés ni comptés.
 * - Politique candidate : 7 quotidiennes, 4 hebdomadaires, 6 mensuelles
 *   (la plus récente de chaque période).
 * - La dernière sauvegarde valide et les archives marquées `.keep` sont
 *   toujours conservées.
 * - La rotation n'est appelée qu'après une sauvegarde publiée (CRIT-065).
 */
import { join } from 'node:path';

import { BACKUP_EXTENSION, CHECKSUM_SUFFIX, KEEP_SUFFIX, PARTIAL_SUFFIX } from './config.ts';
import type { FileSystem } from './fileSystem.ts';
import { sha256File } from './hash.ts';

export interface RetentionPolicy {
  daily: number;
  weekly: number;
  monthly: number;
}

export const DEFAULT_RETENTION: RetentionPolicy = { daily: 7, weekly: 4, monthly: 6 };

const NAME = /^roman-studio-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})-([0-9a-f]{8})\.rsbackup$/u;

export type InventoryStatus = 'valid' | 'corrupted' | 'incomplete' | 'unverifiable' | 'foreign';

export interface InventoryItem {
  name: string;
  status: InventoryStatus;
  date: Date | null;
  protected: boolean;
}

export function parseArchiveDate(name: string): Date | null {
  const match = NAME.exec(name);

  if (!match) {
    return null;
  }

  const [, y, mo, d, h, mi, s] = match;
  const date = new Date(`${y ?? ''}-${mo ?? ''}-${d ?? ''}T${h ?? ''}:${mi ?? ''}:${s ?? ''}Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Inventaire chronologique (le plus récent en premier). */
export async function inventory(fs: FileSystem, destination: string): Promise<InventoryItem[]> {
  const names = new Set(await fs.readdir(destination));
  const items: InventoryItem[] = [];

  for (const name of names) {
    if (name.endsWith(CHECKSUM_SUFFIX) || name.endsWith(KEEP_SUFFIX)) {
      continue;
    }

    if (name.endsWith(`${BACKUP_EXTENSION}${PARTIAL_SUFFIX}`)) {
      items.push({ name, status: 'incomplete', date: null, protected: true });
      continue;
    }

    const date = parseArchiveDate(name);

    if (!date) {
      items.push({ name, status: 'foreign', date: null, protected: true });
      continue;
    }

    const protectedByKeep = names.has(`${name}${KEEP_SUFFIX}`);

    if (!names.has(`${name}${CHECKSUM_SUFFIX}`)) {
      items.push({ name, status: 'unverifiable', date, protected: true });
      continue;
    }

    const expected = (await fs.readFile(join(destination, `${name}${CHECKSUM_SUFFIX}`)))
      .toString('utf8')
      .split(/\s+/u)[0];
    const actual = await sha256File(fs, join(destination, name));

    items.push({
      name,
      status: actual === expected ? 'valid' : 'corrupted',
      date,
      protected: protectedByKeep,
    });
  }

  return items.sort(
    (left, right) =>
      (right.date?.getTime() ?? 0) - (left.date?.getTime() ?? 0) ||
      right.name.localeCompare(left.name),
  );
}

function periodKey(date: Date, period: 'day' | 'week' | 'month'): string {
  if (period === 'day') {
    return date.toISOString().slice(0, 10);
  }

  if (period === 'month') {
    return date.toISOString().slice(0, 7);
  }

  // Semaine ISO 8601.
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday);
  const yearStart = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((day.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${String(day.getUTCFullYear())}-W${String(week).padStart(2, '0')}`;
}

/** Archives valides à conserver selon la politique (calcul pur). */
export function selectKept(items: readonly InventoryItem[], policy: RetentionPolicy): Set<string> {
  const valid = items.filter((item) => item.status === 'valid' && item.date !== null);
  const kept = new Set<string>();

  const first = valid[0];
  if (first) {
    kept.add(first.name);
  }

  for (const item of valid) {
    if (item.protected) {
      kept.add(item.name);
    }
  }

  for (const [period, count] of [
    ['day', policy.daily],
    ['week', policy.weekly],
    ['month', policy.monthly],
  ] as const) {
    const seen = new Set<string>();

    for (const item of valid) {
      if (seen.size >= count || !item.date) {
        break;
      }

      const key = periodKey(item.date, period);

      if (!seen.has(key)) {
        seen.add(key);
        kept.add(item.name);
      }
    }
  }

  return kept;
}

export async function rotateBackups(
  fs: FileSystem,
  destination: string,
  policy: RetentionPolicy,
  options: { protect?: readonly string[] } = {},
): Promise<{ deleted: string[]; kept: string[]; ignored: string[] }> {
  // Archives à protéger explicitement (la sauvegarde qui vient d'être publiée,
  // même si une autre porte la même seconde) : CRIT-060.
  const protect = new Set(options.protect ?? []);
  const items = (await inventory(fs, destination)).map((item) =>
    protect.has(item.name) ? { ...item, protected: true } : item,
  );
  const kept = selectKept(items, policy);
  const deleted: string[] = [];

  for (const item of items) {
    if (item.status !== 'valid' || kept.has(item.name) || item.protected) {
      continue;
    }

    // L'archive d'abord : une empreinte orpheline est inoffensive.
    await fs.unlink(join(destination, item.name));
    await fs.unlink(join(destination, `${item.name}${CHECKSUM_SUFFIX}`)).catch(() => undefined);
    deleted.push(item.name);
  }

  return {
    deleted,
    kept: [...kept],
    ignored: items.filter((item) => item.status !== 'valid').map((item) => item.name),
  };
}
