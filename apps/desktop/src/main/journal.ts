import { appendFileSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

import type { CommandJournal, CommandJournalEntry } from '@roman-studio/core';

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
}

/**
 * Journal local en JSON Lines (RM-010) : commandes et refus de sécurité.
 * Jamais de contenu de requête, de texte ni de chemin de fichier.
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
      appendFileSync(this.#path, `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`);
    } catch {
      this.#dropped += 1;
    }
  }
}
