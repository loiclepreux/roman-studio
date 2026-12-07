import { Node } from '@tiptap/core';

export const PageBreak = Node.create({
  name: 'pageBreak',

  group: 'block',

  atom: true,

  selectable: true,

  draggable: false,

  parseHTML() {
    return [
      {
        tag: 'div[data-page-break]',
      },
    ];
  },

  renderHTML() {
    return [
      'div',
      {
        'data-page-break': 'true',
        class: 'manual-page-break',
        contenteditable: 'false',
        role: 'separator',
        'aria-label': 'Saut de page manuel',
      },
    ];
  },

  addKeyboardShortcuts() {
    return {
      'Mod-Enter': () =>
        this.editor
          .chain()
          .focus()
          .insertContent([
            {
              type: 'pageBreak',
            },
            {
              type: 'paragraph',
            },
          ])
          .run(),
    };
  },
});
