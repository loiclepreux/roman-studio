import type { ImportAnnex } from './annex.ts';
import type { ManuscriptState } from './tree.ts';

/**
 * Port de stockage des manuscrits (REQ-FUN-011.01, 011.03). L'adaptateur
 * SQLite est dans packages/database ; les tests du domaine utilisent un
 * adaptateur en mémoire.
 */

export type RevisionKind = 'initial' | 'edit' | 'restore' | 'import';

export interface RevisionInfo {
  readonly revisionId: string;
  readonly sequence: number;
  readonly kind: RevisionKind;
  readonly message: string;
  readonly createdAt: string;
}

/** Instantané (L08.01 ; REQ-FUN-069.01) : étiquette nommée sur une révision immuable. */
export type SnapshotOrigin = 'manual' | 'auto';

export interface SnapshotInfo {
  readonly snapshotId: string;
  readonly sequence: number;
  readonly name: string;
  readonly origin: SnapshotOrigin;
  readonly createdAt: string;
  readonly renamedAt?: string;
}

export interface SnapshotRequest {
  readonly snapshotId: string;
  readonly manuscriptId: string;
  readonly sequence: number;
  readonly name: string;
  readonly origin: SnapshotOrigin;
  readonly now: string;
}

/** Page d'historique (L08.01 ; REQ-FUN-069.02) : de la plus récente à la plus ancienne. */
export interface HistoryPage {
  readonly revisions: readonly RevisionInfo[];
  /** Vrai s'il reste des révisions plus anciennes. */
  readonly more: boolean;
}

export interface ManuscriptSnapshot {
  readonly projectId: string;
  readonly manuscriptId: string;
  readonly title: string;
  readonly revision: RevisionInfo;
  readonly state: ManuscriptState;
}

export interface CommitRequest {
  readonly manuscriptId: string;
  /** Séquence de la révision sur laquelle l'auteur a travaillé. */
  readonly expectedSequence: number;
  readonly kind: Exclude<RevisionKind, 'initial'>;
  readonly commandId: string | undefined;
  readonly message: string;
  readonly state: ManuscriptState;
  readonly now: string;
  /** Annexe d'importation : seulement pour une révision de type « import ». */
  readonly annex?: ImportAnnex;
}

export interface CommitResult {
  readonly revision: RevisionInfo;
  /** Nombre de blocs réindexés pour la recherche (REQ-FUN-012.03). */
  readonly reindexedBlocks: number;
}

export interface SearchHit {
  readonly manuscriptId: string;
  readonly blockId: string;
  readonly excerpt: string;
}

/** Type d'ouvrage (L06.01 ; REQ-FUN-004.01). */
export const NOVEL_KINDS = ['roman', 'nouvelle'] as const;

export type NovelKind = (typeof NOVEL_KINDS)[number];

/** Vues de la bibliothèque (L06.01) : en cours, archives, corbeille. */
export const LIBRARY_VIEWS = ['active', 'archives', 'corbeille'] as const;

export type LibraryView = (typeof LIBRARY_VIEWS)[number];

/** Fiche de la bibliothèque (L05.03, L06.01 ; REQ-FUN-001.01, 019.01, 025.02). */
export interface LibraryEntry {
  readonly projectId: string;
  readonly manuscriptId: string;
  readonly title: string;
  readonly kind: NovelKind;
  readonly synopsis: string;
  readonly archived: boolean;
  readonly trashed: boolean;
  /** Dernière modification du manuscrit (ISO 8601). */
  readonly updatedAt: string;
}

export interface ManuscriptStore {
  createProject(input: { id: string; title: string; now: string }): Promise<void>;

  /**
   * Ouvrages d'une vue, du plus récemment modifié au plus ancien :
   * « active » (ni archivés ni à la corbeille), « archives », « corbeille ».
   */
  library(view?: LibraryView): Promise<readonly LibraryEntry[]>;

  /** Fiche d'un ouvrage, quelle que soit sa vue ; NOT_FOUND sinon. */
  entry(manuscriptId: string): Promise<LibraryEntry>;

  /** Titre (projet et manuscrit), type et synopsis (REQ-FUN-025.02). */
  updateNovel(input: {
    manuscriptId: string;
    title: string;
    kind: NovelKind;
    synopsis: string;
    now: string;
  }): Promise<void>;

  /** Archive ou désarchive le projet de l'ouvrage (REQ-FUN-025.01). */
  setArchived(manuscriptId: string, archived: boolean, now: string): Promise<void>;

  /** Met le projet à la corbeille ou l'en sort, sans rien effacer (REQ-FUN-025.03). */
  setTrashed(manuscriptId: string, trashed: boolean, now: string): Promise<void>;

  /**
   * Efface définitivement le projet et tout son historique (REQ-FUN-025.04).
   * Seulement pour un projet à la corbeille ; à appeler dans une transaction.
   */
  purge(manuscriptId: string, now: string): Promise<void>;

  /** Crée le manuscrit et sa révision initiale, vide. */
  createManuscript(input: {
    id: string;
    projectId: string;
    title: string;
    now: string;
    kind?: NovelKind;
    synopsis?: string;
  }): Promise<RevisionInfo>;

  /** Révision publiée ; NOT_FOUND si le manuscrit n'existe pas. */
  head(manuscriptId: string): Promise<ManuscriptSnapshot>;

  /** Révision donnée ; NOT_FOUND si elle n'existe pas. */
  revision(manuscriptId: string, sequence: number): Promise<ManuscriptSnapshot>;

  /**
   * Publie une nouvelle révision. CONFLICT, sans rien écrire, si la
   * révision publiée n'est plus celle attendue (REQ-FUN-014.04).
   */
  commit(request: CommitRequest): Promise<CommitResult>;

  history(manuscriptId: string): Promise<readonly RevisionInfo[]>;

  /** Annexe d'une révision d'importation ; undefined si elle n'en a pas. */
  annex(manuscriptId: string, sequence: number): Promise<ImportAnnex | undefined>;

  search(projectId: string, query: string, limit: number): Promise<readonly SearchHit[]>;

  /**
   * Blocs publiés du manuscrit contenant ces mots, consécutifs, dans
   * l'ordre (index FTS5 ; L07.04). Mots repliés : minuscules, sans accent.
   */
  findBlocks(manuscriptId: string, words: readonly string[]): Promise<ReadonlySet<string>>;

  /** Révisions antérieures à la séquence « before » (toutes si absente), plus récentes d'abord. */
  historyPage(
    manuscriptId: string,
    before: number | undefined,
    limit: number,
  ): Promise<HistoryPage>;

  /** Instantanés du manuscrit, du plus récent au plus ancien. */
  snapshots(manuscriptId: string): Promise<readonly SnapshotInfo[]>;

  /** Pose un instantané sur une révision existante (NOT_FOUND sinon). */
  createSnapshot(request: SnapshotRequest): Promise<SnapshotInfo>;

  /** Renomme un instantané du manuscrit (NOT_FOUND s'il n'en fait pas partie). */
  renameSnapshot(
    manuscriptId: string,
    snapshotId: string,
    name: string,
    now: string,
  ): Promise<SnapshotInfo>;
}
