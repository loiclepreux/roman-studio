import type { ChapterPagination } from '../pagination/useChapterPageOffset';
import type { JSONContent } from '@tiptap/core';
import type { Chapter } from '../models/manuscript';

import RichTextEditor from './RichTextEditor';

interface ChapterEditorProps {
  pageOffset: number;
  pagination: ChapterPagination | undefined;
  totalPages: number;
  chapter: Chapter;
  manuscriptTitle: string;
  chapterNumber: number;
  onTitleChange: (title: string) => void;
  onContentChange: (content: string, richContent: JSONContent) => void;
}

export default function ChapterEditor({
  chapter,
  pageOffset,
  pagination,
  totalPages,
  manuscriptTitle,
  chapterNumber,
  onTitleChange,
  onContentChange,
}: ChapterEditorProps) {
  return (
    <section className="editor-area advanced-editor-area">
      <RichTextEditor
        key={chapter.id}
        pageOffset={pageOffset}
        pagination={pagination}
        totalPages={totalPages}
        content={chapter.content}
        manuscriptTitle={manuscriptTitle}
        chapterTitle={chapter.title}
        richContent={chapter.richContent}
        onChange={onContentChange}
      >
        <span className="chapter-number">CHAPITRE {chapterNumber}</span>

        <input
          className="chapter-title"
          aria-label="Titre du chapitre"
          placeholder="Titre du chapitre"
          value={chapter.title}
          onChange={(event) => onTitleChange(event.target.value)}
        />
      </RichTextEditor>
    </section>
  );
}
