import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

import type { BackupEvent } from '@roman-studio/backup';
import { redactValue, type CommandJournal, type CommandJournalEntry } from '@roman-studio/core';

import type { ExportEvent } from './exportsModule.ts';
import type { TokenRefusalReason } from './fileTokens.ts';

/** Refus de sécurité journalisés (sans contenu ni chemin complet). */
export type SecurityRefusal =
  | { readonly kind: 'sender-refused'; readonly origin: string }
  | { readonly kind: 'request-blocked'; readonly target: string }
  | { readonly kind: 'path-outside-root' }
  | { readonly kind: 'navigation-blocked'; readonly target: string }
  | { readonly kind: 'window-blocked' }
  | { readonly kind: 'permission-refused'; readonly permission: string }
  | { readonly kind: 'token-refused'; readonly reason: TokenRefusalReason }
  | {
      readonly kind: 'egress-refused';
      readonly provider: string;
      readonly category: string;
      readonly reason: string;
    };

/** Résultat de l'ouverture protégée de la base. */
export interface StartupEvent {
  readonly outcome: string;
  readonly schemaVersion?: number;
  readonly migrated?: number;
  readonly backup: boolean;
  /** Cause technique d'un échec, expurgée. */
  readonly detail?: string;
}

/** Tri de l'historique au démarrage (L08.02) : nombres seulement. */
export interface RetentionEvent {
  readonly outcome: 'pruned' | 'skipped' | 'failed';
  readonly manuscripts?: number;
  readonly revisions?: number;
  /** Cause technique d'un échec, expurgée. */
  readonly detail?: string;
}

/**
 * Journal local en JSON Lines (RM-010) : commandes et refus de sécurité.
 * Jamais de contenu de requête, de texte ni de chemin de fichier.
 *
 * Toute entrée est expurgée juste avant l'écriture (L04.04b ;
 * REQ-FUN-071.03) : secrets, e-mails et chemins sont masqués, quelle que
 * soit leur provenance.
 */
export class FileJournal implements CommandJournal {
  readonly #path: string;

  constructor(path: string) {
    this.#path = path;
    mkdirSync(dirname(path), { recursive: true });
  }

  record(entry: CommandJournalEntry): void {
    this.#write({ type: 'command', ...entry });
  }

  security(refusal: SecurityRefusal): void {
    this.#write({ type: 'security', ...refusal });
  }

  /** Ouverture de la base (L04.02b) : résultat seulement, jamais de chemin. */
  startup(event: StartupEvent): void {
    this.#write({ type: 'startup', ...event });
  }

  /** Tri de l'historique (L08.02) : jamais de texte ni de titre. */
  retention(event: RetentionEvent): void {
    this.#write({ type: 'retention', ...event });
  }

  /** Sauvegardes (L08.03) : nombres, tailles et codes ; jamais de chemin ni de texte. */
  backup(event: BackupEvent): void {
    this.#write({ type: 'backup', ...event });
  }

  /** Exportations (L09.01) : nombres et codes ; jamais de chemin ni de texte. */
  export(event: ExportEvent): void {
    this.#write({ type: 'export', ...event });
  }

  /** Entrées perdues faute de pouvoir écrire (disque plein, fichier verrouillé). */
  get dropped(): number {
    return this.#dropped;
  }

  #dropped = 0;

  /**
   * Le journal ne doit jamais empêcher une réponse d'arriver à la fenêtre :
   * si le disque est plein, l'entrée est perdue et comptée (L04.02a).
   */
  #write(entry: Record<string, unknown>): void {
    try {
      appendFileSync(
        this.#path,
        `${JSON.stringify(redactValue({ at: new Date().toISOString(), ...entry }))}\n`,
      );
    } catch {
      this.#dropped += 1;
    }
  }
}
