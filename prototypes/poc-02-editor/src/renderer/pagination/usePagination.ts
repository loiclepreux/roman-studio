import { useEffect, useState } from 'react';

import type { Editor } from '@tiptap/core';

import { createPageMetrics } from './pageMetrics';
import { measureDocument } from './measureDocument';
import { estimatePages } from './estimatePages';

import type { PaginationEstimate } from './estimatePages';

export function usePagination(
  editor: Editor | null,
  width: number,
  height: number,
  margin: number,
  zoom: number,
): PaginationEstimate {
  const [estimate, setEstimate] = useState<PaginationEstimate>({
    pageCount: 1,
    manualBreakCount: 0,
    oversizedBlockCount: 0,
  });

  useEffect(() => {
    if (!editor || editor.isDestroyed) {
      return;
    }

    let frame = 0;

    const metrics = createPageMetrics(width, height, margin);

    function refresh(): void {
      cancelAnimationFrame(frame);

      frame = requestAnimationFrame(() => {
        if (!editor || editor.isDestroyed) {
          return;
        }

        const measurement = measureDocument(editor, zoom);

        const next = estimatePages(measurement, metrics.contentHeight);

        setEstimate((previous) => {
          if (
            previous.pageCount === next.pageCount &&
            previous.manualBreakCount === next.manualBreakCount &&
            previous.oversizedBlockCount === next.oversizedBlockCount
          ) {
            return previous;
          }

          return next;
        });
      });
    }

    const observer = new ResizeObserver(refresh);

    observer.observe(editor.view.dom);

    editor.on('update', refresh);

    refresh();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      editor.off('update', refresh);
    };
  }, [editor, width, height, margin, zoom]);

  return estimate;
}
