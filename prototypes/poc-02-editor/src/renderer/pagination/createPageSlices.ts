import type { LineBoundary } from './measureLines';

export interface PageSlice {
  number: number;
  start: number;
  end: number;
  height: number;
}

function protectParagraph(
  start: number,
  end: number,
  limit: number,
  lines: readonly LineBoundary[],
): number {
  const paragraphs = new Map<number, LineBoundary[]>();

  for (const line of lines) {
    if (line.paragraphId === undefined) {
      continue;
    }

    if (line.top >= limit || line.bottom <= start) {
      continue;
    }

    const group = paragraphs.get(line.paragraphId) ?? [];

    group.push(line);
    paragraphs.set(line.paragraphId, group);
  }

  for (const group of paragraphs.values()) {
    const before = group.filter((line) => line.top < end);
    const after = group.filter((line) => line.top >= end);

    if (before.length === 0 || after.length === 0) {
      continue;
    }

    let candidate = end;

    // Orpheline : une seule ligne en bas de page.
    if (before.length === 1) {
      candidate = before[0]?.top ?? end;
    }

    // Veuve : une seule ligne sur la page suivante.
    else if (after.length === 1) {
      candidate =
        before.length >= 3 ? (before[before.length - 1]?.top ?? end) : (before[0]?.top ?? end);
    }

    // Empêche les pages vides et les boucles infinies.
    if (candidate > start + 1 && candidate <= end) {
      return candidate;
    }
  }

  return end;
}

export function createPageSlices(
  totalHeight: number,
  pageHeight: number,
  lines: readonly LineBoundary[],
  manualBreaks: readonly number[],
  protectWidowsAndOrphans = true,
): PageSlice[] {
  if (
    !Number.isFinite(totalHeight) ||
    totalHeight < 0 ||
    !Number.isFinite(pageHeight) ||
    pageHeight <= 1
  ) {
    throw new RangeError('Dimensions de pagination invalides.');
  }

  const breaks = manualBreaks
    .filter((value) => Number.isFinite(value) && value >= 0 && value <= totalHeight)
    .sort((a, b) => a - b);

  const pages: PageSlice[] = [];

  let start = 0;

  function addPage(end: number): void {
    pages.push({
      number: pages.length + 1,
      start,
      end,
      height: Math.max(0, end - start),
    });

    start = end;
  }

  function paginateUntil(limit: number): void {
    while (limit - start > pageHeight) {
      const target = start + pageHeight;

      const crossingLine = lines.find((line) => line.top < target && line.bottom > target);

      let end = crossingLine && crossingLine.top > start + 1 ? crossingLine.top : target;

      if (protectWidowsAndOrphans) {
        end = protectParagraph(start, end, limit, lines);
      }

      addPage(end);
    }
  }

  for (const boundary of breaks) {
    paginateUntil(boundary);
    addPage(boundary);
  }

  paginateUntil(totalHeight);
  addPage(totalHeight);

  return pages;
}
