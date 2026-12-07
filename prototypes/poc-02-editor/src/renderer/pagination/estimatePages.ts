import type { DocumentMeasurement } from './measureDocument';

export interface PaginationEstimate {
  pageCount: number;
  manualBreakCount: number;
  oversizedBlockCount: number;
}

export function estimatePages(
  measurement: DocumentMeasurement,
  contentHeight: number,
): PaginationEstimate {
  if (!Number.isFinite(contentHeight) || contentHeight <= 0) {
    throw new RangeError('Hauteur de page invalide.');
  }

  let pageCount = 1;
  let manualBreakCount = 0;
  let oversizedBlockCount = 0;

  let segmentStart = 0;
  let segmentEnd = 0;

  for (const block of measurement.blocks) {
    if (block.manualBreak) {
      const height = Math.max(0, segmentEnd - segmentStart);

      pageCount += Math.max(0, Math.ceil(height / contentHeight) - 1);

      pageCount += 1;
      manualBreakCount += 1;

      segmentStart = block.bottom;
      segmentEnd = block.bottom;

      continue;
    }

    if (block.height > contentHeight) {
      oversizedBlockCount += 1;
    }

    segmentEnd = Math.max(segmentEnd, block.bottom);
  }

  const remainingHeight = Math.max(0, segmentEnd - segmentStart);

  pageCount += Math.max(0, Math.ceil(remainingHeight / contentHeight) - 1);

  return {
    pageCount,
    manualBreakCount,
    oversizedBlockCount,
  };
}
