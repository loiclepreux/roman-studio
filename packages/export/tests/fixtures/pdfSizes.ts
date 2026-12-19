/**
 * Tailles de police relues dans un PDF, par texte (essais L09.03 ;
 * CA-056.01) : pdf.js, comme le validateur.
 */
import '../../src/pdf/polyfill.ts';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

export async function pdfTextSizes(bytes: Buffer): Promise<Map<string, number>> {
  const document = await getDocument({ data: new Uint8Array(bytes), isEvalSupported: false })
    .promise;
  const sizes = new Map<string, number>();

  for (let number = 1; number <= document.numPages; number += 1) {
    const content = await (await document.getPage(number)).getTextContent();

    for (const item of content.items) {
      if ('str' in item && item.str.trim() !== '') {
        const [a = 0, b = 0] = item.transform as number[];
        sizes.set(item.str.trim(), Math.round(Math.hypot(a, b)));
      }
    }
  }

  await document.destroy();
  return sizes;
}
