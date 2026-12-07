import type { DatabaseSync } from 'node:sqlite';

import type { ManuscriptDocument, ManuscriptChapter } from '../models/manuscriptDocument.ts';

import type { Manuscript } from '../models/manuscript.ts';

import { ManuscriptRepository } from '../repositories/manuscriptRepository.ts';
import { ChapterRepository } from '../repositories/chapterRepository.ts';
import { RichContentRepository } from '../repositories/richContentRepository.ts';
import { PageLayoutRepository } from '../repositories/pageLayoutRepository.ts';

export class ManuscriptService {
  private readonly database: DatabaseSync;

  private readonly manuscripts: ManuscriptRepository;
  private readonly chapters: ChapterRepository;
  private readonly richContent: RichContentRepository;
  private readonly layouts: PageLayoutRepository;

  constructor(database: DatabaseSync) {
    this.database = database;

    this.manuscripts = new ManuscriptRepository(database);
    this.chapters = new ChapterRepository(database);
    this.richContent = new RichContentRepository(database);
    this.layouts = new PageLayoutRepository(database);
  }

  list(): Manuscript[] {
    return this.manuscripts.findAll();
  }

  open(id: string): ManuscriptDocument | null {
    this.database.exec('BEGIN');

    try {
      const manuscript = this.manuscripts.findById(id);

      if (!manuscript) {
        this.database.exec('COMMIT');
        return null;
      }

      const chapters: ManuscriptChapter[] = this.chapters
        .findByManuscript(id)
        .map((chapter, index) => {
          if (chapter.position !== index) {
            throw new Error('Ordre des chapitres incohérent.');
          }

          const content = this.richContent.findByChapterId(chapter.id);

          if (!content) {
            throw new Error('Contenu du chapitre introuvable.');
          }

          return {
            ...chapter,
            content: content.content,
            richContent: content.richContent,
          };
        });

      const layout = this.layouts.getOrDefault(id);

      const document: ManuscriptDocument = {
        ...manuscript,
        chapters,
        layout,
      };

      this.database.exec('COMMIT');

      return document;
    } catch (error) {
      this.database.exec('ROLLBACK');

      throw error;
    }
  }

  openRequired(id: string): ManuscriptDocument {
    const document = this.open(id);

    if (!document) {
      throw new Error('Manuscrit introuvable.');
    }

    return document;
  }
}
