import type { DatabaseSync } from 'node:sqlite';

import type { ChangeOperation } from '../domain/changes.ts';
import { newId } from '../domain/ids.ts';
import { AutoSaveService, type AutoSaveOptions, type AutoSaveState } from './autoSaveService.ts';
import { RevisionService } from './revisionService.ts';

export interface ManuscriptAutoSaveState extends AutoSaveState {
  /** Dernière révision confirmée sur disque. */
  revisionId: string;
}

/**
 * Sauvegarde automatique d'un manuscrit au-dessus des révisions.
 *
 * Les opérations saisies sont regroupées puis publiées en une seule
 * révision par enregistrement. Chaque enregistrement porte la révision
 * attendue : si le manuscrit a changé ailleurs, l'état passe en erreur
 * (CONFLICT) et les opérations restent en attente, sans écrasement.
 * Un même lot n'est jamais publié deux fois (identifiant de commande).
 */
export class ManuscriptAutoSaveService {
  private readonly revisions: RevisionService;

  private readonly manuscriptId: string;

  private readonly autoSave: AutoSaveService<{ commandId: string; operations: ChangeOperation[] }>;

  private revisionId: string;

  private batch: { commandId: string; operations: ChangeOperation[] } | null = null;

  constructor(database: DatabaseSync, manuscriptId: string, options: AutoSaveOptions = {}) {
    this.revisions = new RevisionService(database);
    this.manuscriptId = manuscriptId;
    this.revisionId = this.revisions.headRevisionId(manuscriptId);

    this.autoSave = new AutoSaveService((_key, value) => {
      const result = this.revisions.applyChanges(
        this.manuscriptId,
        { expectedRevisionId: this.revisionId, commandId: value.commandId },
        value.operations,
      );

      this.revisionId = result.revisionId;
      this.batch = null;
    }, options);
  }

  queue(...operations: ChangeOperation[]): void {
    this.batch ??= { commandId: newId(), operations: [] };
    this.batch.operations.push(...operations);

    this.autoSave.queue(`manuscript:${this.manuscriptId}`, this.batch);
  }

  getState(): ManuscriptAutoSaveState {
    return { ...this.autoSave.getState(), revisionId: this.revisionId };
  }

  flush(): boolean {
    return this.autoSave.flush();
  }

  retry(): boolean {
    return this.autoSave.retry();
  }

  close(): boolean {
    return this.autoSave.close();
  }
}
