/**
 * Extraction indépendante au niveau des glyphes (validateur, TECH-022).
 *
 * PDF.js `getTextContent` fusionne les espaces : il ne permet pas de
 * vérifier les espaces significatifs. On relit donc la liste
 * d'opérations de chaque page : chaque glyphe avec son caractère, sa
 * position, son avance, sa taille, sa police (incorporée ou non), son
 * mode de rendu et sa couleur ; les rectangles remplis (soulignés,
 * barrés, surlignages, bordures), les images et les zones de découpe.
 * Coordonnées en points PDF, origine en bas à gauche.
 */
import { readFile } from 'node:fs/promises';

import { getDocument, OPS, type PDFDocumentProxy } from 'pdfjs-dist/legacy/build/pdf.mjs';

export interface Glyph {
  u: string;
  x: number;
  y: number;
  /** Avance horizontale en points. */
  w: number;
  size: number;
  font: string;
  embedded: boolean;
  bold: boolean;
  italic: boolean;
  invisible: boolean;
  color: string;
  clip: Box | null;
}

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export interface FilledRect extends Box {
  color: string;
}

export interface PageContent {
  number: number;
  width: number;
  height: number;
  rotate: number;
  glyphs: Glyph[];
  rects: FilledRect[];
  images: Box[];
}

type Matrix = [number, number, number, number, number, number];

const multiply = (a: Matrix, b: Matrix): Matrix => [
  a[0] * b[0] + a[1] * b[2],
  a[0] * b[1] + a[1] * b[3],
  a[2] * b[0] + a[3] * b[2],
  a[2] * b[1] + a[3] * b[3],
  a[4] * b[0] + a[5] * b[2] + b[4],
  a[4] * b[1] + a[5] * b[3] + b[5],
];

