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

/** Fiche de la bibliothèque (L05.03 ; REQ-FUN-001.01, 019.01). */
export interface LibraryEntry {
  readonly projectId: string;
  readonly manuscriptId: string;
  readonly title: string;
  /** Dernière modification du manuscrit (ISO 8601). */
  readonly updatedAt: string;
}

export interface ManuscriptStore {
  createProject(input: { id: string; title: string; now: string }): Promise<void>;

  /** Romans hors corbeille, du plus récemment modifié au plus ancien. */
  library(): Promise<readonly LibraryEntry[]>;

  /** Crée le manuscrit et sa révision initiale, vide. */
  createManuscript(input: {
    id: string;
    projectId: string;
    title: string;
    now: string;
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
}
