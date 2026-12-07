import type { JSONContent } from '@tiptap/core';

export interface Chapter {
  id: string;
  title: string;
  content: string;
  richContent?: JSONContent;
  createdAt: string;
  updatedAt: string;
}

export interface Manuscript {
  id: string;
  title: string;
  chapters: Chapter[];
  createdAt: string;
  updatedAt: string;
}

export interface TextStatistics {
  words: number;
  characters: number;
  charactersWithoutSpaces: number;
  paragraphs: number;
}
