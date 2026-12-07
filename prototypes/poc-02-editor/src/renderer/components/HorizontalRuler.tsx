import type { Editor } from '@tiptap/core';
import { useEditorState } from '@tiptap/react';

interface HorizontalRulerProps {
  editor: Editor;
  width: number;
  leftMargin: number;
  rightMargin: number;
  zoom: number;
}

export default function HorizontalRuler({
  editor,
  width,
  leftMargin,
  rightMargin,
  zoom,
}: HorizontalRulerProps) {
  const attributes = useEditorState({
    editor,
    selector: ({ editor }) =>
      editor.getAttributes(editor.isActive('heading') ? 'heading' : 'paragraph'),
  });

  const leftIndent = Number(attributes['leftIndent'] ?? 0);

  const rightIndent = Number(attributes['rightIndent'] ?? 0);

  const firstLineIndent = Number(attributes['firstLineIndent'] ?? 0);

  const left = leftMargin + leftIndent;
  const right = width - rightMargin - rightIndent;
  const firstLine = left + firstLineIndent;

  const ticks = Array.from({ length: Math.floor(width) + 1 }, (_, index) => index);

  return (
    <div
      className="horizontal-ruler"
      style={{
        width: `${width}mm`,
        zoom: zoom / 100,
      }}
    >
      <svg
        viewBox={`0 0 ${width} 10`}
        width="100%"
        role="img"
        aria-label="Règle horizontale graduée en centimètres"
      >
        <rect width={width} height={10} fill="#20252e" />

        <rect x={leftMargin} width={width - leftMargin - rightMargin} height={10} fill="#39414d" />

        {ticks.map((tick) => (
          <g key={tick}>
            <line
              x1={tick}
              x2={tick}
              y1={10}
              y2={tick % 10 === 0 ? 5.5 : tick % 5 === 0 ? 7 : 8.5}
              stroke="#a2aab8"
              strokeWidth={0.15}
            />

            {tick % 10 === 0 && tick > 0 && tick < width - 3 && (
              <text x={tick} y={4} textAnchor="middle" fontSize={2.5} fill="#c4cbd6">
                {tick / 10}
              </text>
            )}
          </g>
        ))}

        <polygon
          points={`${firstLine - 1.5},0 ` + `${firstLine + 1.5},0 ` + `${firstLine},3`}
          fill="#d4af77"
        >
          <title>Retrait de première ligne</title>
        </polygon>

        <polygon points={`${left - 1.5},10 ` + `${left + 1.5},10 ` + `${left},7`} fill="#d4af77">
          <title>Retrait gauche</title>
        </polygon>

        <polygon points={`${right - 1.5},10 ` + `${right + 1.5},10 ` + `${right},7`} fill="#d4af77">
          <title>Retrait droit</title>
        </polygon>
      </svg>
    </div>
  );
}
