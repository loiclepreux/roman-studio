export const paperFormats = {
  a4: {
    label: 'A4 — 210 × 297 mm',
    width: 210,
    height: 297,
  },
  a5: {
    label: 'A5 — 148 × 210 mm',
    width: 148,
    height: 210,
  },
  book: {
    label: 'Roman — 130 × 200 mm',
    width: 130,
    height: 200,
  },
  letter: {
    label: 'Letter — 216 × 279 mm',
    width: 215.9,
    height: 279.4,
  },
} as const;

export type PaperFormat = keyof typeof paperFormats;

export interface PageHeaderSettings {
  enabled: boolean;
  mode: 'custom' | 'manuscript' | 'chapter' | 'combined';
  text: string;
  alignment: 'left' | 'center' | 'right';
  fontFamily: string;
  fontSize: number;
  separator: boolean;
  hideFirstPage: boolean;
}

export interface PageFooterSettings {
  enabled: boolean;
  mode: 'number' | 'custom' | 'manuscript' | 'chapter' | 'custom-number';
  text: string;
  alignment: 'left' | 'center' | 'right';
  fontFamily: string;
  fontSize: number;
  separator: boolean;
  hideFirstPage: boolean;
}

export interface PageLayout {
  mirrorMargins: boolean;
  innerMargin: number;
  outerMargin: number;
  topMargin: number;
  bottomMargin: number;
  continuousNumbering: boolean;
  firstPageNumber: number;
  footer: PageFooterSettings;
  header: PageHeaderSettings;
  paperFormat: PaperFormat;
  margin: number;
  zoom: number;
  showRuler: boolean;
  focusMode: boolean;
  protectWidowsAndOrphans: boolean;
}

export const defaultPageLayout: PageLayout = {
  mirrorMargins: false,
  innerMargin: 25,
  outerMargin: 15,
  topMargin: 20,
  bottomMargin: 20,
  continuousNumbering: true,
  firstPageNumber: 1,
  footer: {
    enabled: true,
    mode: 'number',
    text: '',
    alignment: 'center',
    fontFamily: 'Georgia',
    fontSize: 10,
    separator: false,
    hideFirstPage: false,
  },
  header: {
    enabled: false,
    mode: 'manuscript',
    text: '',
    alignment: 'center',
    fontFamily: 'Georgia',
    fontSize: 10,
    separator: false,
    hideFirstPage: true,
  },
  paperFormat: 'a4',
  margin: 20,
  zoom: 100,
  showRuler: true,
  focusMode: false,
  protectWidowsAndOrphans: true,
};
