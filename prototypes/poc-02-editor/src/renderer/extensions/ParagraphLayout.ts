import { Extension } from '@tiptap/core';

export interface ParagraphLayoutAttributes {
  firstLineIndent: number;
  leftIndent: number;
  rightIndent: number;
  spacingBefore: number;
  spacingAfter: number;
  paragraphLineHeight: number;
}

const definitions = [
  ['firstLineIndent', 'text-indent', 'mm', 0, 0, 30],
  ['leftIndent', 'margin-left', 'mm', 0, 0, 30],
  ['rightIndent', 'margin-right', 'mm', 0, 0, 30],
  ['spacingBefore', 'margin-top', 'pt', 0, 0, 48],
  ['spacingAfter', 'margin-bottom', 'pt', 6, 0, 48],
  ['paragraphLineHeight', 'line-height', '', 1.5, 1, 3],
] as const;

export const ParagraphLayout = Extension.create({
  name: 'paragraphLayout',

  addGlobalAttributes() {
    return [
      {
        types: ['paragraph', 'heading'],

        attributes: Object.fromEntries(
          definitions.map(([name, property, unit, fallback, min, max]) => [
            name,
            {
              default: fallback,

              parseHTML: (element: HTMLElement) => {
                const raw = element.getAttribute(`data-${property}`);

                if (raw === null || raw.trim() === '') {
                  return fallback;
                }

                const value = Number(raw);

                return Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
              },

              renderHTML: (attributes: Record<string, unknown>) => {
                const raw = attributes[name];

                const value =
                  typeof raw === 'number' && Number.isFinite(raw)
                    ? Math.min(max, Math.max(min, raw))
                    : fallback;

                return {
                  [`data-${property}`]: String(value),
                  style: `${property}: ${value}${unit}`,
                };
              },
            },
          ]),
        ),
      },
    ];
  },
});
