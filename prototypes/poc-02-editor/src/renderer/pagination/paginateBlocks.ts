import type { MeasuredBlock } from './measureDocument';

export interface PageFragment {
  position: number;
  type: string;
  offset: number;
  height: number;
  continuation: boolean;
}

export interface PaginatedPage {
  number: number;
  fragments: PageFragment[];
  usedHeight: number;
}

export function paginateBlocks(
  blocks: readonly MeasuredBlock[],
  contentHeight: number,
): PaginatedPage[] {
  if (!Number.isFinite(contentHeight) || contentHeight <= 0) {
    throw new RangeError('Hauteur de page invalide.');
  }

  const pages: PaginatedPage[] = [];

  function createPage(): PaginatedPage {
    const page: PaginatedPage = {
      number: pages.length + 1,
      fragments: [],
      usedHeight: 0,
    };

    pages.push(page);

    return page;
  }

  let currentPage = createPage();
  let previousBottom = 0;

  for (const block of blocks) {
    if (
      !Number.isFinite(block.height) ||
      !Number.isFinite(block.top) ||
      !Number.isFinite(block.bottom) ||
      block.height < 0
    ) {
      throw new RangeError('Mesure de bloc invalide.');
    }

    if (block.manualBreak) {
      currentPage = createPage();
      previousBottom = block.bottom;
      continue;
    }

    let gap = Math.max(0, block.top - previousBottom);

    previousBottom = block.bottom;

    if (currentPage.usedHeight > 0 && gap + block.height > contentHeight - currentPage.usedHeight) {
      currentPage = createPage();
      gap = 0;
    }

    if (currentPage.usedHeight === 0) {
      gap = 0;
    }

    currentPage.usedHeight += gap;

    let remaining = block.height;
    let offset = 0;

    while (remaining > 0.001) {
      const available = contentHeight - currentPage.usedHeight;

      if (available <= 0.001) {
        currentPage = createPage();
        continue;
      }

      const height = Math.min(remaining, available);

      currentPage.fragments.push({
        position: block.position,
        type: block.type,
        offset,
        height,
        continuation: offset > 0,
      });

      currentPage.usedHeight += height;

      offset += height;
      remaining -= height;

      if (remaining > 0.001) {
        currentPage = createPage();
      }
    }
  }

  return pages;
}
