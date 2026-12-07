export interface Manuscript {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateManuscriptInput {
  title: string;
}

export interface UpdateManuscriptInput {
  title: string;
}
