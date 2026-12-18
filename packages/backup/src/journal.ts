/**
 * Journal des opérations en cours (repris du POC-05).
 *
 * Chaque sauvegarde inscrit son état dans `operations/<id>.json` avant et
 * après chaque étape irréversible. L'écriture est atomique : une coupure
 * laisse l'ancien ou le nouvel état, jamais un fichier tronqué. Ce journal
 * ne contient que des identifiants, des phases et les chemins de travail
 * de l'opération ; jamais de texte de l'auteur.
 */
import { join } from 'node:path';

import { z } from 'zod';

import type { FileSystem } from './fileSystem.ts';

export const OPERATION_PHASES = [
  'backup:started',
  'backup:written',
  'backup:verified',
  'backup:published',
  'failed',
] as const;

export type OperationPhase = (typeof OPERATION_PHASES)[number];

export const journalEntrySchema = z.strictObject({
  id: z.uuid(),
  kind: z.literal('backup'),
  phase: z.enum(OPERATION_PHASES),
  startedAt: z.string(),
  updatedAt: z.string(),
  paths: z.strictObject({
    partial: z.string(),
    archive: z.string(),
    staging: z.string(),
  }),
  errorCode: z.string().optional(),
});

export type JournalEntry = z.infer<typeof journalEntrySchema>;

export class OperationJournal {
  readonly #fs: FileSystem;

  readonly #directory: string;

  constructor(fs: FileSystem, runtime: string) {
    this.#fs = fs;
    this.#directory = join(runtime, 'operations');
  }

  #file(id: string): string {
    return join(this.#directory, `${id}.json`);
  }

  async start(entry: Omit<JournalEntry, 'startedAt' | 'updatedAt'>): Promise<JournalEntry> {
    await this.#fs.mkdir(this.#directory);
    const now = new Date().toISOString();
    const full: JournalEntry = { ...entry, startedAt: now, updatedAt: now };
    await this.#fs.writeFileAtomic(this.#file(entry.id), JSON.stringify(full));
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
    await this.#fs.writeFileAtomic(this.#file(entry.id), JSON.stringify(next));
    return next;
  }

  async remove(id: string): Promise<void> {
    await this.#fs.rm(this.#file(id));
  }

  /**
   * Opérations non terminées (à reprendre au démarrage). Une entrée
   * illisible est écartée et retirée : elle ne peut rien désigner de sûr.
   */
  async pending(): Promise<{ entries: JournalEntry[]; unreadable: number }> {
    if (!(await this.#fs.exists(this.#directory))) {
      return { entries: [], unreadable: 0 };
    }

    const entries: JournalEntry[] = [];
    let unreadable = 0;

    for (const name of await this.#fs.readdir(this.#directory)) {
      const path = join(this.#directory, name);

      if (!name.endsWith('.json')) {
        // Écriture atomique interrompue (.tmp-…) : sans valeur.
        await this.#fs.rm(path);
        continue;
      }

      let parsed;

      try {
        parsed = journalEntrySchema.safeParse(
          JSON.parse((await this.#fs.readFile(path)).toString('utf8')),
        );
      } catch {
        parsed = undefined;
      }

      if (parsed?.success === true) {
        entries.push(parsed.data);
      } else {
        unreadable += 1;
        await this.#fs.rm(path);
      }
    }

    return {
      entries: entries.sort((left, right) => left.startedAt.localeCompare(right.startedAt)),
      unreadable,
    };
  }
}
