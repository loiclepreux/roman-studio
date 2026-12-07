export const PIXELS_PER_MM = 96 / 25.4;

export interface PageMetrics {
  width: number;
  height: number;
  margin: number;
  contentWidth: number;
  contentHeight: number;
}

export function mmToPx(value: number): number {
  return value * PIXELS_PER_MM;
}

export function createPageMetrics(width: number, height: number, margin: number): PageMetrics {
  if (
    ![width, height, margin].every(Number.isFinite) ||
    margin < 0 ||
    width <= margin * 2 ||
    height <= margin * 2
  ) {
    throw new RangeError('Dimensions de page invalides.');
  }

  return {
    width: mmToPx(width),
    height: mmToPx(height),
    margin: mmToPx(margin),
    contentWidth: mmToPx(width - margin * 2),
    contentHeight: mmToPx(height - margin * 2),
  };
}

import type { PageLayout } from '../models/pageLayout';
export function resolveMargins(layout: PageLayout, physicalPage = 1) {
  const { margin, mirrorMargins, innerMargin, outerMargin, topMargin, bottomMargin } = layout;
  if (!mirrorMargins) return { left: margin, right: margin, top: margin, bottom: margin };
  const odd = physicalPage % 2 === 1;
  return {
    left: odd ? innerMargin : outerMargin,
    right: odd ? outerMargin : innerMargin,
    top: topMargin,
    bottom: bottomMargin,
  };
}
export function createLayoutMetrics(width: number, height: number, layout: PageLayout) {
  const m = resolveMargins(layout);
  return {
    width: mmToPx(width),
    height: mmToPx(height),
    contentWidth: mmToPx(width - m.left - m.right),
    contentHeight: mmToPx(height - m.top - m.bottom),
  };
}
export function pageMarginsPx(layout: PageLayout, physicalPage: number) {
  const m = resolveMargins(layout, physicalPage);
  return {
    left: mmToPx(m.left),
    right: mmToPx(m.right),
    top: mmToPx(m.top),
    bottom: mmToPx(m.bottom),
  };
}
