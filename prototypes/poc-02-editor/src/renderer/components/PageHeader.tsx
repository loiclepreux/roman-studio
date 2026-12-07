import type { PageHeaderSettings } from '../models/pageLayout';

interface PageHeaderProps {
  settings: PageHeaderSettings;
  manuscriptTitle: string;
  chapterTitle: string;
  pageNumber: number;
  margins: { left: number; right: number; top: number; bottom: number };
}

export default function PageHeader({
  settings,
  manuscriptTitle,
  chapterTitle,
  pageNumber,
  margins,
}: PageHeaderProps) {
  if (!settings.enabled) {
    return null;
  }

  if (settings.hideFirstPage && pageNumber === 1) {
    return null;
  }

  const contents = {
    custom: settings.text,
    manuscript: manuscriptTitle,
    chapter: chapterTitle,
    combined: [manuscriptTitle, chapterTitle].filter(Boolean).join(' — '),
  };

  const text = contents[settings.mode];

  return (
    <header
      className="book-page-header"
      title={text}
      style={{
        top: 0,
        left: margins.left,
        right: margins.right,
        height: margins.top,
        textAlign: settings.alignment,
        fontFamily: settings.fontFamily,
        fontSize: `${settings.fontSize}pt`,
      }}
    >
      <div
        className="book-page-header-text"
        style={{
          borderBottom: settings.separator ? '1px solid currentColor' : 'none',
        }}
      >
        {text}
      </div>
    </header>
  );
}
