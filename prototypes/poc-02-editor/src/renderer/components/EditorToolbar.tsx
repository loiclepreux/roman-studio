import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';

import {
  Undo2,
  Redo2,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  List,
  ListOrdered,
  Quote,
  Heading1,
  Heading2,
  Pilcrow,
  RemoveFormatting,
} from 'lucide-react';

interface EditorToolbarProps {
  editor: Editor;
}

export default function EditorToolbar({ editor }: EditorToolbarProps) {
  const state = useEditorState({
    editor,

    selector: ({ editor }) => ({
      bold: editor.isActive('bold'),
      italic: editor.isActive('italic'),
      underline: editor.isActive('underline'),
      strike: editor.isActive('strike'),
      heading1: editor.isActive('heading', { level: 1 }),
      heading2: editor.isActive('heading', { level: 2 }),
      paragraph: editor.isActive('paragraph'),
      left: editor.isActive({ textAlign: 'left' }),
      center: editor.isActive({ textAlign: 'center' }),
      right: editor.isActive({ textAlign: 'right' }),
      justify: editor.isActive({ textAlign: 'justify' }),
      bulletList: editor.isActive('bulletList'),
      orderedList: editor.isActive('orderedList'),
      blockquote: editor.isActive('blockquote'),
      canUndo: editor.can().chain().focus().undo().run(),
      canRedo: editor.can().chain().focus().redo().run(),
    }),
  });

  const groups = [
    [
      {
        label: 'Annuler',
        icon: Undo2,
        disabled: !state.canUndo,
        action: () => editor.chain().focus().undo().run(),
      },
      {
        label: 'Rétablir',
        icon: Redo2,
        disabled: !state.canRedo,
        action: () => editor.chain().focus().redo().run(),
      },
    ],
    [
      {
        label: 'Paragraphe',
        icon: Pilcrow,
        active: state.paragraph,
        action: () => editor.chain().focus().setParagraph().run(),
      },
      {
        label: 'Titre 1',
        icon: Heading1,
        active: state.heading1,
        action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
      },
      {
        label: 'Titre 2',
        icon: Heading2,
        active: state.heading2,
        action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
      },
    ],
    [
      {
        label: 'Gras',
        icon: Bold,
        active: state.bold,
        action: () => editor.chain().focus().toggleBold().run(),
      },
      {
        label: 'Italique',
        icon: Italic,
        active: state.italic,
        action: () => editor.chain().focus().toggleItalic().run(),
      },
      {
        label: 'Souligné',
        icon: Underline,
        active: state.underline,
        action: () => editor.chain().focus().toggleUnderline().run(),
      },
      {
        label: 'Barré',
        icon: Strikethrough,
        active: state.strike,
        action: () => editor.chain().focus().toggleStrike().run(),
      },
    ],
    [
      {
        label: 'Aligner à gauche',
        icon: AlignLeft,
        active: state.left,
        action: () => editor.chain().focus().setTextAlign('left').run(),
      },
      {
        label: 'Centrer',
        icon: AlignCenter,
        active: state.center,
        action: () => editor.chain().focus().setTextAlign('center').run(),
      },
      {
        label: 'Aligner à droite',
        icon: AlignRight,
        active: state.right,
        action: () => editor.chain().focus().setTextAlign('right').run(),
      },
      {
        label: 'Justifier',
        icon: AlignJustify,
        active: state.justify,
        action: () => editor.chain().focus().setTextAlign('justify').run(),
      },
    ],
    [
      {
        label: 'Liste à puces',
        icon: List,
        active: state.bulletList,
        action: () => editor.chain().focus().toggleBulletList().run(),
      },
      {
        label: 'Liste numérotée',
        icon: ListOrdered,
        active: state.orderedList,
        action: () => editor.chain().focus().toggleOrderedList().run(),
      },
      {
        label: 'Citation',
        icon: Quote,
        active: state.blockquote,
        action: () => editor.chain().focus().toggleBlockquote().run(),
      },
      {
        label: 'Effacer la mise en forme',
        icon: RemoveFormatting,
        action: () => editor.chain().focus().unsetAllMarks().clearNodes().run(),
      },
    ],
  ];

  return (
    <div className="rich-editor-toolbar" role="group" aria-label="Mise en forme du texte">
      {groups.map((group, index) => (
        <div className="toolbar-group" key={index}>
          {group.map((item) => {
            const Icon = item.icon;

            const active = 'active' in item && Boolean(item.active);

            const disabled = 'disabled' in item && Boolean(item.disabled);

            return (
              <button
                key={item.label}
                type="button"
                className={active ? 'toolbar-button active' : 'toolbar-button'}
                title={item.label}
                aria-label={item.label}
                aria-pressed={'active' in item ? active : undefined}
                disabled={disabled}
                onMouseDown={(event) => event.preventDefault()}
                onClick={item.action}
              >
                <Icon size={18} strokeWidth={1.7} />
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
