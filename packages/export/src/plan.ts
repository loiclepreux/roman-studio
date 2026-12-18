/**
 * Plan d'exportation (L09.01) : la suite ordonnée de ce qui sera écrit,
 * déduite du roman. Le générateur l'écrit, le rapport la décrit, et le
 * validateur la compare au document relu. Règles :
 *
 * - chapitre → Titre 1 (un chapitre sans titre reçoit « Sans titre ») ;
 * - scène titrée → Titre 2 ; scène sans titre après une autre → séparateur ;
 * - titre dans le texte d'une scène → niveau 3 au moins (un Titre 1 ou 2
 *   créerait un chapitre ou une scène à la relecture) ;
 * - citation → paragraphes en retrait.
 */
import type { BlockNode } from '@roman-studio/shared';
import type { ManuscriptState } from '@roman-studio/writing';

import { UNTITLED_CHAPTER } from './config.ts';

export type PlanItem =
  | { readonly kind: 'chapter'; readonly title: string; readonly index: number }
  | { readonly kind: 'scene'; readonly title: string }
  | { readonly kind: 'separator' }
  | { readonly kind: 'block'; readonly node: BlockNode };

export function exportPlan(state: ManuscriptState): PlanItem[] {
  const items: PlanItem[] = [];

  state.chapters.forEach((chapter, index) => {
    const title = chapter.title.trim() === '' ? UNTITLED_CHAPTER : chapter.title;
    items.push({ kind: 'chapter', title, index });

    chapter.scenes.forEach((scene, sceneIndex) => {
      if (scene.title.trim() !== '') {
        items.push({ kind: 'scene', title: scene.title });
      } else if (sceneIndex > 0) {
        items.push({ kind: 'separator' });
      }

      for (const block of scene.blocks) {
        items.push({ kind: 'block', node: block.node as BlockNode });
      }
    });
  });

  return items;
}

/** Niveau de titre écrit pour un titre placé dans le texte d'une scène. */
export function innerHeadingLevel(level: number): number {
  return Math.min(6, Math.max(3, level));
}

/**
 * Caractères interdits dans un document Word (XML 1.0) : contrôles
 * autres que tabulation et retour à la ligne, U+FFFE, U+FFFF et moitiés
 * de paires isolées.
 */
// En mode Unicode, une paire valide est un seul caractère : seules les
// moitiés isolées correspondent à la plage D800–DFFF.
// eslint-disable-next-line no-control-regex -- les contrôles sont précisément recherchés
const FORBIDDEN = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\uD800-\uDFFF\uFFFE\uFFFF]/u;

export function hasForbiddenCharacter(text: string): boolean {
  return FORBIDDEN.test(text);
}

/** Empreintes des images du roman, sans doublon, dans l'ordre du texte. */
export function exportImages(state: ManuscriptState): string[] {
  const seen = new Set<string>();

  for (const item of exportPlan(state)) {
    if (item.kind === 'block' && item.node.type === 'image') {
      seen.add(item.node.attrs.asset);
    }
  }

  return [...seen];
}
