export interface Chapter {
  id: string;
  manuscriptId: string;
  title: string;
  position: number;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateChapterInput {
  manuscriptId: string;
  title: string;
  content?: string;
}

export interface UpdateChapterInput {
  title?: string;
  content?: string;
}
