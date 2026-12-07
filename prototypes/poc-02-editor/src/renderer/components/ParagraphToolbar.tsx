import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';

import type { ParagraphLayoutAttributes } from '../extensions/ParagraphLayout';

interface ParagraphToolbarProps {
  editor: Editor;
}

const controls = [
  {
    key: 'firstLineIndent',
    label: 'Première ligne',
    unit: 'mm',
    min: 0,
    max: 30,
    step: 1,
    fallback: 0,
  },
  {
    key: 'leftIndent',
    label: 'Retrait gauche',
    unit: 'mm',
    min: 0,
    max: 30,
    step: 1,
    fallback: 0,
  },
  {
    key: 'rightIndent',
    label: 'Retrait droit',
    unit: 'mm',
    min: 0,
    max: 30,
    step: 1,
    fallback: 0,
  },
  {
    key: 'spacingBefore',
    label: 'Avant',
    unit: 'pt',
    min: 0,
    max: 48,
    step: 2,
    fallback: 0,
  },
  {
    key: 'spacingAfter',
    label: 'Après',
    unit: 'pt',
    min: 0,
    max: 48,
    step: 2,
    fallback: 6,
  },
  {
    key: 'paragraphLineHeight',
    label: 'Interligne',
    unit: '',
    min: 1,
    max: 3,
    step: 0.25,
    fallback: 1.5,
  },
] as const;

export default function ParagraphToolbar({ editor }: ParagraphToolbarProps) {
  const state = useEditorState({
    editor,

    selector: ({ editor }) =>
      editor.getAttributes(editor.isActive('heading') ? 'heading' : 'paragraph'),
  });

  function updateLayout(key: keyof ParagraphLayoutAttributes, value: number): void {
    const nodeType = editor.isActive('heading') ? 'heading' : 'paragraph';

    editor
      .chain()
      .focus()
      .updateAttributes(nodeType, {
        [key]: value,
      })
      .run();
  }

  return (
    <div className="paragraph-toolbar" role="group" aria-label="Réglages des paragraphes">
      {controls.map((control) => (
        <label className="paragraph-control" key={control.key}>
          <span>{control.label}</span>

          <select
            value={Number(state[control.key] ?? control.fallback)}
            onChange={(event) => updateLayout(control.key, Number(event.target.value))}
          >
            {Array.from(
              {
                length: Math.floor((control.max - control.min) / control.step) + 1,
              },
              (_, index) => {
                const value = control.min + index * control.step;

                return (
                  <option key={value} value={value}>
                    {value} {control.unit}
                  </option>
                );
              },
            )}
          </select>
        </label>
      ))}

      <button
        type="button"
        className="typography-reset"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          const nodeType = editor.isActive('heading') ? 'heading' : 'paragraph';

          editor
            .chain()
            .focus()
            .updateAttributes(nodeType, {
              firstLineIndent: 0,
              leftIndent: 0,
              rightIndent: 0,
              spacingBefore: 0,
              spacingAfter: 6,
              paragraphLineHeight: 1.5,
            })
            .run();
        }}
      >
        Réinitialiser le paragraphe
      </button>
    </div>
  );
}
