import type { DatabaseSync } from 'node:sqlite';

import { StatementCache } from '../database/statements.ts';
import { transaction } from '../database/transaction.ts';
import { applyChanges, type ChangeOperation } from '../domain/changes.ts';
import { DomainError, toDomainError } from '../domain/errors.ts';
import { newId, nowIso } from '../domain/ids.ts';
import {
  checkDraft,
  parseManuscriptInput,
  type ChapterSnapshot,
  type DraftChapter,
  type DraftManuscript,
  type DraftScene,
  type ManuscriptInput,
  type RevisionSnapshot,
  type SceneSnapshot,
  type SceneStatus,
} from '../domain/manuscriptTree.ts';
import {
  canonicalJson,
  canonicalizeBlock,
  createRsBlock,
  deserializeRsBlock,
  sha256,
} from '../domain/rsBlock.ts';

export type RevisionKind = 'initial' | 'edit' | 'restore' | 'import';

export interface CommitOptions {
  /** Révision sur laquelle repose la modification (contrôle optimiste). */
  expectedRevisionId: string;
  /** Identifiant de commande : un même commandId ne produit qu'une révision. */
  commandId?: string;
  kind?: Exclude<RevisionKind, 'initial'>;
  message?: string;
}

export interface RevisionResult {
  revisionId: string;
  manuscriptId: string;
  sequence: number;
  createdAt: string;
  /** Vrai si la commande avait déjà été appliquée. */
  replayed: boolean;
  /** Versions de blocs créées / réutilisées. */
  createdVersions: number;
  reusedVersions: number;
  /** Manifestes de scène créés / réutilisés (partage structurel). */
  createdManifests: number;
  reusedManifests: number;
}

export interface RevisionSummary {
  id: string;
  parentId: string | null;
  sequence: number;
  kind: RevisionKind;
  message: string;
  createdAt: string;
}

export interface AnchorInput {
  revisionId: string;
  blockId: string;
  /** Par défaut : version du bloc présente dans le manifeste de la révision. */
  blockVersionId?: string;
  start: number;
  end: number;
  kind: 'comment' | 'note' | 'marker';
  body?: string;
}

export interface ReadOptions {
  /** Limite la lecture à un chapitre. */
  chapterId?: string;
  /** Limite la lecture à une scène. */
  sceneId?: string;
}

interface ManuscriptState {
  id: string;
  projectId: string;
  headRevisionId: string | null;
  headSequence: number;
}

interface ManifestEntry {
  blockId: string;
  versionId: string;
  /** Texte connu (nouvelle version) ; sinon relu au besoin. */
  text: string | null;
}

interface StructureScene extends DraftScene {
  manifestId: string;
}

interface StructureChapter extends DraftChapter {
  scenes: StructureScene[];
}

const IDENTITY_TABLES = {
  chapter: 'chapters',
  scene: 'scenes',
  block: 'blocks',
} as const;

type IdentityKind = keyof typeof IDENTITY_TABLES;

function manifestHash(entries: readonly ManifestEntry[]): string {
  return sha256(entries.map((entry) => `${entry.blockId}:${entry.versionId}`).join('\n'));
}

/**
 * Révisions immuables des manuscrits (décision D03).
 *
 * Une révision possède un manifeste ordonné de chapitres et de scènes ;
 * chaque scène pointe vers un manifeste de scène immuable et partagé
 * listant ses blocs et leurs versions. Seules les scènes modifiées
 * produisent un nouveau manifeste ; les versions de blocs inchangées sont
 * réutilisées. La publication est conditionnée à la révision attendue :
 * une écriture concurrente retourne CONFLICT sans rien écraser. L'index
 * FTS5 est mis à jour dans la même transaction (réindexation ciblée).
 */
export class RevisionService {
  private readonly database: DatabaseSync;

  private readonly sql: StatementCache;

  constructor(database: DatabaseSync) {
    this.database = database;
    this.sql = new StatementCache(database);
  }

