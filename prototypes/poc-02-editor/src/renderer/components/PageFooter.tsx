import type { PageFooterSettings } from '../models/pageLayout';

interface PageFooterProps {
  settings: PageFooterSettings;
  manuscriptTitle: string;
  chapterTitle: string;
  pageNumber: number;
  chapterPageNumber: number;
  margins: { left: number; right: number; top: number; bottom: number };
}

export default function PageFooter({
  settings,
  manuscriptTitle,
  chapterTitle,
  pageNumber,
  chapterPageNumber,
  margins,
}: PageFooterProps) {
  if (!settings.enabled) {
    return null;
  }

  if (settings.hideFirstPage && chapterPageNumber === 1) {
    return null;
  }

  const contents = {
    number: String(pageNumber),
    custom: settings.text,
    manuscript: manuscriptTitle,
    chapter: chapterTitle,
    'custom-number': [settings.text, String(pageNumber)].filter(Boolean).join(' — '),
  };

  const text = contents[settings.mode];

  return (
    <footer
      className="book-page-footer"
      title={text}
      style={{
        bottom: 0,
        left: margins.left,
        right: margins.right,
        height: margins.bottom,
        textAlign: settings.alignment,
        fontFamily: settings.fontFamily,
        fontSize: `${settings.fontSize}pt`,
      }}
    >
      <div
        className="book-page-footer-text"
        style={{
          borderTop: settings.separator ? '1px solid currentColor' : 'none',
        }}
      >
        {text}
      </div>
    </footer>
  );
}