function apply(m: Matrix, x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

function boxOf(m: Matrix, minMax: ArrayLike<number>): Box {
  const corners = [
    apply(m, minMax[0] ?? 0, minMax[1] ?? 0),
    apply(m, minMax[2] ?? 0, minMax[1] ?? 0),
    apply(m, minMax[0] ?? 0, minMax[3] ?? 0),
    apply(m, minMax[2] ?? 0, minMax[3] ?? 0),
  ];
  return {
    x0: Math.min(...corners.map((c) => c[0])),
    y0: Math.min(...corners.map((c) => c[1])),
    x1: Math.max(...corners.map((c) => c[0])),
    y1: Math.max(...corners.map((c) => c[1])),
  };
}

function intersect(a: Box | null, b: Box): Box {
  if (!a) return b;
  return {
    x0: Math.max(a.x0, b.x0),
    y0: Math.max(a.y0, b.y0),
    x1: Math.min(a.x1, b.x1),
    y1: Math.min(a.y1, b.y1),
  };
}

function colorOf(args: unknown[]): string {
  const first = args[0];
  if (typeof first === 'string') return first.toLowerCase();
  if (typeof first === 'number' && args.length >= 3)
    return `#${args
      .slice(0, 3)
      .map((value) => Math.round(Number(value)).toString(16).padStart(2, '0'))
      .join('')}`;
  return '#000000';
}

interface FontInfo {
  name?: string;
  missingFile?: boolean;
  fontMatrix?: number[];
}

export async function openPdf(bytes: Uint8Array): Promise<PDFDocumentProxy> {
  return getDocument({
    data: bytes,
    isEvalSupported: false,
    fontExtraProperties: true,
    disableFontFace: true,
    useSystemFonts: false,
    stopAtErrors: true,
    verbosity: 0,
  }).promise;
}

export async function extractPage(doc: PDFDocumentProxy, number: number): Promise<PageContent> {
  const page = await doc.getPage(number);
  const view = page.view;
  const ops = await page.getOperatorList();
  const glyphs: Glyph[] = [];
  const rects: FilledRect[] = [];
  const images: Box[] = [];
  let ctm: Matrix = [1, 0, 0, 1, 0, 0];
  let fill = '#000000';
  let clip: Box | null = null;
  let pendingClip = false;
  const stack: { ctm: Matrix; fill: string; clip: Box | null }[] = [];
  let tm: Matrix = [1, 0, 0, 1, 0, 0];
  let tlm: Matrix = [1, 0, 0, 1, 0, 0];
  let size = 0;
  let font: FontInfo = {};
  let fontName = '';
  let charSpacing = 0;
  let wordSpacing = 0;
  let hScale = 1;
  let leading = 0;
  let rise = 0;
  let mode = 0;
  for (let index = 0; index < ops.fnArray.length; index += 1) {
    const fn = ops.fnArray[index];
    const args = (ops.argsArray[index] ?? []) as unknown[];
    switch (fn) {
      case OPS.save:
        stack.push({ ctm, fill, clip });
        break;
      case OPS.restore: {
        const state = stack.pop();
        if (state) ({ ctm, fill, clip } = state);
        break;
      }
      case OPS.transform:
        ctm = multiply(args as unknown as Matrix, ctm);
        break;
      case OPS.setFillRGBColor:
        fill = colorOf(args);
        break;
      case OPS.setFillGray:
        fill = colorOf([Number(args[0]) * 255, Number(args[0]) * 255, Number(args[0]) * 255]);
        break;
      case OPS.clip:
      case OPS.eoClip:
        pendingClip = true;
        break;
      case OPS.constructPath: {
        const minMax = args[2] as ArrayLike<number> | undefined;
        const paint = args[0];
        if (!minMax || minMax.length < 4) break;
        const box = boxOf(ctm, minMax);
        if (pendingClip) {
          clip = intersect(clip, box);
          pendingClip = false;
        } else if (
          paint === OPS.fill ||
          paint === OPS.eoFill ||
          paint === OPS.fillStroke ||
          paint === OPS.eoFillStroke
        ) {
          rects.push({ ...box, color: fill });
        }
        break;
      }
      case OPS.paintImageXObject:
      case OPS.paintInlineImageXObject:
      case OPS.paintImageMaskXObject:
        images.push(boxOf(ctm, [0, 0, 1, 1]));
        break;
      case OPS.beginText:
        tm = [1, 0, 0, 1, 0, 0];
        tlm = [1, 0, 0, 1, 0, 0];
        break;
      case OPS.setFont: {
        fontName = String(args[0]);
        size = Number(args[1]);
        try {
          font = page.commonObjs.get(fontName) as FontInfo;
        } catch {
          font = {};
        }
        break;
      }
      case OPS.setCharSpacing:
        charSpacing = Number(args[0]);
        break;
      case OPS.setWordSpacing:
        wordSpacing = Number(args[0]);
        break;
      case OPS.setHScale:
        hScale = Number(args[0]) / 100;
        break;
      case OPS.setLeading:
        leading = Number(args[0]);
        break;
      case OPS.setTextRise:
        rise = Number(args[0]);
        break;
      case OPS.setTextRenderingMode:
        mode = Number(args[0]);
        break;
      case OPS.setTextMatrix: {
        const value = (
          Array.isArray(args[0]) || ArrayBuffer.isView(args[0])
            ? Array.from(args[0] as ArrayLike<number>)
            : args.map(Number)
        ) as Matrix;
        tm = [...value] as Matrix;
        tlm = [...value] as Matrix;
        break;
      }
      case OPS.moveText:
        tlm = multiply([1, 0, 0, 1, Number(args[0]), Number(args[1])], tlm);
        tm = [...tlm] as Matrix;
        break;
      case OPS.setLeadingMoveText:
        leading = -Number(args[1]);
        tlm = multiply([1, 0, 0, 1, Number(args[0]), Number(args[1])], tlm);
        tm = [...tlm] as Matrix;
        break;
      case OPS.nextLine:
        tlm = multiply([1, 0, 0, 1, 0, -leading], tlm);
        tm = [...tlm] as Matrix;
        break;
      case OPS.showText:
      case OPS.showSpacedText: {
        const list = (args[0] ?? []) as (number | { unicode: string; width: number })[];
        for (const item of list) {
          // Échelle réelle de la police (Type 3, émojis : autre que 1/1000).
          const unit = font.fontMatrix?.[0] ?? 0.001;
          if (typeof item === 'number') {
            tm = multiply([1, 0, 0, 1, -item * unit * size * hScale, 0], tm);
            continue;
          }
          const m = multiply(multiply([1, 0, 0, 1, 0, rise], tm), ctm);
          const scale = Math.hypot(m[0], m[1]);
          const advance =
            (item.width * unit * size + charSpacing + (item.unicode === ' ' ? wordSpacing : 0)) *
            hScale;
          const name = font.name ?? fontName;
          glyphs.push({
            u: item.unicode,
            x: m[4],
            y: m[5],
            w: item.width * unit * size * hScale * scale,
            size: size * Math.hypot(m[2], m[3]),
            font: name,
            embedded: font.missingFile !== true,
            bold: /bold|black|heavy|semibold/iu.test(name),
            italic: /italic|oblique/iu.test(name),
            invisible: mode === 3 || mode === 7,
            color: fill,
            clip,
          });
          tm = multiply([1, 0, 0, 1, advance, 0], tm);
        }
        break;
      }
    }
  }
  return {
    number,
    width: (view[2] ?? 0) - (view[0] ?? 0),
    height: (view[3] ?? 0) - (view[1] ?? 0),
    rotate: page.rotate,
    glyphs,
    rects,
    images,
  };
}

export async function extractAll(
  path: string,
): Promise<{ doc: PDFDocumentProxy; pages: PageContent[] }> {
  const doc = await openPdf(new Uint8Array(await readFile(path)));
  const pages: PageContent[] = [];
  for (let number = 1; number <= doc.numPages; number += 1)
    pages.push(await extractPage(doc, number));
  return { doc, pages };
}
