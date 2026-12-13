import type {
  CommandJournal,
  CommandJournalEntry,
  IdempotencyStore,
  StoredCommandResult,
} from './commands.ts';

/**
 * Adaptateurs en mémoire des ports du noyau (REQ-FUN-011.01, 011.03).
 * Ils servent aux tests et au fonctionnement sans base de données.
 */

/** Port générique d'un dépôt d'entités identifiées. */
export interface Repository<T extends { readonly id: string }> {
  get(id: string): Promise<T | undefined>;
  save(entity: T): Promise<void>;
  list(): Promise<T[]>;
}

export class MemoryRepository<T extends { readonly id: string }> implements Repository<T> {
  readonly #items = new Map<string, T>();

  /** Nombre d'écritures, pour prouver qu'une commande refusée ne modifie rien. */
  writes = 0;

  async get(id: string): Promise<T | undefined> {
    return this.#items.get(id);
  }

  async save(entity: T): Promise<void> {
    this.writes += 1;
    this.#items.set(entity.id, structuredClone(entity));
  }

  async list(): Promise<T[]> {
    return [...this.#items.values()].map((item) => structuredClone(item));
  }
}

export class MemoryIdempotencyStore implements IdempotencyStore {
  readonly #results = new Map<string, StoredCommandResult>();

  async get(commandId: string): Promise<StoredCommandResult | undefined> {
    return this.#results.get(commandId);
  }

  async put(commandId: string, result: StoredCommandResult): Promise<void> {
    this.#results.set(commandId, structuredClone(result));
  }
}

export class MemoryJournal implements CommandJournal {
  readonly entries: CommandJournalEntry[] = [];

  record(entry: CommandJournalEntry): void {
    this.entries.push(entry);
  }
}
