import { SaveTracker } from './saving.ts';

/** Requête de lecture (enveloppe A13). */
export const request = (payload: unknown) => ({ requestId: crypto.randomUUID(), payload });

/** Requête d'une commande qui modifie des données (identifiant de commande). */
export const mutation = (payload: unknown) => ({
  ...request(payload),
  commandId: crypto.randomUUID(),
});

/** Suivi des écritures des données de l'auteur (barre d'état ; REQ-FUN-019.03). */
export const saves = new SaveTracker();

/**
 * Garde de sortie de l'atelier Écriture (L06.03) : tant qu'un texte n'a
 * pas pu être enregistré, on ne quitte pas l'atelier en silence. Renvoie
 * le message à afficher, ou undefined si la sortie est libre.
 */
export const leaveGuard: { blocked: () => string | undefined } = {
  blocked: () => undefined,
};
