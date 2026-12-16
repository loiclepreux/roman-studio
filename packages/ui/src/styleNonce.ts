import { setNonce } from 'get-nonce';

/** Repère remplacé par le processus principal à chaque chargement. */
const PLACEHOLDER = '__RS_STYLE_NONCE__';

/**
 * Transmet aux composants le code de style du chargement, lu dans la
 * balise meta « rs-style-nonce » (L05.01). Sans code valide (mode
 * développement), rien n'est transmis.
 */
export function applyStyleNonce(documentRoot: Document): boolean {
  const nonce = documentRoot.querySelector('meta[name="rs-style-nonce"]')?.getAttribute('content');

  if (nonce === null || nonce === undefined || nonce === '' || nonce === PLACEHOLDER) {
    return false;
  }

  setNonce(nonce);
  return true;
}
