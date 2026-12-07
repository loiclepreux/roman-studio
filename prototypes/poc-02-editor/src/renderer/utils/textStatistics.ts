import type { TextStatistics } from '../models/manuscript';

export function getTextStatistics(content: string): TextStatistics {
  const trimmedContent = content.trim();

  return {
    words: trimmedContent ? trimmedContent.split(/\s+/u).length : 0,

    characters: Array.from(content).length,

    charactersWithoutSpaces: Array.from(content.replace(/\s/gu, '')).length,

    paragraphs: trimmedContent
      ? trimmedContent.split(/\n\s*\n/u).filter((paragraph) => paragraph.trim().length > 0).length
      : 0,
  };
}
