import type { DatabaseSync } from 'node:sqlite';

import type { RichDocument } from '../models/richContent.ts';
import type { PageLayout } from '../models/pageLayout.ts';

import { ManuscriptRepository } from '../repositories/manuscriptRepository.ts';
import { ChapterRepository } from '../repositories/chapterRepository.ts';
import { RichContentRepository } from '../repositories/richContentRepository.ts';
import { PageLayoutRepository } from '../repositories/pageLayoutRepository.ts';

import { AutoSaveService, type AutoSaveOptions, type AutoSaveState } from './autoSaveService.ts';

type SaveOperation =
  | {
      type: 'chapter-content';
      chapterId: string;
      content: string;
      richContent: RichDocument;
    }
  | {
      type: 'chapter-title';
      chapterId: string;
      title: string;
    }
  | {
      type: 'manuscript-title';
      manuscriptId: string;
      title: string;
    }
  | {
      type: 'page-layout';
      manuscriptId: string;
      layout: PageLayout;
    };

export class ManuscriptAutoSaveService {
  private readonly autoSave: AutoSaveService<SaveOperation>;

  constructor(database: DatabaseSync, options: AutoSaveOptions = {}) {
    const manuscripts = new ManuscriptRepository(database);

    const chapters = new ChapterRepository(database);

    const rich = new RichContentRepository(database);

    const layouts = new PageLayoutRepository(database);

    this.autoSave = new AutoSaveService<SaveOperation>((_key, operation) => {
      switch (operation.type) {
        case 'chapter-content':
          rich.save(operation.chapterId, operation.content, operation.richContent);
          break;

        case 'chapter-title':
          chapters.update(operation.chapterId, { title: operation.title });
          break;

        case 'manuscript-title':
          manuscripts.update(operation.manuscriptId, { title: operation.title });
          break;

        case 'page-layout':
          layouts.save(operation.manuscriptId, operation.layout);
          break;
      }
    }, options);
  }

  saveChapterContent(chapterId: string, content: string, richContent: RichDocument): void {
    this.autoSave.queue(`chapter-content:${chapterId}`, {
      type: 'chapter-content',
      chapterId,
      content,
      richContent,
    });
  }

  saveChapterTitle(chapterId: string, title: string): void {
    this.autoSave.queue(`chapter-title:${chapterId}`, {
      type: 'chapter-title',
      chapterId,
      title,
    });
  }

  saveManuscriptTitle(manuscriptId: string, title: string): void {
    this.autoSave.queue(`manuscript-title:${manuscriptId}`, {
      type: 'manuscript-title',
      manuscriptId,
      title,
    });
  }

  savePageLayout(manuscriptId: string, layout: PageLayout): void {
    this.autoSave.queue(`page-layout:${manuscriptId}`, {
      type: 'page-layout',
      manuscriptId,
      layout,
    });
  }

  getState(): AutoSaveState {
    return this.autoSave.getState();
  }

  flush(): boolean {
    return this.autoSave.flush();
  }

  retry(): boolean {
    return this.autoSave.retry();
  }

  close(): boolean {
    return this.autoSave.close();
  }
}
