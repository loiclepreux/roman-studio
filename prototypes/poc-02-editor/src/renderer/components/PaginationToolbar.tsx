import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';

import { FilePlus, Files } from 'lucide-react';

interface PaginationToolbarProps {
  editor: Editor;
}

export default function PaginationToolbar({ editor }: PaginationToolbarProps) {
  const breakCount = useEditorState({
    editor,

    selector: ({ editor }) => {
      let count = 0;

      editor.state.doc.descendants((node) => {
        if (node.type.name === 'pageBreak') {
          count += 1;
        }
      });

      return count;
    },
  });

  function insertPageBreak(): void {
    editor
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
      .run();
  }

  return (
    <div className="pagination-toolbar" role="group" aria-label="Commandes de pagination">
      <button
        type="button"
        className="view-button"
        title="Insérer un saut de page (Ctrl + Entrée)"
        onMouseDown={(event) => event.preventDefault()}
        onClick={insertPageBreak}
      >
        <FilePlus size={16} />
        Saut de page
      </button>

      <div className="pagination-information">
        <Files size={16} />

        <span>{breakCount} saut(s) de page</span>
      </div>

      <span className="pagination-shortcut">Ctrl + Entrée</span>
    </div>
  );
}
