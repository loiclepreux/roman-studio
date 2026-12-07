import type { PageSlice } from '../pagination/createPageSlices';
import { useState } from 'react';

import { usePageLayout } from '../contexts/PageLayoutContext';

import { paperFormats } from '../models/pageLayout';

import { createLayoutMetrics, resolveMargins } from '../pagination/pageMetrics';

export default function PageMap({
  pages,
  pageOffset,
}: {
  pages: readonly PageSlice[];
  pageOffset: number;
}) {
  const { layout } = usePageLayout();

  const format = paperFormats[layout.paperFormat];

  const [visible, setVisible] = useState(false);

  const metrics = createLayoutMetrics(format.width, format.height, layout);

  return (
    <div className="page-map">
      <div className="page-map-header">
        <button
          type="button"
          className="view-button"
          aria-expanded={visible}
          onClick={() => setVisible((previous) => !previous)}
        >
          {visible ? 'Masquer les miniatures' : 'Afficher les miniatures'}
        </button>

        <span>{pages.length} page(s) calculée(s)</span>
      </div>

      {visible && (
        <div className="page-map-list">
          {pages.map((page) => (
            <div className="page-map-item" key={page.number}>
              <div
                className="page-thumbnail"
                style={{
                  aspectRatio: format.width / format.height,
                  padding: `${(resolveMargins(layout, pageOffset + page.number).top / format.width) * 100}% ${(resolveMargins(layout, pageOffset + page.number).right / format.width) * 100}% ${(resolveMargins(layout, pageOffset + page.number).bottom / format.width) * 100}% ${(resolveMargins(layout, pageOffset + page.number).left / format.width) * 100}%`,
                }}
              >
                <div className="page-thumbnail-content">
                  <div
                    className="page-thumbnail-block"
                    style={{
                      height: `${Math.min(100, (page.height / metrics.contentHeight) * 100)}%`,
                    }}
                  />
                </div>
              </div>

              <span>
                Page{' '}
                {page.number +
                  (layout.continuousNumbering ? pageOffset : 0) +
                  layout.firstPageNumber -
                  1}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
