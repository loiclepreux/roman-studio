import { randomBytes } from 'node:crypto';

import { AppError } from '@roman-studio/core';

/**
 * Jetons de fichiers choisis (REQ-FUN-013.03).
 *
 * Le chemin d'un fichier choisi par l'auteur reste dans le processus
 * principal : la fenêtre ne reçoit qu'un jeton opaque, à usage unique,
 * limité à un usage et à une durée. Les jetons ne vivent qu'en mémoire :
 * un redémarrage les invalide tous.
 */

export const FILE_TOKEN_TTL_MS = 5 * 60_000;

/** 16 octets aléatoires en base64url : 22 caractères. */
export const FILE_TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/u;

/** Nombre maximal de jetons conservés (les plus anciens sont oubliés). */
const MAX_TOKENS = 64;

export type FilePurpose = 'import';

export type TokenRefusalReason = 'unknown' | 'expired' | 'used' | 'purpose';

interface Entry {
  readonly path: string;
  readonly purpose: FilePurpose;
  readonly expiresAt: number;
  used: boolean;
}

export interface FileTokenStoreOptions {
  readonly now?: () => number;
  readonly ttlMs?: number;
  /** Appelé à chaque refus, pour le journal (sans chemin ni jeton). */
  readonly onRefusal?: (reason: TokenRefusalReason) => void;
}

export class FileTokenStore {
  readonly #entries = new Map<string, Entry>();

  readonly #now: () => number;

  readonly #ttlMs: number;

  readonly #onRefusal: (reason: TokenRefusalReason) => void;

  constructor(options: FileTokenStoreOptions = {}) {
    this.#now = options.now ?? (() => Date.now());
    this.#ttlMs = options.ttlMs ?? FILE_TOKEN_TTL_MS;
    this.#onRefusal = options.onRefusal ?? (() => undefined);
  }

  get ttlMs(): number {
    return this.#ttlMs;
  }

  get size(): number {
    return this.#entries.size;
  }

  issue(path: string, purpose: FilePurpose): string {
    this.#purge();

    while (this.#entries.size >= MAX_TOKENS) {
      const oldest = this.#entries.keys().next();

      if (oldest.done === true) {
        break;
      }

      this.#entries.delete(oldest.value);
    }

    const token = randomBytes(16).toString('base64url');
    this.#entries.set(token, {
      path,
      purpose,
      expiresAt: this.#now() + this.#ttlMs,
      used: false,
    });
    return token;
  }

  /**
   * Échange un jeton contre son chemin, une seule fois. Tout refus a le
   * même message, pour ne rien révéler du jeton ; un jeton présenté pour
   * un autre usage est brûlé.
   */
  consume(token: string, purpose: FilePurpose): string {
    const entry = this.#entries.get(token);
    const reason = this.#refusalOf(entry, purpose);

    if (entry !== undefined) {
      entry.used = true;
    }

    if (reason !== undefined || entry === undefined) {
      this.#onRefusal(reason ?? 'unknown');
      throw new AppError('FORBIDDEN', 'Jeton de fichier invalide ou expiré.');
    }

    return entry.path;
  }

  #refusalOf(entry: Entry | undefined, purpose: FilePurpose): TokenRefusalReason | undefined {
    if (entry === undefined) {
      return 'unknown';
    }

    if (entry.used) {
      return 'used';
    }

    if (this.#now() >= entry.expiresAt) {
      return 'expired';
    }

    return entry.purpose === purpose ? undefined : 'purpose';
  }

  /** Oublie les jetons expirés depuis plus d'une durée de vie. */
  #purge(): void {
    const limit = this.#now() - this.#ttlMs;

    for (const [token, entry] of this.#entries) {
      if (entry.expiresAt <= limit) {
        this.#entries.delete(token);
      }
    }
  }
}
