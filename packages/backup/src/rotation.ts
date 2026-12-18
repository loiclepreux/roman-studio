/**
 * Inventaire et rotation des sauvegardes (reprise du POC-05 ;
 * REQ-FUN-073.02).
 *
 * - Seules les archives `roman-studio-AAAAMMJJ-HHMMSS-xxxxxxxx.rsbackup`
 *   accompagnées d'une empreinte `.sha256` exacte sont des sauvegardes
 *   valides. Les archives `.partial`, altérées ou sans empreinte, et tous
 *   les autres fichiers ne sont JAMAIS supprimés ni comptés.
 * - Règle : 7 quotidiennes, 4 hebdomadaires, 6 mensuelles (la plus récente
 *   de chaque jour, semaine ISO et mois de l'auteur).
 * - La sauvegarde valide la plus récente et les archives marquées `.keep`
 *   sont toujours gardées.
 * - La rotation n'a lieu qu'après une sauvegarde publiée.
 */
import { join } from 'node:path';

import { BACKUP_EXTENSION, CHECKSUM_SUFFIX, KEEP_SUFFIX, PARTIAL_SUFFIX } from './config.ts';
import type { FileSystem } from './fileSystem.ts';
import { sha256File } from './hash.ts';

export interface RetentionPolicy {
  readonly daily: number;
  readonly weekly: number;
  readonly monthly: number;
}

export const DEFAULT_RETENTION: RetentionPolicy = { daily: 7, weekly: 4, monthly: 6 };

const NAME = /^roman-studio-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})-([0-9a-f]{8})\.rsbackup$/u;

export type InventoryStatus = 'valid' | 'corrupted' | 'incomplete' | 'unverifiable' | 'foreign';

export interface InventoryItem {
  readonly name: string;
  readonly status: InventoryStatus;
  readonly date: Date | null;
  readonly protected: boolean;
}

const pad = (value: number, width = 2) => String(value).padStart(width, '0');

/** Nom d'archive : date et heure locales de l'auteur, puis 8 caractères de l'identifiant. */
export function archiveName(date: Date, id: string): string {
  const day = `${pad(date.getFullYear(), 4)}${pad(date.getMonth() + 1)}${pad(date.getDate())}`;
  const time = `${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  return `roman-studio-${day}-${time}-${id.replaceAll('-', '').slice(0, 8)}${BACKUP_EXTENSION}`;
}

/** Date locale d'une archive d'après son nom, ou null si le nom n'est pas le nôtre. */
export function parseArchiveDate(name: string): Date | null {
  const match = NAME.exec(name);

  if (!match) {
    return null;
  }

  const [y, mo, d, h, mi, s] = match.slice(1, 7).map(Number) as [
    number,
    number,
    number,
    number,
    number,
    number,
  ];
  const date = new Date(y, mo - 1, d, h, mi, s);

  // Une date impossible (31 février…) ne revient pas à l'identique.
  return date.getFullYear() === y &&
    date.getMonth() === mo - 1 &&
    date.getDate() === d &&
    date.getHours() === h
    ? date
    : null;
}

async function readExpected(fs: FileSystem, path: string): Promise<string | undefined> {
  try {
    return (await fs.readFile(path)).toString('utf8').split(/\s+/u)[0];
  } catch {
    return undefined;
  }
}

/**
 * Inventaire chronologique (la plus récente en premier). Avec `verify`, chaque
 * archive est relue en entier et comparée à son empreinte ; sinon, une archive
 * accompagnée de son empreinte est supposée valide (liste rapide).
 */
export async function inventory(
  fs: FileSystem,
  destination: string,
  options: { readonly verify?: boolean } = {},
): Promise<InventoryItem[]> {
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

    if (!names.has(`${name}${CHECKSUM_SUFFIX}`)) {
      items.push({ name, status: 'unverifiable', date, protected: true });
      continue;
    }

    let valid = true;

    if (options.verify !== false) {
      const expected = await readExpected(fs, join(destination, `${name}${CHECKSUM_SUFFIX}`));
      valid =
        expected !== undefined && (await sha256File(fs, join(destination, name))) === expected;
    }

    items.push({
      name,
      status: valid ? 'valid' : 'corrupted',
      date,
      protected: names.has(`${name}${KEEP_SUFFIX}`),
    });
  }

  return items.sort(
    (left, right) =>
      (right.date?.getTime() ?? 0) - (left.date?.getTime() ?? 0) ||
      right.name.localeCompare(left.name),
  );
}

/** Clé de période dans le calendrier de l'auteur (heure locale). */
export function periodKey(date: Date, period: 'day' | 'week' | 'month'): string {
  const year = date.getFullYear();
  const month = date.getMonth();

  if (period === 'day') {
    return `${pad(year, 4)}-${pad(month + 1)}-${pad(date.getDate())}`;
  }

  if (period === 'month') {
    return `${pad(year, 4)}-${pad(month + 1)}`;
  }

  // Semaine ISO 8601, calculée sur le jour local.
  const day = new Date(Date.UTC(year, month, date.getDate()));
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday);
  const yearStart = new Date(Date.UTC(day.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((day.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${pad(day.getUTCFullYear(), 4)}-W${pad(week)}`;
}

/** Archives valides à garder selon la règle (calcul pur). */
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
  options: { readonly protect?: readonly string[] } = {},
): Promise<{ deleted: string[]; kept: string[]; ignored: string[] }> {
  // La sauvegarde qui vient d'être publiée est toujours gardée.
  const protect = new Set(options.protect ?? []);
  const items = (await inventory(fs, destination))
    .map((item) => (protect.has(item.name) ? { ...item, protected: true } : item))
    // À la même seconde, la sauvegarde qui vient d'être publiée est la plus récente.
    .sort(
      (left, right) =>
        (right.date?.getTime() ?? 0) - (left.date?.getTime() ?? 0) ||
        Number(protect.has(right.name)) - Number(protect.has(left.name)),
    );
  const kept = selectKept(items, policy);
  const deleted: string[] = [];

  for (const item of items) {
    if (item.status !== 'valid' || kept.has(item.name) || item.protected) {
      continue;
    }

    // L'archive d'abord : une empreinte orpheline est inoffensive.
    await fs.unlink(join(destination, item.name));
    await fs.rm(join(destination, `${item.name}${CHECKSUM_SUFFIX}`));
    deleted.push(item.name);
  }

  return {
    deleted,
    kept: [...kept],
    ignored: items.filter((item) => item.status !== 'valid').map((item) => item.name),
  };
}

/** Date de la sauvegarde complète la plus récente (sans relire les archives). */
export async function latestBackupDate(
  fs: FileSystem,
  destination: string,
): Promise<Date | undefined> {
  if (!(await fs.exists(destination))) {
    return undefined;
  }

  const latest = (await inventory(fs, destination, { verify: false })).find(
    (item) => item.status === 'valid',
  );
  return latest?.date ?? undefined;
}
