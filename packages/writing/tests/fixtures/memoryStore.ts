import { AppError } from '@roman-studio/core';
import { blockPlainText } from '@roman-studio/shared';

import type { ImportAnnex } from '../../src/annex.ts';
import type {
  LibraryEntry,
  CommitRequest,
  CommitResult,
  ManuscriptSnapshot,
  ManuscriptStore,
  RevisionInfo,
  SearchHit,
} from '../../src/store.ts';
import { EMPTY_MANUSCRIPT, type ManuscriptState } from '../../src/tree.ts';

interface StoredManuscript {
  readonly projectId: string;
  readonly title: string;
  readonly revisions: { info: RevisionInfo; state: ManuscriptState; annex?: ImportAnnex }[];
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Adaptateur en mémoire du port ManuscriptStore : aucun SQLite (REQ-FUN-011.01). */
export class MemoryManuscriptStore implements ManuscriptStore {
  readonly projects = new Map<string, string>();

  readonly manuscripts = new Map<string, StoredManuscript>();

  #revisionCount = 0;

  #info(kind: RevisionInfo['kind'], sequence: number, message: string, now: string): RevisionInfo {
    this.#revisionCount += 1;
    const suffix = this.#revisionCount.toString(16).padStart(12, '0');
    return {
      revisionId: `33333333-3333-4333-8333-${suffix}`,
      sequence,
      kind,
      message,
      createdAt: now,
    };
  }

  #get(manuscriptId: string): StoredManuscript {
    const manuscript = this.manuscripts.get(manuscriptId);

    if (manuscript === undefined) {
      throw new AppError('NOT_FOUND', 'Manuscrit introuvable.');
    }

    return manuscript;
  }

  #snapshot(manuscriptId: string, index: number): ManuscriptSnapshot {
    const manuscript = this.#get(manuscriptId);
    const entry = manuscript.revisions[index];

    if (entry === undefined) {
      throw new AppError('NOT_FOUND', 'Révision introuvable.');
    }

    return {
      projectId: manuscript.projectId,
      manuscriptId,
      title: manuscript.title,
      revision: entry.info,
      state: entry.state,
    };
  }

  createProject(input: { id: string; title: string }): Promise<void> {
    this.projects.set(input.id, input.title);
    return Promise.resolve();
  }

  library(): Promise<readonly LibraryEntry[]> {
    return Promise.resolve(
      [...this.manuscripts.entries()]
        .map(([manuscriptId, manuscript]) => ({
          projectId: manuscript.projectId,
          manuscriptId,
          title: this.projects.get(manuscript.projectId) ?? manuscript.title,
          updatedAt: manuscript.revisions.at(-1)?.info.createdAt ?? '',
        }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title)),
    );
  }

  createManuscript(input: {
    id: string;
    projectId: string;
    title: string;
    now: string;
  }): Promise<RevisionInfo> {
    if (!this.projects.has(input.projectId)) {
      throw new AppError('NOT_FOUND', 'Projet introuvable.');
    }

    const info = this.#info('initial', 1, '', input.now);
    this.manuscripts.set(input.id, {
      projectId: input.projectId,
      title: input.title,
      revisions: [{ info, state: EMPTY_MANUSCRIPT }],
    });
    return Promise.resolve(info);
  }

  head(manuscriptId: string): Promise<ManuscriptSnapshot> {
    return Promise.resolve(
      this.#snapshot(manuscriptId, this.#get(manuscriptId).revisions.length - 1),
    );
  }

  revision(manuscriptId: string, sequence: number): Promise<ManuscriptSnapshot> {
    return Promise.resolve(this.#snapshot(manuscriptId, sequence - 1));
  }

  commit(request: CommitRequest): Promise<CommitResult> {
    const manuscript = this.#get(request.manuscriptId);

    if (manuscript.revisions.length !== request.expectedSequence) {
      throw new AppError('CONFLICT', 'Le manuscrit a été modifié entre-temps.');
    }

    const info = this.#info(
      request.kind,
      request.expectedSequence + 1,
      request.message,
      request.now,
    );
    if (request.annex !== undefined && request.kind !== 'import') {
      throw new AppError('INVALID', 'Annexe réservée aux révisions d’importation.');
    }

    manuscript.revisions.push({
      info,
      state: request.state,
      ...(request.annex === undefined ? {} : { annex: request.annex }),
    });
    return Promise.resolve({ revision: info, reindexedBlocks: 0 });
  }

  history(manuscriptId: string): Promise<readonly RevisionInfo[]> {
    return Promise.resolve(this.#get(manuscriptId).revisions.map((entry) => entry.info));
  }

  annex(manuscriptId: string, sequence: number): Promise<ImportAnnex | undefined> {
    return Promise.resolve(this.#get(manuscriptId).revisions[sequence - 1]?.annex);
  }

  search(projectId: string, query: string): Promise<readonly SearchHit[]> {
    const hits: SearchHit[] = [];

    for (const [manuscriptId, manuscript] of this.manuscripts) {
      if (manuscript.projectId !== projectId) {
        continue;
      }

      const state = manuscript.revisions.at(-1)?.state ?? EMPTY_MANUSCRIPT;

      for (const block of state.chapters.flatMap((chapter) =>
        chapter.scenes.flatMap((scene) => scene.blocks),
      )) {
        const text = blockPlainText(block.node);

        if (fold(text).includes(fold(query))) {
          hits.push({ manuscriptId, blockId: block.id, excerpt: text });
        }
      }
    }

    return Promise.resolve(hits);
  }
}
