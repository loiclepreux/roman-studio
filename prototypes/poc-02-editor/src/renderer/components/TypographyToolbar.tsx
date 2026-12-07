import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';

interface TypographyToolbarProps {
  editor: Editor;
}

const fonts = [
  'Georgia',
  'Times New Roman',
  'Garamond',
  'Palatino Linotype',
  'Arial',
  'Calibri',
  'Cambria',
  'Verdana',
  'Tahoma',
  'Segoe UI',
  'Courier New',
];

const fontSizes = [8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 22, 24, 28, 32, 36, 48, 72];

export default function TypographyToolbar({ editor }: TypographyToolbarProps) {
  const state = useEditorState({
    editor,
    selector: ({ editor }) => ({
      fontFamily: editor.getAttributes('textStyle')['fontFamily'] ?? '',

      fontSize: editor.getAttributes('textStyle')['fontSize'] ?? '',

      color: editor.getAttributes('textStyle')['color'] ?? '#302b25',

      highlight: editor.getAttributes('highlight')['color'] ?? '#fff176',
    }),
  });

  return (
    <div className="typography-toolbar" role="group" aria-label="Typographie">
      <label className="typography-control">
        <span>Police</span>

        <select
          value={state.fontFamily}
          onChange={(event) => {
            const value = event.target.value;

            if (value) {
              editor.chain().focus().setFontFamily(value).run();
            } else {
              editor.chain().focus().unsetFontFamily().run();
            }
          }}
        >
          <option value="">Par défaut</option>

          {fonts.map((font) => (
            <option key={font} value={font}>
              {font}
            </option>
          ))}
        </select>
      </label>

      <label className="typography-control">
        <span>Taille</span>

        <select
          value={state.fontSize}
          onChange={(event) => {
            const value = event.target.value;

            if (value) {
              editor.chain().focus().setFontSize(value).run();
            } else {
              editor.chain().focus().unsetFontSize().run();
            }
          }}
        >
          <option value="">Par défaut</option>

          {fontSizes.map((size) => (
            <option key={size} value={`${size}pt`}>
              {size} pt
            </option>
          ))}
        </select>
      </label>

      <label className="typography-control">
        <span>Texte</span>

        <input
          type="color"
          aria-label="Couleur du texte"
          value={/^#[0-9a-f]{6}$/iu.test(state.color) ? state.color : '#302b25'}
          onChange={(event) => editor.chain().focus().setColor(event.target.value).run()}
        />
      </label>

      <label className="typography-control">
        <span>Surlignage</span>

        <input
          type="color"
          aria-label="Couleur du surlignage"
          value={/^#[0-9a-f]{6}$/iu.test(state.highlight) ? state.highlight : '#fff176'}
          onChange={(event) =>
            editor.chain().focus().setHighlight({ color: event.target.value }).run()
          }
        />
      </label>

      <button
        type="button"
        className="typography-reset"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => editor.chain().focus().unsetColor().run()}
      >
        Couleur par défaut
      </button>

      <button
        type="button"
        className="typography-reset"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => editor.chain().focus().unsetHighlight().run()}
      >
        Retirer le surlignage
      </button>
    </div>
  );
}