  // ---------------------------------------------------------------------------
  // Écriture

  /** Crée la révision initiale d'un manuscrit qui n'en possède pas encore. */
  writeInitial(manuscriptId: string, input: ManuscriptInput = { chapters: [] }): RevisionResult {
    const parsed = parseManuscriptInput(input);

    return this.guard(() =>
      transaction(this.database, () => {
        const manuscript = this.manuscriptState(manuscriptId);

        if (manuscript.headRevisionId !== null) {
          throw new DomainError('CONFLICT', 'Le manuscrit possède déjà une révision.');
        }

        return this.write(manuscript, 'initial', parsed, undefined, '');
      }),
    );
  }

  /** Enregistre une structure complète comme nouvelle révision. */
  commit(manuscriptId: string, options: CommitOptions, input: ManuscriptInput): RevisionResult {
    return this.commitDraft(manuscriptId, options, parseManuscriptInput(input));
  }

  /** Applique des opérations à la révision attendue et publie le résultat. */
  applyChanges(
    manuscriptId: string,
    options: CommitOptions,
    operations: readonly ChangeOperation[],
  ): RevisionResult {
    return this.guard(() =>
      transaction(this.database, () => {
        const replay = this.replay(manuscriptId, options.commandId);

        if (replay) {
          return replay;
        }

        const base = this.readStructure(options.expectedRevisionId);

        if (base.manuscriptId !== manuscriptId) {
          throw new DomainError('INVALID', 'La révision attendue appartient à un autre manuscrit.');
        }

        const draft = applyChanges(base.draft, operations);
        checkDraft(draft);

        return this.commitDraft(manuscriptId, options, draft);
      }),
    );
  }

  /** Restaure une révision antérieure en créant une nouvelle révision (non destructif). */
  restore(
    manuscriptId: string,
    revisionId: string,
    options: Omit<CommitOptions, 'kind'>,
  ): RevisionResult {
    return this.guard(() =>
      transaction(this.database, () => {
        const target = this.readStructure(revisionId);

        if (target.manuscriptId !== manuscriptId) {
          throw new DomainError('INVALID', 'La révision appartient à un autre manuscrit.');
        }

        return this.commitDraft(
          manuscriptId,
          {
            ...options,
            kind: 'restore',
            message: options.message ?? `Restauration de la révision ${String(target.sequence)}`,
          },
          target.draft,
        );
      }),
    );
  }

