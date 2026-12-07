import { paperFormats, type PageLayout, type PaperFormat } from '../models/pageLayout.ts';

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function requireBoolean(value: unknown, name: string): void {
  if (typeof value !== 'boolean') {
    throw new Error(`${name} invalide.`);
  }
}

function requireString(value: unknown, name: string): void {
  if (typeof value !== 'string') {
    throw new Error(`${name} invalide.`);
  }
}

function requireNumber(value: unknown, name: string, minimum: number, maximum: number): void {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum || value > maximum) {
    throw new Error(`${name} invalide.`);
  }
}

function validateDecoration(value: unknown, name: string, modes: readonly string[]): void {
  if (!isObject(value)) {
    throw new Error(`${name} invalide.`);
  }

  requireBoolean(value.enabled, `${name}.enabled`);
  requireBoolean(value.separator, `${name}.separator`);
  requireBoolean(value.hideFirstPage, `${name}.hideFirstPage`);

  requireString(value.text, `${name}.text`);
  requireString(value.fontFamily, `${name}.fontFamily`);

  requireNumber(value.fontSize, `${name}.fontSize`, 1, 200);

  if (typeof value.mode !== 'string' || !modes.includes(value.mode)) {
    throw new Error(`${name}.mode invalide.`);
  }

  if (
    typeof value.alignment !== 'string' ||
    !['left', 'center', 'right'].includes(value.alignment)
  ) {
    throw new Error(`${name}.alignment invalide.`);
  }
}

export function validatePageLayout(value: unknown): asserts value is PageLayout {
  if (!isObject(value)) {
    throw new Error('Mise en page invalide.');
  }

  if (typeof value.paperFormat !== 'string' || !Object.hasOwn(paperFormats, value.paperFormat)) {
    throw new Error('Format de papier invalide.');
  }

  const format = paperFormats[value.paperFormat as PaperFormat];

  for (const field of [
    'mirrorMargins',
    'continuousNumbering',
    'showRuler',
    'focusMode',
    'protectWidowsAndOrphans',
  ]) {
    requireBoolean(value[field], field);
  }

  for (const field of ['margin', 'innerMargin', 'outerMargin', 'topMargin', 'bottomMargin']) {
    requireNumber(value[field], field, 0, 1000);
  }

  requireNumber(value.firstPageNumber, 'firstPageNumber', 1, 999999);

  if (!Number.isInteger(value.firstPageNumber)) {
    throw new Error('Numéro de départ invalide.');
  }

  requireNumber(value.zoom, 'zoom', 1, 1000);

  const margin = Number(value.margin);
  const inner = Number(value.innerMargin);
  const outer = Number(value.outerMargin);
  const top = Number(value.topMargin);
  const bottom = Number(value.bottomMargin);

  if (margin * 2 >= format.width || margin * 2 >= format.height) {
    throw new Error('Marges classiques incompatibles.');
  }

  if (inner + outer >= format.width || top + bottom >= format.height) {
    throw new Error('Marges miroir incompatibles.');
  }

  validateDecoration(value.header, 'header', ['custom', 'manuscript', 'chapter', 'combined']);

  validateDecoration(value.footer, 'footer', [
    'number',
    'custom',
    'manuscript',
    'chapter',
    'custom-number',
  ]);
}
