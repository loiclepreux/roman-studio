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
  | { readonly kind: 'token-refused'; readonly reason: TokenRefusalReason };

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

  #write(entry: Record<string, unknown>): void {
    appendFileSync(this.#path, `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`);
  }
}