  createAnchor(input: AnchorInput): string {
    return this.guard(() =>
      transaction(this.database, () => {
        const revision = this.sql
          .get('SELECT project_id, manuscript_id FROM revisions WHERE id = ?')
          .get(input.revisionId);

        if (!revision) {
          throw new DomainError('NOT_FOUND', 'Révision introuvable.');
        }

        const location = this.sql
          .get(
            `SELECT rs.scene_id, rs.scene_manifest_id, smb.block_version_id
             FROM revision_scenes AS rs
             JOIN scene_manifest_blocks AS smb ON smb.manifest_id = rs.scene_manifest_id
             WHERE rs.revision_id = ? AND smb.block_id = ?`,
          )
          .get(input.revisionId, input.blockId);

        if (!location) {
          throw new DomainError('NOT_FOUND', 'Bloc absent du manifeste de la révision.');
        }

        const id = newId();

        this.sql
          .get(
            `INSERT INTO anchors (
              id, project_id, manuscript_id, revision_id, scene_id, scene_manifest_id,
              block_id, block_version_id, start_offset, end_offset, kind, body, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .run(
            id,
            String(revision['project_id']),
            String(revision['manuscript_id']),
            input.revisionId,
            String(location['scene_id']),
            String(location['scene_manifest_id']),
            input.blockId,
            input.blockVersionId ?? String(location['block_version_id']),
            input.start,
            input.end,
            input.kind,
            input.body ?? '',
            nowIso(),
          );

        return id;
      }),
    );
  }

  // ---------------------------------------------------------------------------
  // Lecture

  headRevisionId(manuscriptId: string): string {
    const state = this.manuscriptState(manuscriptId);

    if (state.headRevisionId === null) {
      throw new DomainError('NOT_FOUND', 'Le manuscrit ne possède aucune révision.');
    }

    return state.headRevisionId;
  }

  readHead(manuscriptId: string, options: ReadOptions = {}): RevisionSnapshot {
    return this.read(this.headRevisionId(manuscriptId), options);
  }

  /** Lit une révision complète (ou un chapitre / une scène) avec le contenu des blocs. */
  read(revisionId: string, options: ReadOptions = {}): RevisionSnapshot {
    const chapterFilter = options.chapterId ?? null;
    const sceneFilter = options.sceneId ?? null;

    const revision = this.sql
      .get('SELECT project_id, manuscript_id, sequence FROM revisions WHERE id = ?')
      .get(revisionId);

    if (!revision) {
      throw new DomainError('NOT_FOUND', 'Révision introuvable.');
    }

    const chapters: ChapterSnapshot[] = [];
    const chaptersById = new Map<string, ChapterSnapshot>();
    const scenesByManifest = new Map<string, SceneSnapshot>();

    for (const row of this.sql
      .get(
        `SELECT chapter_id, title FROM revision_chapters
         WHERE revision_id = ?
           AND (? IS NULL OR chapter_id = ?)
           AND (? IS NULL OR chapter_id = (
             SELECT chapter_id FROM revision_scenes WHERE revision_id = ? AND scene_id = ?
           ))
         ORDER BY position`,
      )
      .all(revisionId, chapterFilter, chapterFilter, sceneFilter, revisionId, sceneFilter)) {
      const chapter: ChapterSnapshot = {
        id: String(row['chapter_id']),
        title: String(row['title']),
        scenes: [],
      };

      chapters.push(chapter);
      chaptersById.set(chapter.id, chapter);
    }

    for (const row of this.sql
      .get(
        `SELECT chapter_id, scene_id, scene_manifest_id, title, status FROM revision_scenes
         WHERE revision_id = ?
           AND (? IS NULL OR chapter_id = ?)
           AND (? IS NULL OR scene_id = ?)
         ORDER BY chapter_id, position`,
      )
      .all(revisionId, chapterFilter, chapterFilter, sceneFilter, sceneFilter)) {
      const scene: SceneSnapshot = {
        id: String(row['scene_id']),
        title: String(row['title']),
        status: String(row['status']) as SceneStatus,
        blocks: [],
      };

      chaptersById.get(String(row['chapter_id']))?.scenes.push(scene);
      scenesByManifest.set(String(row['scene_manifest_id']), scene);
    }

    for (const row of this.sql
      .get(
        `SELECT smb.manifest_id, smb.block_id, smb.block_version_id,
                bv.content_json, bv.content_text, bv.content_hash
         FROM revision_scenes AS rs
         JOIN scene_manifest_blocks AS smb ON smb.manifest_id = rs.scene_manifest_id
         JOIN block_versions AS bv ON bv.id = smb.block_version_id
         WHERE rs.revision_id = ?
           AND (? IS NULL OR rs.chapter_id = ?)
           AND (? IS NULL OR rs.scene_id = ?)
         ORDER BY smb.manifest_id, smb.position`,
      )
      .all(revisionId, chapterFilter, chapterFilter, sceneFilter, sceneFilter)) {
      const blockId = String(row['block_id']);
      const block = deserializeRsBlock(String(row['content_json']), blockId);

      if (sha256(canonicalJson(block)) !== row['content_hash']) {
        throw new DomainError('INVALID', 'Empreinte de bloc incorrecte : contenu refusé.');
      }

      scenesByManifest.get(String(row['manifest_id']))?.blocks.push({
        id: blockId,
        versionId: String(row['block_version_id']),
        hash: String(row['content_hash']),
        text: String(row['content_text']),
        node: block.node,
      });
    }

    return {
      revisionId,
      manuscriptId: String(revision['manuscript_id']),
      projectId: String(revision['project_id']),
      sequence: Number(revision['sequence']),
      chapters,
    };
  }

  /**
   * Structure d'une révision sans contenu de bloc (identifiants, titres,
   * statuts, versions, manifestes). Base peu coûteuse des modifications.
   */
  readStructure(revisionId: string): {
    manuscriptId: string;
    sequence: number;
    draft: DraftManuscript;
  } {
    const revision = this.sql
      .get('SELECT manuscript_id, sequence FROM revisions WHERE id = ?')
      .get(revisionId);

    if (!revision) {
      throw new DomainError('NOT_FOUND', 'Révision introuvable.');
    }

    const chapters: StructureChapter[] = [];
    const chaptersById = new Map<string, StructureChapter>();
    const scenesByManifest = new Map<string, StructureScene>();

    for (const row of this.sql
      .get(
        'SELECT chapter_id, title FROM revision_chapters WHERE revision_id = ? ORDER BY position',
      )
      .all(revisionId)) {
      const chapter: StructureChapter = {
        id: String(row['chapter_id']),
        title: String(row['title']),
        scenes: [],
      };
      chapters.push(chapter);
      chaptersById.set(String(row['chapter_id']), chapter);
    }

    for (const row of this.sql
      .get(
        `SELECT chapter_id, scene_id, scene_manifest_id, title, status FROM revision_scenes
         WHERE revision_id = ? ORDER BY chapter_id, position`,
      )
      .all(revisionId)) {
      const scene: StructureScene = {
        id: String(row['scene_id']),
        title: String(row['title']),
        status: String(row['status']) as SceneStatus,
        manifestId: String(row['scene_manifest_id']),
        blocks: [],
      };
      chaptersById.get(String(row['chapter_id']))?.scenes.push(scene);
      scenesByManifest.set(scene.manifestId, scene);
    }

    for (const row of this.sql
      .get(
        `SELECT smb.manifest_id, smb.block_id, smb.block_version_id
         FROM revision_scenes AS rs
         JOIN scene_manifest_blocks AS smb ON smb.manifest_id = rs.scene_manifest_id
         WHERE rs.revision_id = ?
         ORDER BY smb.manifest_id, smb.position`,
      )
      .all(revisionId)) {
      scenesByManifest.get(String(row['manifest_id']))?.blocks.push({
        id: String(row['block_id']),
        versionId: String(row['block_version_id']),
      });
    }

    return {
      manuscriptId: String(revision['manuscript_id']),
      sequence: Number(revision['sequence']),
      draft: { chapters },
    };
  }

  listRevisions(manuscriptId: string): RevisionSummary[] {
    return this.sql
      .get(
        `SELECT id, parent_id, sequence, kind, message, created_at
         FROM revisions WHERE manuscript_id = ? ORDER BY sequence`,
      )
      .all(manuscriptId)
      .map((row) => ({
        id: String(row['id']),
        parentId: row['parent_id'] === null ? null : String(row['parent_id']),
        sequence: Number(row['sequence']),
        kind: String(row['kind']) as RevisionKind,
        message: String(row['message']),
        createdAt: String(row['created_at']),
      }));
  }

  // ---------------------------------------------------------------------------
  // Interne

  private guard<T>(operation: () => T): T {
    try {
      return operation();
    } catch (error) {
      throw toDomainError(error, 'Enregistrement refusé par les contrôles d’intégrité.');
    }
  }

  private commitDraft(
    manuscriptId: string,
    options: CommitOptions,
    draft: DraftManuscript,
  ): RevisionResult {
    return this.guard(() =>
      transaction(this.database, () => {
        const replay = this.replay(manuscriptId, options.commandId);

        if (replay) {
          return replay;
        }

        const manuscript = this.manuscriptState(manuscriptId);

        if (manuscript.headRevisionId !== options.expectedRevisionId) {
          throw new DomainError(
            'CONFLICT',
            'La révision attendue n’est plus la révision courante du manuscrit.',
          );
        }

        return this.write(
          manuscript,
          options.kind ?? 'edit',
          draft,
          options.commandId,
          options.message ?? '',
        );
      }),
    );
  }

  private manuscriptState(manuscriptId: string): ManuscriptState {
    const row = this.sql
      .get(
        `SELECT m.id, m.project_id, m.head_revision_id, r.sequence AS head_sequence,
                p.deleted_at AS project_deleted_at
         FROM manuscripts AS m
         JOIN projects AS p ON p.id = m.project_id
         LEFT JOIN revisions AS r ON r.id = m.head_revision_id
         WHERE m.id = ?`,
      )
      .get(manuscriptId);

    if (!row) {
      throw new DomainError('NOT_FOUND', 'Manuscrit introuvable.');
    }

    if (row['project_deleted_at'] !== null) {
      throw new DomainError('FORBIDDEN', 'Le projet est dans la corbeille.');
    }

    return {
      id: String(row['id']),
      projectId: String(row['project_id']),
      headRevisionId: row['head_revision_id'] === null ? null : String(row['head_revision_id']),
      headSequence: row['head_sequence'] === null ? 0 : Number(row['head_sequence']),
    };
  }

  private replay(manuscriptId: string, commandId: string | undefined): RevisionResult | null {
    if (commandId === undefined) {
      return null;
    }

    const row = this.sql
      .get('SELECT id, manuscript_id, sequence, created_at FROM revisions WHERE command_id = ?')
      .get(commandId);

    if (!row) {
      return null;
    }

    if (String(row['manuscript_id']) !== manuscriptId) {
      throw new DomainError('INVALID', 'Identifiant de commande déjà utilisé ailleurs.');
    }

    return {
      revisionId: String(row['id']),
      manuscriptId,
      sequence: Number(row['sequence']),
      createdAt: String(row['created_at']),
      replayed: true,
      createdVersions: 0,
      reusedVersions: 0,
      createdManifests: 0,
      reusedManifests: 0,
    };
  }

  /**
   * Retourne l'identifiant à utiliser pour un chapitre, une scène ou un bloc.
   * Un identifiant fourni et inconnu est enregistré (identifiants générés par
   * l'éditeur) ; un identifiant appartenant à un autre manuscrit ou à un autre
   * type d'entité est refusé.
   */
  private ensureIdentity(
    manuscript: ManuscriptState,
    kind: IdentityKind,
    requested: string | undefined,
    createdAt: string,
  ): string {
    if (requested !== undefined) {
      const existing = this.sql
        .get(`SELECT manuscript_id FROM ${IDENTITY_TABLES[kind]} WHERE id = ?`)
        .get(requested);

      if (existing) {
        if (String(existing['manuscript_id']) !== manuscript.id) {
          throw new DomainError('FORBIDDEN', 'Élément appartenant à un autre manuscrit.');
        }

        return requested;
      }

      if (this.sql.get('SELECT 1 FROM entities WHERE id = ?').get(requested)) {
        throw new DomainError('INVALID', 'Identifiant déjà utilisé par une autre entité.');
      }
    }

    const id = requested ?? newId();

    this.sql
      .get('INSERT INTO entities (id, project_id, kind, created_at) VALUES (?, ?, ?, ?)')
      .run(id, manuscript.projectId, kind, createdAt);

    this.sql
      .get(
        `INSERT INTO ${IDENTITY_TABLES[kind]} (id, project_id, manuscript_id, created_at)
         VALUES (?, ?, ?, ?)`,
      )
      .run(id, manuscript.projectId, manuscript.id, createdAt);

    return id;
  }

  /** Version d'un bloc : réutilisée si le contenu canonique existe déjà. */
  private resolveBlock(
    manuscript: ManuscriptState,
    block: DraftScene['blocks'][number],
    createdAt: string,
    stats: { created: number; reused: number },
  ): ManifestEntry {
    if (block.node === undefined) {
      if (block.id === undefined || block.versionId === undefined) {
        throw new DomainError('INVALID', 'Bloc sans contenu.');
      }

      // L'appartenance de la version au bloc et au manuscrit est garantie
      // par la clé étrangère du manifeste de scène.
      stats.reused += 1;
      return { blockId: block.id, versionId: block.versionId, text: null };
    }

    const blockId = this.ensureIdentity(manuscript, 'block', block.id, createdAt);
    const canonical = canonicalizeBlock(createRsBlock(blockId, block.node));

    const existing = this.sql
      .get('SELECT id FROM block_versions WHERE block_id = ? AND content_hash = ?')
      .get(blockId, canonical.hash);

    if (existing) {
      stats.reused += 1;
      return { blockId, versionId: String(existing['id']), text: canonical.text };
    }

    const versionId = newId();

    this.sql
      .get(
        `INSERT INTO block_versions (
          id, project_id, manuscript_id, block_id, content_json, content_text, content_hash,
          created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        versionId,
        manuscript.projectId,
        manuscript.id,
        blockId,
        canonical.json,
        canonical.text,
        canonical.hash,
        createdAt,
      );

    stats.created += 1;
    return { blockId, versionId, text: canonical.text };
  }

  /** Manifeste de scène : réutilisé si la liste (bloc, version) est identique. */
  private resolveManifest(
    manuscript: ManuscriptState,
    sceneId: string,
    entries: readonly ManifestEntry[],
    createdAt: string,
  ): { id: string; created: boolean } {
    const hash = manifestHash(entries);

    const existing = this.sql
      .get('SELECT id FROM scene_manifests WHERE scene_id = ? AND content_hash = ?')
      .get(sceneId, hash);

    if (existing) {
      return { id: String(existing['id']), created: false };
    }

    const id = newId();

    this.sql
      .get(
        `INSERT INTO scene_manifests (
          id, project_id, manuscript_id, scene_id, content_hash, block_count, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(id, manuscript.projectId, manuscript.id, sceneId, hash, entries.length, createdAt);

    const insert = this.sql.get(
      `INSERT INTO scene_manifest_blocks (
        manifest_id, manuscript_id, scene_id, position, block_id, block_version_id
      ) VALUES (?, ?, ?, ?, ?, ?)`,
    );

    for (const [position, entry] of entries.entries()) {
      insert.run(id, manuscript.id, sceneId, position, entry.blockId, entry.versionId);
    }

    return { id, created: true };
  }

  private write(
    manuscript: ManuscriptState,
    kind: RevisionKind,
    input: DraftManuscript,
    commandId: string | undefined,
    message: string,
  ): RevisionResult {
    const createdAt = nowIso();
    const revisionId = newId();
    const sequence = manuscript.headSequence + 1;
    const versions = { created: 0, reused: 0 };
    const manifests = { created: 0, reused: 0 };

    this.sql
      .get(
        `INSERT INTO revisions (
          id, project_id, manuscript_id, parent_id, sequence, kind, command_id, message, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        revisionId,
        manuscript.projectId,
        manuscript.id,
        manuscript.headRevisionId,
        sequence,
        kind,
        commandId ?? null,
        message,
        createdAt,
      );

    const insertChapter = this.sql.get(
      `INSERT INTO revision_chapters (revision_id, manuscript_id, chapter_id, position, title)
       VALUES (?, ?, ?, ?, ?)`,
    );
    const insertScene = this.sql.get(
      `INSERT INTO revision_scenes (
        revision_id, manuscript_id, chapter_id, scene_id, scene_manifest_id,
        position, title, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    );

    const sceneManifests = new Map<string, { manifestId: string; entries: ManifestEntry[] }>();

    for (const [chapterPosition, chapter] of input.chapters.entries()) {
      const chapterId = this.ensureIdentity(manuscript, 'chapter', chapter.id, createdAt);

      insertChapter.run(revisionId, manuscript.id, chapterId, chapterPosition, chapter.title);

      for (const [scenePosition, scene] of chapter.scenes.entries()) {
        const sceneId = this.ensureIdentity(manuscript, 'scene', scene.id, createdAt);
        const entries = scene.blocks.map((block) =>
          this.resolveBlock(manuscript, block, createdAt, versions),
        );
        const manifest = this.resolveManifest(manuscript, sceneId, entries, createdAt);

        if (manifest.created) {
          manifests.created += 1;
        } else {
          manifests.reused += 1;
        }

        sceneManifests.set(sceneId, { manifestId: manifest.id, entries });

        insertScene.run(
          revisionId,
          manuscript.id,
          chapterId,
          sceneId,
          manifest.id,
          scenePosition,
          scene.title,
          scene.status ?? 'draft',
        );
      }
    }

    this.sql
      .get('UPDATE manuscripts SET head_revision_id = ?, updated_at = ? WHERE id = ?')
      .run(revisionId, createdAt, manuscript.id);

    this.reindex(manuscript, sceneManifests);

    return {
      revisionId,
      manuscriptId: manuscript.id,
      sequence,
      createdAt,
      replayed: false,
      createdVersions: versions.created,
      reusedVersions: versions.reused,
      createdManifests: manifests.created,
      reusedManifests: manifests.reused,
    };
  }

  /**
   * Réindexation ciblée : seules les scènes dont le manifeste a changé
   * (ou qui ont disparu) sont comparées ; seuls les blocs ajoutés,
   * modifiés ou retirés sont réindexés.
   */
  private reindex(
    manuscript: ManuscriptState,
    next: Map<string, { manifestId: string; entries: ManifestEntry[] }>,
  ): void {
    const previousScenes = new Map<string, string>();

    if (manuscript.headRevisionId !== null) {
      for (const row of this.sql
        .get('SELECT scene_id, scene_manifest_id FROM revision_scenes WHERE revision_id = ?')
        .all(manuscript.headRevisionId)) {
        previousScenes.set(String(row['scene_id']), String(row['scene_manifest_id']));
      }
    }

    const before = new Map<string, string>();
    const after = new Map<string, ManifestEntry>();
    const manifestBlocks = this.sql.get(
      'SELECT block_id, block_version_id FROM scene_manifest_blocks WHERE manifest_id = ?',
    );

    for (const [sceneId, manifestId] of previousScenes) {
      if (next.get(sceneId)?.manifestId === manifestId) {
        continue;
      }

      for (const row of manifestBlocks.all(manifestId)) {
        before.set(String(row['block_id']), String(row['block_version_id']));
      }
    }

    for (const [sceneId, scene] of next) {
      if (previousScenes.get(sceneId) === scene.manifestId) {
        continue;
      }

      for (const entry of scene.entries) {
        after.set(entry.blockId, entry);
      }
    }

    const rowidOf = this.sql.get('SELECT rowid FROM blocks WHERE id = ?');
    const remove = this.sql.get('DELETE FROM search_index WHERE rowid = ?');
    const insert = this.sql.get(
      `INSERT INTO search_index (rowid, text, block_id, manuscript_id, project_id)
       VALUES (?, ?, ?, ?, ?)`,
    );
    const textOf = this.sql.get('SELECT content_text FROM block_versions WHERE id = ?');
    const rowid = (blockId: string): number => Number(rowidOf.get(blockId)?.['rowid']);

    for (const blockId of before.keys()) {
      if (!after.has(blockId)) {
        remove.run(rowid(blockId));
      }
    }

    for (const entry of after.values()) {
      const previousVersion = before.get(entry.blockId);

      if (previousVersion === entry.versionId) {
        continue;
      }

      const id = rowid(entry.blockId);

      if (previousVersion !== undefined) {
        remove.run(id);
      }

      const text = entry.text ?? String(textOf.get(entry.versionId)?.['content_text']);

      insert.run(id, text, entry.blockId, manuscript.id, manuscript.projectId);
    }
  }
}
