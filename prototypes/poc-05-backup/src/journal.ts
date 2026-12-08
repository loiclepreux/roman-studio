/**
 * Journal persistant des opérations (TECH-015, BKP-065).
 *
 * Chaque opération écrit son état dans `operations/<id>.json` avant et
 * après chaque étape irréversible. L'écriture est atomique et durable : une
 * coupure laisse toujours l'ancien ou le nouvel état, jamais un fichier
 * tronqué. Le journal ne contient que des identifiants, des noms de fichiers
 * et des phases : aucun contenu de manuscrit (BKP-075).
 */
import { join } from 'node:path';

import { z } from 'zod';

import type { FileSystem } from './fileSystem.ts';

export const OPERATION_PHASES = [
  // Sauvegarde
  'backup:started',
  'backup:written',
  'backup:verified',
  'backup:published',
  // Restauration
  'restore:started',
  'restore:staged',
  'restore:verified',
  'restore:moving-active',
  'restore:active-moved',
  'restore:switching',
  'restore:switched',
  'restore:committed',
  'restore:rolled-back',
  // Commun
  'done',
  'failed',
] as const;

export type OperationPhase = (typeof OPERATION_PHASES)[number];

export const journalEntrySchema = z.strictObject({
  id: z.string().regex(/^[0-9a-f-]{36}$/u),
  kind: z.enum(['backup', 'restore']),
  phase: z.enum(OPERATION_PHASES),
  startedAt: z.string(),
  updatedAt: z.string(),
  /** Chemins de travail de l'opération (pas de contenu). */
  paths: z.record(z.string(), z.string()),
  errorCode: z.string().optional(),
});

export type JournalEntry = z.infer<typeof journalEntrySchema>;

export class OperationJournal {
  private readonly fs: FileSystem;

  private readonly directory: string;

  constructor(fs: FileSystem, runtimeDirectory: string) {
    this.fs = fs;
    this.directory = join(runtimeDirectory, 'operations');
  }

  private file(id: string): string {
    return join(this.directory, `${id}.json`);
  }

  async start(entry: Omit<JournalEntry, 'startedAt' | 'updatedAt'>): Promise<JournalEntry> {
    await this.fs.mkdir(this.directory);
    const now = new Date().toISOString();
    const full: JournalEntry = { ...entry, startedAt: now, updatedAt: now };
    await this.fs.writeFileAtomic(this.file(entry.id), JSON.stringify(full));
    return full;
  }

  async advance(
    entry: JournalEntry,
    phase: OperationPhase,
    errorCode?: string,
  ): Promise<JournalEntry> {
    const next: JournalEntry = {
      ...entry,
      phase,
      updatedAt: new Date().toISOString(),
      ...(errorCode === undefined ? {} : { errorCode }),
    };
    await this.fs.writeFileAtomic(this.file(entry.id), JSON.stringify(next));
    return next;
  }

  async remove(id: string): Promise<void> {
    await this.fs.rm(this.file(id));
  }

  /** Opérations non terminées (à reprendre au démarrage). */
  async pending(): Promise<JournalEntry[]> {
    if (!(await this.fs.exists(this.directory))) {
      return [];
    }

    const entries: JournalEntry[] = [];

    for (const name of await this.fs.readdir(this.directory)) {
      if (!name.endsWith('.json')) {
        continue;
      }

      const parsed = journalEntrySchema.safeParse(
        JSON.parse((await this.fs.readFile(join(this.directory, name))).toString('utf8')),
      );

      if (parsed.success && parsed.data.phase !== 'done') {
        entries.push(parsed.data);
      }
    }

    return entries.sort((left, right) => left.startedAt.localeCompare(right.startedAt));
  }
}
