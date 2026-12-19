/**
 * pdf.js crée une matrice DOMMatrix au chargement, pour le dessin sur
 * canevas. Le validateur ne dessine rien (relecture du texte et des
 * polices seulement) : une matrice minimale suffit, sans module natif.
 */
class MinimalDOMMatrix {
  a = 1;
  b = 0;
  c = 0;
  d = 1;
  e = 0;
  f = 0;
}

const scope = globalThis as { DOMMatrix?: unknown };
scope.DOMMatrix ??= MinimalDOMMatrix;
