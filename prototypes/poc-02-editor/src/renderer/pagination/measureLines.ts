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
  // Lignes d'un même paragraphe, dans l'ordre : une nouvelle zone de texte
  // ne peut prolonger que l'une des dernières lignes de son paragraphe.
  const linesByParagraph = new Map<number | undefined, LineBoundary[]>();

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

        const candidates = linesByParagraph.get(paragraphId) ?? [];
        let existing: LineBoundary | undefined;

        for (
          let index = candidates.length - 1;
          index >= Math.max(0, candidates.length - 3);
          index -= 1
        ) {
          const line = candidates[index];

          if (line && top < line.bottom - 1 && bottom > line.top + 1) {
            existing = line;
            break;
          }
        }

        if (existing) {
          existing.top = Math.min(existing.top, top);
          existing.bottom = Math.max(existing.bottom, bottom);
        } else {
          const line = { top, bottom, paragraphId };
          lines.push(line);
          candidates.push(line);
          linesByParagraph.set(paragraphId, candidates);
        }
      }
    }

    node = walker.nextNode();
  }

  return lines.sort((a, b) => a.top - b.top);
}
