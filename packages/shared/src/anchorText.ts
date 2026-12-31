import { blockSegments } from './find.ts';
import type { BlockNode } from './rsBlock.ts';

/**
 * Texte d'ancrage d'un bloc RS-DOC (L12.03 ; cahier, chapitre 32) : le
 * texte courant de ses paragraphes, dans l'ordre de l'éditeur, séparés
 * par un retour à la ligne. Un saut de ligne compte pour « \n » ; le texte
 * des notes et les légendes n'y figurent pas. Les positions d'une ancre
 * (`from`, `to`, en unités UTF-16) se lisent dans ce texte, et l'éditeur
 * calcule exactement le même (essai de cohérence).
 */
export function anchorText(node: BlockNode): string {
  return blockSegments(node)
    .filter((segment) => segment.kind === 'text')
    .map((segment) => segment.text)
    .join('\n');
}

export type VerifiedAnchorState = 'attached' | 'stale' | 'orphaned';

export interface AnchorPlace {
  readonly blockId: string;
  readonly from: number;
  readonly to: number;
  readonly quote: string;
}

/**
 * Vérification à sa place, après une modification faite hors de
 * l'éditeur (« Remplacer », restauration d'une version, travail sur les
 * scènes ; description L12, § 7.3) : même bloc, même position, même texte
 * → attachée ; bloc présent, texte différent → texte modifié ; bloc
 * absent → orpheline. Jamais de recherche ailleurs.
 */
export function verifyAnchor(
  blocks: ReadonlyMap<string, BlockNode>,
  anchor: AnchorPlace,
): VerifiedAnchorState {
  const node = blocks.get(anchor.blockId);

  if (node === undefined) {
    return 'orphaned';
  }

  return anchorText(node).slice(anchor.from, anchor.to) === anchor.quote ? 'attached' : 'stale';
}
