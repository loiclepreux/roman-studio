import type { ChapterPagination } from '../pagination/useChapterPageOffset';
import PageFooter from './PageFooter';
import PageHeader from './PageHeader';
import { useLayoutEffect, useRef, useState } from 'react';

import { usePageLayout } from '../contexts/PageLayoutContext';
import { paperFormats } from '../models/pageLayout';

import { createLayoutMetrics, pageMarginsPx } from '../pagination/pageMetrics';

interface PaginatedPreviewProps {
  pageOffset: number;
  manuscriptTitle: string;
  chapterTitle: string;
  pagination: ChapterPagination | undefined;
}

function PreviewContent({ source }: { source: HTMLElement | null }) {
  const container = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const target = container.current;

    if (!target || !source) {
      return;
    }

    const copy = source.cloneNode(true) as HTMLElement;

    copy.removeAttribute('id');

    copy.querySelectorAll('[id]').forEach((element) => element.removeAttribute('id'));

    copy.querySelectorAll('input').forEach((element) => {
      const replacement = document.createElement('div');

      replacement.className = element.className;
      replacement.textContent = element.value;

      element.replaceWith(replacement);
    });

    copy.querySelectorAll('[contenteditable]').forEach((element) => {
      element.setAttribute('contenteditable', 'false');
    });

    target.replaceChildren(copy);

    return () => {
      target.replaceChildren();
    };
  }, [source]);

  return <div ref={container} className="preview-copy" inert />;
}

export default function PaginatedPreview({
  pagination,
  pageOffset,
  manuscriptTitle,
  chapterTitle,
}: PaginatedPreviewProps) {
  const { layout } = usePageLayout();
  const [facingPages, setFacingPages] = useState(false);

  const format = paperFormats[layout.paperFormat];

  const metrics = createLayoutMetrics(format.width, format.height, layout);

  const pages = pagination?.pages ?? [];
  const source = pagination?.source ?? null;

  return (
    <div className="paginated-preview">
      <div className="preview-page-count">{pages.length} page(s) — Aperçu du chapitre</div>

      <div className="book-display-controls">
        <button
          type="button"
          className={!facingPages ? 'view-button active' : 'view-button'}
          aria-pressed={!facingPages}
          onClick={() => setFacingPages(false)}
        >
          Page simple
        </button>
        <button
          type="button"
          className={facingPages ? 'view-button active' : 'view-button'}
          aria-pressed={facingPages}
          onClick={() => setFacingPages(true)}
        >
          Double page
        </button>
      </div>

      <div
        className={facingPages ? 'book-spread-grid' : 'book-single-grid'}
        style={{
          gridTemplateColumns: facingPages
            ? `repeat(2, ${(metrics.width * layout.zoom) / 100}px)`
            : undefined,
        }}
      >
        {pages.map((page) => (
          <article
            key={page.number}
            className="preview-page"
            data-physical-page={pageOffset + page.number}
            aria-label={`Page ${page.number + (layout.continuousNumbering ? pageOffset : 0) + layout.firstPageNumber - 1}`}
            style={{
              width: metrics.width,
              height: metrics.height,
              padding: `${pageMarginsPx(layout, pageOffset + page.number).top}px ${pageMarginsPx(layout, pageOffset + page.number).right}px ${pageMarginsPx(layout, pageOffset + page.number).bottom}px ${pageMarginsPx(layout, pageOffset + page.number).left}px`,
              zoom: layout.zoom / 100,
              gridColumn: facingPages ? ((pageOffset + page.number) % 2 === 0 ? 1 : 2) : undefined,
            }}
          >
            <PageHeader
              settings={layout.header}
              manuscriptTitle={manuscriptTitle}
              chapterTitle={chapterTitle}
              pageNumber={page.number}
              margins={pageMarginsPx(layout, pageOffset + page.number)}
            />

            <div
              className="preview-page-viewport"
              style={{
                height: page.height,
                width: metrics.contentWidth,
              }}
            >
              <div
                className="preview-page-offset"
                style={{
                  transform: `translateY(-${page.start}px)`,
                }}
              >
                <PreviewContent source={source} />
              </div>
            </div>

            <PageFooter
              settings={layout.footer}
              manuscriptTitle={manuscriptTitle}
              chapterTitle={chapterTitle}
              chapterPageNumber={page.number}
              pageNumber={
                page.number +
                (layout.continuousNumbering ? pageOffset : 0) +
                layout.firstPageNumber -
                1
              }
              margins={pageMarginsPx(layout, pageOffset + page.number)}
            />
          </article>
        ))}
      </div>
    </div>
  );
}
