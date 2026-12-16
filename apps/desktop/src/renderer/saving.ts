/**
 * État de sauvegarde (L05.04 ; REQ-FUN-019.03). Toute commande qui modifie
 * les données de l'auteur passe par track() : « en cours » pendant
 * l'écriture, « enregistré » une fois la transaction validée sur le disque,
 * « échec » avec possibilité de réessayer. Logique pure, sans React.
 */

export type SaveState =
  | { readonly kind: 'idle' }
  | { readonly kind: 'saving' }
  | { readonly kind: 'saved'; readonly at: string }
  | { readonly kind: 'error'; readonly message: string; readonly retry: () => void };

type Outcome =
  { readonly ok: true } | { readonly ok: false; readonly error: { readonly message: string } };

export class SaveTracker {
  #state: SaveState = { kind: 'idle' };

  #pending = 0;

  readonly #listeners = new Set<() => void>();

  readonly #now: () => string;

  constructor(now: () => string = () => new Date().toISOString()) {
    this.#now = now;
  }

  get state(): SaveState {
    return this.#state;
  }

  subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  getSnapshot = (): SaveState => this.#state;

  /**
   * Suit une écriture ; la réponse est rendue telle quelle à l'appelant.
   * `retry` remplace la simple relance de l'écriture quand celle-ci ne
   * doit pas être rejouée telle quelle (texte d'une scène : on réenvoie
   * le texte actuel, pas l'ancienne demande ; L06.03).
   */
  async track<T extends Outcome>(write: () => Promise<T>, retry?: () => void): Promise<T> {
    this.#pending += 1;
    this.#set({ kind: 'saving' });

    try {
      const result = await write();
      this.#pending -= 1;

      if (result.ok) {
        if (this.#pending === 0) {
          this.#set({ kind: 'saved', at: this.#now() });
        }
      } else {
        this.#fail(result.error.message, write, retry);
      }

      return result;
    } catch (error) {
      this.#pending -= 1;
      this.#fail(error instanceof Error ? error.message : 'Erreur inconnue.', write, retry);
      throw error;
    }
  }

  #fail(message: string, write: () => Promise<Outcome>, retry?: () => void): void {
    this.#set({
      kind: 'error',
      message,
      retry:
        retry ??
        (() => {
          void this.track(write).catch(() => undefined);
        }),
    });
  }

  #set(state: SaveState): void {
    this.#state = state;

    for (const listener of this.#listeners) {
      listener();
    }
  }
}

/** Libellé affiché dans la barre d'état. */
export function saveLabel(state: SaveState): string {
  switch (state.kind) {
    case 'idle':
      return 'Aucune modification';
    case 'saving':
      return 'Enregistrement…';
    case 'saved':
      return 'Enregistré';
    case 'error':
      return 'Échec de l’enregistrement';
  }
}
