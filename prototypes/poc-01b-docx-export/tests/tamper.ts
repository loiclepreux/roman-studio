/**
 * Mutations d'archives DOCX produites (ZIP, VAL, SEC) : lecture par le
 * lecteur POC-01A, réécriture par le constructeur ZIP indépendant POC-05.
 */
import { readFileSync, writeFileSync } from 'node:fs';

import { DEFAULT_LIMITS as IMPORT_LIMITS } from '../../poc-01a-docx-import/src/config.ts';
import { openDocxArchive } from '../../poc-01a-docx-import/src/zip/archive.ts';
import { buildZip, type RawEntry } from '../../poc-05-backup/tests/zipBuilder.ts';

export interface Entry extends RawEntry {
  name: string;
}

export async function explode(path: string): Promise<Entry[]> {
  const archive = await openDocxArchive(path, IMPORT_LIMITS);
  try {
    const out: Entry[] = [];
    for (const entry of archive.entries.values()) {
      if (entry.directory) continue;
      out.push({
        name: entry.name,
        data: await archive.read(entry.name, 256 * 1024 * 1024),
        method: 8,
      });
    }
    return out;
  } finally {
    archive.close();
  }
}

export function rebuild(path: string, entries: readonly RawEntry[]): void {
  writeFileSync(path, buildZip(entries));
}

export function text(entries: readonly Entry[], name: string): string {
  const entry = entries.find((item) => item.name === name);
  if (!entry) throw new Error(`Partie absente : ${name}`);
  return entry.data.toString('utf8');
}

export function setText(entries: Entry[], name: string, value: string): void {
  const entry = entries.find((item) => item.name === name);
  if (entry) entry.data = Buffer.from(value, 'utf8');
  else entries.push({ name, data: Buffer.from(value, 'utf8'), method: 8 });
}

export function remove(entries: Entry[], name: string | RegExp): void {
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const entry = entries[index];
    if (entry && (typeof name === 'string' ? entry.name === name : name.test(entry.name)))
      entries.splice(index, 1);
  }
}

/** Ajoute une relation à un fichier .rels. */
export function addRelation(entries: Entry[], rels: string, relation: string): void {
  setText(
    entries,
    rels,
    text(entries, rels).replace('</Relationships>', `${relation}</Relationships>`),
  );
}

export function addContentType(entries: Entry[], override: string): void {
  setText(
    entries,
    '[Content_Types].xml',
    text(entries, '[Content_Types].xml').replace('</Types>', `${override}</Types>`),
  );
}

export function bytes(path: string): Buffer {
  return readFileSync(path);
}
