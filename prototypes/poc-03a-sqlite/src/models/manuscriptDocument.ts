import type { Manuscript } from './manuscript.ts';
import type { Chapter } from './chapter.ts';
import type { RichDocument } from './richContent.ts';
import type { PageLayout } from './pageLayout.ts';

export interface ManuscriptChapter extends Chapter {
  richContent: RichDocument | null;
}

export interface ManuscriptDocument extends Manuscript {
  chapters: ManuscriptChapter[];
  layout: PageLayout;
}
