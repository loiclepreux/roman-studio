import type { Editor } from '@tiptap/core';
import type { Node as ProseNode } from '@tiptap/pm/model';
import { NodeSelection, Selection, TextSelection } from '@tiptap/pm/state';

import { findMatches } from '@roman-studio/shared';

import type { RevealTarget } from './SceneEditor.tsx';

/**
 * Texte d'un paragraphe de l'éditeur, comme le compte la recherche : texte
 * courant, retour à la ligne pour un saut de ligne, rien pour une note.
 * Pour chaque caractère : sa position dans le document.
 */
function textblockText(node: ProseNode, start: number): { text: string; positions: number[] } {
  let text = '';
  const positions: number[] = [];
  let position = start + 1;

  node.forEach((child) => {
    if (child.isText) {
      const value = child.text ?? '';

      for (let index = 0; index < value.length; index += 1) {
        text += value[index];
        positions.push(position + index);
      }
    } else if (child.type.name === 'hardBreak') {
      text += '\n';
      positions.push(position);
    }

    position += child.nodeSize;
  });

  return { text, positions };
}

/** Sélectionne la n-ième occurrence du texte visible du bloc ; sinon, son début. */
export function revealPassage(editor: Editor, target: RevealTarget): boolean {
  const { doc } = editor.state;
  let blockStart = -1;
  let block: ProseNode | undefined;

  doc.forEach((child, offset) => {
    if (block === undefined && child.attrs['blockId'] === target.blockId) {
      block = child;
      blockStart = offset;
    }
  });

  if (block === undefined) {
    return false;
  }

  let remaining = target.nth ?? -1;
  let selection: { from: number; to: number } | undefined;

  if (target.query !== undefined && remaining >= 0) {
    const textblocks: { node: ProseNode; start: number }[] = [];

    if (block.isTextblock) {
      textblocks.push({ node: block, start: blockStart });
    } else {
      block.descendants((child, position) => {
        if (child.isTextblock) {
          textblocks.push({ node: child, start: blockStart + 1 + position });
          return false;
        }

        return true;
      });
    }

    for (const { node, start } of textblocks) {
      const { text, positions } = textblockText(node, start);
      const matches = findMatches(text, target.query, {
        matchCase: target.matchCase === true,
      });

      if (remaining < matches.length) {
        const match = matches[remaining];
        const from = match === undefined ? undefined : positions[match.start];
        const last = match === undefined ? undefined : positions[match.end - 1];

        if (from !== undefined && last !== undefined) {
          selection = { from, to: last + 1 };
        }

        break;
      }

      remaining -= matches.length;
    }
  }

  const { state, view } = editor;
  const chosen =
    selection !== undefined
      ? TextSelection.create(state.doc, selection.from, selection.to)
      : block.isLeaf
        ? NodeSelection.create(state.doc, blockStart)
        : // Passage dans une note, une légende, un tableau : début du bloc.
          Selection.near(state.doc.resolve(blockStart + 1));
  view.dispatch(state.tr.setSelection(chosen).scrollIntoView());
  view.focus();
  return true;
}
