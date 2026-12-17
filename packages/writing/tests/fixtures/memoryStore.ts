import { AppError } from '@roman-studio/core';
import { blockPlainText } from '@roman-studio/shared';

import type { ImportAnnex } from '../../src/annex.ts';
import type {
  LibraryEntry,
  LibraryView,
  NovelKind,
  CommitRequest,
  CommitResult,
  HistoryPage,
  ManuscriptSnapshot,
  ManuscriptStore,
  RevisionInfo,
  SearchHit,
  SnapshotInfo,
  SnapshotRequest,
} from '../../src/store.ts';
import { EMPTY_MANUSCRIPT, type ManuscriptState } from '../../src/tree.ts';

interface StoredManuscript {
  readonly projectId: string;
  title: string;
  kind: NovelKind;
  synopsis: string;
  updatedAt: string;
  readonly revisions: { info: RevisionInfo; state: ManuscriptState; annex?: ImportAnnex }[];
}

const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Adaptateur en mémoire du port ManuscriptStore : aucun SQLite (REQ-FUN-011.01). */
export class MemoryManuscriptStore implements ManuscriptStore {
  readonly projects = new Map<string, string>();

  readonly manuscripts = new Map<string, StoredManuscript>();

  /** Archivage et corbeille, par projet. */
  readonly projectState = new Map<string, { archived: boolean; trashed: boolean }>();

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
    this.projectState.set(input.id, { archived: false, trashed: false });
    return Promise.resolve();
  }

  #entry(manuscriptId: string, manuscript: StoredManuscript): LibraryEntry {
    const state = this.projectState.get(manuscript.projectId) ?? {
      archived: false,
      trashed: false,
    };
    return {
      projectId: manuscript.projectId,
      manuscriptId,
      title: this.projects.get(manuscript.projectId) ?? manuscript.title,
      kind: manuscript.kind,
      synopsis: manuscript.synopsis,
      archived: state.archived,
      trashed: state.trashed,
      updatedAt: manuscript.updatedAt,
    };
  }

  library(view: LibraryView = 'active'): Promise<readonly LibraryEntry[]> {
    return Promise.resolve(
      [...this.manuscripts.entries()]
        .map(([manuscriptId, manuscript]) => this.#entry(manuscriptId, manuscript))
        .filter((entry) =>
          view === 'corbeille'
            ? entry.trashed
            : !entry.trashed && entry.archived === (view === 'archives'),
        )
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt) || a.title.localeCompare(b.title)),
    );
  }

  entry(manuscriptId: string): Promise<LibraryEntry> {
    return Promise.resolve(this.#entry(manuscriptId, this.#get(manuscriptId)));
  }

  updateNovel(input: {
    manuscriptId: string;
    title: string;
    kind: NovelKind;
    synopsis: string;
    now: string;
  }): Promise<void> {
    const manuscript = this.#get(input.manuscriptId);
    manuscript.title = input.title;
    manuscript.kind = input.kind;
    manuscript.synopsis = input.synopsis;
    manuscript.updatedAt = input.now;
    this.projects.set(manuscript.projectId, input.title);
    return Promise.resolve();
  }

  setArchived(manuscriptId: string, archived: boolean): Promise<void> {
    const state = this.projectState.get(this.#get(manuscriptId).projectId);
    if (state !== undefined) state.archived = archived;
    return Promise.resolve();
  }

  setTrashed(manuscriptId: string, trashed: boolean): Promise<void> {
    const state = this.projectState.get(this.#get(manuscriptId).projectId);
    if (state !== undefined) state.trashed = trashed;
    return Promise.resolve();
  }

  purge(manuscriptId: string): Promise<void> {
    const { projectId } = this.#get(manuscriptId);
    for (const [id, manuscript] of this.manuscripts) {
      if (manuscript.projectId === projectId) this.manuscripts.delete(id);
    }
    this.projects.delete(projectId);
    this.projectState.delete(projectId);
    return Promise.resolve();
  }

  createManuscript(input: {
    id: string;
    projectId: string;
    title: string;
    now: string;
    kind?: NovelKind;
    synopsis?: string;
  }): Promise<RevisionInfo> {
    if (!this.projects.has(input.projectId)) {
      throw new AppError('NOT_FOUND', 'Projet introuvable.');
    }

    const info = this.#info('initial', 1, '', input.now);
    this.manuscripts.set(input.id, {
      projectId: input.projectId,
      title: input.title,
      kind: input.kind ?? 'roman',
      synopsis: input.synopsis ?? '',
      updatedAt: input.now,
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

    manuscript.updatedAt = request.now;
    manuscript.revisions.push({
      info,
      state: request.state,
      ...(request.annex === undefined ? {} : { annex: request.annex }),
    });
    return Promise.resolve({ revision: info, reindexedBlocks: 0 });
  }

  readonly snapshotsByManuscript = new Map<string, SnapshotInfo[]>();

  historyPage(
    manuscriptId: string,
    before: number | undefined,
    limit: number,
  ): Promise<HistoryPage> {
    const older = this.#get(manuscriptId)
      .revisions.map((entry) => entry.info)
      .filter((info) => before === undefined || info.sequence < before)
      .reverse();
    return Promise.resolve({ revisions: older.slice(0, limit), more: older.length > limit });
  }

  snapshots(manuscriptId: string): Promise<readonly SnapshotInfo[]> {
    this.#get(manuscriptId);
    return Promise.resolve([...(this.snapshotsByManuscript.get(manuscriptId) ?? [])].reverse());
  }

  createSnapshot(request: SnapshotRequest): Promise<SnapshotInfo> {
    if (this.#get(request.manuscriptId).revisions[request.sequence - 1] === undefined) {
      return Promise.reject(new AppError('NOT_FOUND', 'Révision introuvable.'));
    }

    const info: SnapshotInfo = {
      snapshotId: request.snapshotId,
      sequence: request.sequence,
      name: request.name,
      origin: request.origin,
      createdAt: request.now,
    };
    this.snapshotsByManuscript.set(request.manuscriptId, [
      ...(this.snapshotsByManuscript.get(request.manuscriptId) ?? []),
      info,
    ]);
    return Promise.resolve(info);
  }

  renameSnapshot(
    manuscriptId: string,
    snapshotId: string,
    name: string,
    now: string,
  ): Promise<SnapshotInfo> {
    const list = this.snapshotsByManuscript.get(manuscriptId) ?? [];
    const index = list.findIndex((snapshot) => snapshot.snapshotId === snapshotId);
    const current = list[index];

    if (current === undefined) {
      return Promise.reject(new AppError('NOT_FOUND', 'Instantané introuvable.'));
    }

    const renamed = { ...current, name, renamedAt: now };
    list[index] = renamed;
    return Promise.resolve(renamed);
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

  /** Sans index : tous les blocs publiés (la vérification exacte fait le tri). */
  findBlocks(manuscriptId: string): Promise<ReadonlySet<string>> {
    const state = this.manuscripts.get(manuscriptId)?.revisions.at(-1)?.state ?? EMPTY_MANUSCRIPT;
    return Promise.resolve(
      new Set(
        state.chapters.flatMap((chapter) =>
          chapter.scenes.flatMap((scene) => scene.blocks.map((block) => block.id)),
        ),
      ),
    );
  }
}
