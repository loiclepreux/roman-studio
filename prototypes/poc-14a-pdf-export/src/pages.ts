/**
 * Lecture page par page (niveaux 2 à 4 du validateur) : extraction des
 * glyphes et rendu visuel, répartis sur plusieurs fils (TECH-037) quand
 * le document est long. Le résultat ne dépend pas de la répartition.
 */
import { availableParallelism } from 'node:os';
import { Worker } from 'node:worker_threads';

import type { PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';

import { mmToPt, PAGE } from './config.ts';
import { extractPage, openPdf, type PageContent } from './extract.ts';

export interface Ink {
  /** Pixels encrés (demi-échelle). */
  ink: number;
  /** Pixels encrés hors de la zone imprimable horizontale. */
  outside: number;
}

export interface InspectedPage {
  content: PageContent | null;
  ink: Ink | null;
  error: string | null;
}

/** Demi-échelle (36 ppp) : un pixel vaut 2 pt ; tolérance d'un pixel. */
const SCALE = 0.5;

async function inkOf(doc: PDFDocumentProxy, number: number): Promise<Ink> {
  const page = await doc.getPage(number);
  const viewport = page.getViewport({ scale: SCALE });
  const factory = (
    doc as unknown as {
      canvasFactory: {
        create(
          w: number,
          h: number,
        ): {
          canvas: unknown;
          context: {
            getImageData(x: number, y: number, w: number, h: number): { data: Uint8ClampedArray };
          };
        };
      };
    }
  ).canvasFactory;
  const width = Math.ceil(viewport.width);
  const height = Math.ceil(viewport.height);
  const { canvas, context } = factory.create(width, height);
  await page.render({ canvasContext: context as never, viewport, canvas: canvas as never }).promise;
  const data = context.getImageData(0, 0, width, height).data;
  const left = mmToPt(PAGE.margins.left) * SCALE - 1;
  const right = width - mmToPt(PAGE.margins.right) * SCALE + 1;
  let ink = 0;
  let outside = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const offset = (y * width + x) * 4;
      if (
        (data[offset] ?? 255) < 200 ||
        (data[offset + 1] ?? 255) < 200 ||
        (data[offset + 2] ?? 255) < 200
      ) {
        ink += 1;
        if (x < left || x > right) outside += 1;
      }
    }
  }
  page.cleanup();
  return { ink, outside };
}

export async function inspectRange(
  bytes: Uint8Array,
  first: number,
  last: number,
  visual: boolean,
): Promise<InspectedPage[]> {
  const doc = await openPdf(bytes);
  const out: InspectedPage[] = [];
  try {
    for (let number = first; number <= last; number += 1) {
      try {
        const content = await extractPage(doc, number);
        out.push({ content, ink: visual ? await inkOf(doc, number) : null, error: null });
      } catch (error) {
        out.push({
          content: null,
          ink: null,
          error: error instanceof Error ? error.name : 'erreur',
        });
      }
    }
  } finally {
    await doc.destroy();
  }
  return out;
}

export async function inspectPages(
  bytes: Uint8Array,
  count: number,
  visual: boolean,
): Promise<InspectedPage[]> {
  const configured = Number(process.env['POC14A_PAGE_WORKERS'] ?? 0);
  const workers = Math.min(
    configured > 0 ? configured : Math.max(1, availableParallelism() - 1),
    8,
    Math.ceil(count / 40),
  );
  if (workers <= 1) return inspectRange(bytes, 1, count, visual);
  const size = Math.ceil(count / workers);
  const ranges = Array.from(
    { length: workers },
    (_, index) => [index * size + 1, Math.min(count, (index + 1) * size)] as const,
  ).filter(([first, last]) => first <= last);
  const parts = await Promise.all(
    ranges.map(
      ([first, last]) =>
        new Promise<InspectedPage[]>((resolve, reject) => {
          const worker = new Worker(new URL('./pageWorker.ts', import.meta.url), {
            workerData: { bytes, first, last, visual },
          });
          worker.once('message', (message: InspectedPage[]) => {
            resolve(message);
            void worker.terminate();
          });
          worker.once('error', reject);
          worker.once('exit', (code) => {
            if (code !== 0) reject(new Error(`Lecteur de pages arrêté (code ${String(code)}).`));
          });
        }),
    ),
  );
  return parts.flat();
}
