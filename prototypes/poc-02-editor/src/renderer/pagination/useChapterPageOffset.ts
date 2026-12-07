import { useLayoutEffect, useRef, useState } from 'react';
import { Editor } from '@tiptap/core';
import type { Chapter } from '../models/manuscript';
import { usePageLayout } from '../contexts/PageLayoutContext';
import { paperFormats } from '../models/pageLayout';
import { createLayoutMetrics } from './pageMetrics';
import { createDocument, createEditorExtensions } from './editorSchema';
import { measureLines } from './measureLines';
import type { PageSlice } from './createPageSlices';
import { createPageSlices } from './createPageSlices';

export interface ChapterPagination {
  pages: PageSlice[];
  source: HTMLElement;
}
export function useManuscriptPagination(
  chapters: readonly Chapter[],
  activeIndex: number,
  enabled: boolean,
): { pageOffset: number; active: ChapterPagination | undefined; total: number } {
  const { layout } = usePageLayout();
  const {
    paperFormat,
    margin,
    mirrorMargins,
    innerMargin,
    outerMargin,
    topMargin,
    bottomMargin,
    protectWidowsAndOrphans,
  } = layout;
  const [results, setResults] = useState<ChapterPagination[]>([]);
  const cache = useRef(
    new Map<string, { chapter: Chapter; index: number; result: ChapterPagination }>(),
  );
  const signature = useRef('');
  useLayoutEffect(() => {
    if (!enabled) {
      setResults([]);
      return;
    }
    const format = paperFormats[paperFormat];
    const metrics = createLayoutMetrics(format.width, format.height, layout);
    const key = JSON.stringify([
      metrics.contentWidth,
      metrics.contentHeight,
      protectWidowsAndOrphans,
    ]);
    if (signature.current !== key) {
      cache.current.clear();
      signature.current = key;
    }
    const host = document.createElement('div');
    host.className = 'preview-measurement-host';
    host.inert = true;
    host.setAttribute('aria-hidden', 'true');
    document.body.append(host);
    function refresh() {
      const next: ChapterPagination[] = [];
      const ids = new Set(chapters.map((chapter) => chapter.id));
      for (const id of cache.current.keys()) if (!ids.has(id)) cache.current.delete(id);
      for (const [index, chapter] of chapters.entries()) {
        const cached = cache.current.get(chapter.id);
        if (cached && cached.chapter === chapter && cached.index === index) {
          next.push(cached.result);
          continue;
        }
        const element = document.createElement('div');
        element.className = 'preview-measurement';
        element.style.width = `${metrics.contentWidth}px`;
        const number = document.createElement('span');
        number.className = 'chapter-number';
        number.textContent = `CHAPITRE ${index + 1}`;
        const title = document.createElement('div');
        title.className = 'chapter-title';
        title.textContent = chapter.title || 'Titre du chapitre';
        const content = document.createElement('div');
        content.className = 'preview-measurement-text';
        element.append(number, title, content);
        host.append(element);
        const editor = new Editor({
          element: document.createElement('div'),
          extensions: createEditorExtensions(),
          content: chapter.richContent ?? createDocument(chapter.content),
          editorProps: { attributes: { class: 'rich-text-content', spellcheck: 'false' } },
        });
        try {
          const copy = editor.view.dom.cloneNode(true) as HTMLElement;
          copy.setAttribute('contenteditable', 'false');
          copy.removeAttribute('tabindex');
          content.append(copy);
          const origin = element.getBoundingClientRect();
          const breaks = Array.from(element.querySelectorAll('[data-page-break]')).map(
            (item) => item.getBoundingClientRect().top - origin.top,
          );
          const pages = createPageSlices(
            origin.height,
            metrics.contentHeight,
            measureLines(element),
            breaks,
            protectWidowsAndOrphans,
          );
          const result = { pages, source: element.cloneNode(true) as HTMLElement };
          cache.current.set(chapter.id, { chapter, index, result });
          next.push(result);
        } finally {
          editor.destroy();
          element.remove();
        }
      }
      setResults(next);
    }
    try {
      refresh();
    } catch (error) {
      host.remove();
      throw error;
    }
    function fontsChanged() {
      cache.current.clear();
      refresh();
    }
    document.fonts.addEventListener('loadingdone', fontsChanged);
    return () => {
      document.fonts.removeEventListener('loadingdone', fontsChanged);
      host.remove();
    };
  }, [
    chapters,
    enabled,
    paperFormat,
    margin,
    mirrorMargins,
    innerMargin,
    outerMargin,
    topMargin,
    bottomMargin,
    protectWidowsAndOrphans,
  ]);
  return {
    pageOffset: results.slice(0, activeIndex).reduce((sum, result) => sum + result.pages.length, 0),
    active: results[activeIndex],
    total: results.reduce((sum, result) => sum + result.pages.length, 0),
  };
}
