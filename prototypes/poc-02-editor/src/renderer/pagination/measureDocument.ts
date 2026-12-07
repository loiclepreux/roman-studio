import type { Editor } from '@tiptap/core';

export interface MeasuredBlock {
  position: number;
  type: string;
  top: number;
  bottom: number;
  height: number;
  manualBreak: boolean;
}

export interface DocumentMeasurement {
  blocks: MeasuredBlock[];
  totalHeight: number;
}

export function measureDocument(editor: Editor, zoom: number): DocumentMeasurement {
  const root = editor.view.dom;
  const rootRect = root.getBoundingClientRect();

  const scale = zoom / 100;

  if (!Number.isFinite(scale) || scale <= 0) {
    throw new RangeError('Zoom invalide.');
  }

  const blocks: MeasuredBlock[] = [];

  editor.state.doc.forEach((node, offset) => {
    const element = editor.view.nodeDOM(offset);

    if (!(element instanceof HTMLElement)) {
      return;
    }

    const rect = element.getBoundingClientRect();

    blocks.push({
      position: offset,
      type: node.type.name,
      top: (rect.top - rootRect.top) / scale,
      bottom: (rect.bottom - rootRect.top) / scale,
      height: rect.height / scale,
      manualBreak: node.type.name === 'pageBreak',
    });
  });

  return {
    blocks,
    totalHeight: rootRect.height / scale,
  };
}
