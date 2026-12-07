export interface LineBoundary {
  top: number;
  bottom: number;
  paragraphId?: number | undefined;
}

export function measureLines(element: HTMLElement): LineBoundary[] {
  const origin = element.getBoundingClientRect();
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);

  const lines: LineBoundary[] = [];
  const paragraphs = new Map<Element, number>();

  let node = walker.nextNode();

  while (node) {
    if (node.textContent?.trim()) {
      const parent = node.parentElement;

      const paragraph = parent?.closest('p, h1, h2, h3, h4, h5, h6, li, pre') ?? parent;

      let paragraphId: number | undefined;

      if (paragraph) {
        if (!paragraphs.has(paragraph)) {
          paragraphs.set(paragraph, paragraphs.size + 1);
        }

        paragraphId = paragraphs.get(paragraph);
      }

      const range = document.createRange();

      range.selectNodeContents(node);

      for (const rect of range.getClientRects()) {
        if (rect.width <= 0 || rect.height <= 0) {
          continue;
        }

        const top = rect.top - origin.top;
        const bottom = rect.bottom - origin.top;

        const existing = lines.find(
          (line) =>
            line.paragraphId === paragraphId && top < line.bottom - 1 && bottom > line.top + 1,
        );

        if (existing) {
          existing.top = Math.min(existing.top, top);
          existing.bottom = Math.max(existing.bottom, bottom);
        } else {
          lines.push({
            top,
            bottom,
            paragraphId,
          });
        }
      }
    }

    node = walker.nextNode();
  }

  return lines.sort((a, b) => a.top - b.top);
}
