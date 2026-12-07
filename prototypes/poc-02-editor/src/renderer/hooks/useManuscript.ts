import { useState } from 'react';

import type { Chapter, Manuscript } from '../models/manuscript';

import { getTextStatistics } from '../utils/textStatistics';
import { createTestChapterText } from '../diagnostics/performanceProbe';

function createChapter(title: string, content = ''): Chapter {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    title,
    content,
    createdAt: now,
    updatedAt: now,
  };
}

function createInitialManuscript(): Manuscript {
  const now = new Date().toISOString();

  return {
    id: crypto.randomUUID(),
    title: 'Mon roman',
    createdAt: now,
    updatedAt: now,

    chapters: [
      createChapter(
        'Le commencement',
        'La nuit enveloppait lentement la ville.\n\n' +
          'Au loin, les dernières lumières disparaissaient derrière les collines.',
      ),
    ],
  };
}

export function useManuscript() {
  const [manuscript, setManuscript] = useState(createInitialManuscript);

  const [activeChapterId, setActiveChapterId] = useState(() => manuscript.chapters[0]?.id ?? '');

  const activeChapter = manuscript.chapters.find((chapter) => chapter.id === activeChapterId);

  const activeChapterIndex = manuscript.chapters.findIndex(
    (chapter) => chapter.id === activeChapterId,
  );

  function selectChapter(id: string): void {
    if (manuscript.chapters.some((chapter) => chapter.id === id)) {
      setActiveChapterId(id);
    }
  }

  function addChapter(): void {
    const chapter = createChapter('Nouveau chapitre');

    setManuscript((previous) => ({
      ...previous,
      updatedAt: new Date().toISOString(),
      chapters: [...previous.chapters, chapter],
    }));

    setActiveChapterId(chapter.id);
  }

  /** Chapitre fictif de 20 000 mots pour les mesures de performance. */
  function addTestChapter(): void {
    const chapter = createChapter('Chapitre de test — 20 000 mots', createTestChapterText());

    setManuscript((previous) => ({
      ...previous,
      updatedAt: new Date().toISOString(),
      chapters: [...previous.chapters, chapter],
    }));

    setActiveChapterId(chapter.id);
  }

  function updateChapter(
    id: string,
    changes: Partial<Pick<Chapter, 'title' | 'content' | 'richContent'>>,
  ): void {
    const now = new Date().toISOString();

    setManuscript((previous) => ({
      ...previous,
      updatedAt: now,

      chapters: previous.chapters.map((chapter) =>
        chapter.id === id
          ? {
              ...chapter,
              ...changes,
              updatedAt: now,
            }
          : chapter,
      ),
    }));
  }

  function deleteChapter(id: string): void {
    if (manuscript.chapters.length <= 1) {
      return;
    }

    const index = manuscript.chapters.findIndex((chapter) => chapter.id === id);

    if (index === -1) {
      return;
    }

    const remainingChapters = manuscript.chapters.filter((chapter) => chapter.id !== id);

    setManuscript((previous) => ({
      ...previous,
      updatedAt: new Date().toISOString(),
      chapters: remainingChapters,
    }));

    if (activeChapterId === id) {
      const nextChapter = remainingChapters[Math.min(index, remainingChapters.length - 1)];

      setActiveChapterId(nextChapter?.id ?? '');
    }
  }

  function moveChapter(id: string, direction: -1 | 1): void {
    setManuscript((previous) => {
      const chapters = [...previous.chapters];

      const currentIndex = chapters.findIndex((chapter) => chapter.id === id);

      const targetIndex = currentIndex + direction;

      if (currentIndex === -1 || targetIndex < 0 || targetIndex >= chapters.length) {
        return previous;
      }

      const chapter = chapters[currentIndex];
      const targetChapter = chapters[targetIndex];

      if (!chapter || !targetChapter) {
        return previous;
      }

      chapters[currentIndex] = targetChapter;
      chapters[targetIndex] = chapter;

      return {
        ...previous,
        updatedAt: new Date().toISOString(),
        chapters,
      };
    });
  }

  const chapterStatistics = getTextStatistics(activeChapter?.content ?? '');

  const manuscriptStatistics = manuscript.chapters.reduce((total, chapter) => {
    const statistics = getTextStatistics(chapter.content);

    return {
      words: total.words + statistics.words,
      characters: total.characters + statistics.characters,
      charactersWithoutSpaces: total.charactersWithoutSpaces + statistics.charactersWithoutSpaces,
      paragraphs: total.paragraphs + statistics.paragraphs,
    };
  }, getTextStatistics(''));

  return {
    manuscript,
    activeChapter,
    activeChapterId,
    activeChapterIndex,
    chapterStatistics,
    manuscriptStatistics,
    selectChapter,
    addChapter,
    addTestChapter,
    updateChapter,
    deleteChapter,
    moveChapter,
  };
}
