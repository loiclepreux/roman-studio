/**
 * Générateur déterministe d'espaces de travail fictifs (protocole § 17-18).
 *
 * Graine fixe, identifiants reproductibles, UTF-8. Les ressources mêlent
 * données incompressibles (octets pseudo-aléatoires, comme des images) et
 * données compressibles (texte, SVG, JSON). Aucun contenu réel.
 */
import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';

import {
  createRandom,
  generateManuscript,
  seededId,
  sentence,
} from '../../../poc-03a-sqlite/fixtures/generators/corpus.ts';
import { ProjectService } from '../../../poc-03a-sqlite/src/services/projectService.ts';
import type { FileSystem } from '../../src/fileSystem.ts';
import {
  addAsset,
  createSnapshot,
  createWorkspace,
  type AssetKind,
} from '../../src/workspace/workspace.ts';

export const GENERATOR_VERSION = '1.0.0';

export interface CorpusProfile {
  name: string;
  projects: number;
  manuscriptsPerProject: number;
  chapters: number;
  scenesPerChapter: number;
  blocksPerScene: number;
  wordsPerBlock: number;
  characters: number;
  places: number;
  events: number;
  /** Révisions supplémentaires par manuscrit (en plus de l'initiale). */
  revisions: number;
  snapshots: number;
  assets: number;
  assetBytes: number;
}

/** Profils du protocole (§ 17), volumes de ressources à l'échelle 1. */
export const PROFILES = {
  empty: {
    name: 'CORPUS-001',
    projects: 0,
    manuscriptsPerProject: 0,
    chapters: 0,
    scenesPerChapter: 0,
    blocksPerScene: 0,
    wordsPerBlock: 0,
    characters: 0,
    places: 0,
    events: 0,
    revisions: 0,
    snapshots: 0,
    assets: 0,
    assetBytes: 0,
  },
  minimal: {
    name: 'CORPUS-002',
    projects: 1,
    manuscriptsPerProject: 1,
    chapters: 1,
    scenesPerChapter: 1,
    blocksPerScene: 3,
    wordsPerBlock: 33,
    characters: 1,
    places: 1,
    events: 1,
    revisions: 0,
    snapshots: 1,
    assets: 1,
    assetBytes: 1_000_000,
  },
  standard: {
    name: 'CORPUS-003',
    projects: 1,
    manuscriptsPerProject: 1,
    chapters: 20,
    scenesPerChapter: 5,
    blocksPerScene: 20,
    wordsPerBlock: 40,
    characters: 30,
    places: 20,
    events: 100,
    revisions: 19,
    snapshots: 5,
    assets: 20,
    assetBytes: 50_000_000,
  },
  illustrated: {
    name: 'CORPUS-004',
    projects: 1,
    manuscriptsPerProject: 1,
    chapters: 30,
    scenesPerChapter: 5,
    blocksPerScene: 20,
    wordsPerBlock: 40,
    characters: 50,
    places: 30,
    events: 150,
    revisions: 29,
    snapshots: 10,
    assets: 200,
    assetBytes: 500_000_000,
  },
  saga: {
    name: 'CORPUS-005',
    projects: 1,
    manuscriptsPerProject: 5,
    chapters: 30,
    scenesPerChapter: 5,
    blocksPerScene: 20,
    wordsPerBlock: 40,
    characters: 250,
    places: 150,
    events: 750,
    revisions: 19,
    snapshots: 25,
    assets: 500,
    assetBytes: 1_000_000_000,
  },
  multiprojects: {
    name: 'CORPUS-006',
    projects: 5,
    manuscriptsPerProject: 2,
    chapters: 30,
    scenesPerChapter: 5,
    blocksPerScene: 20,
    wordsPerBlock: 40,
    characters: 100,
    places: 60,
    events: 300,
    revisions: 19,
    snapshots: 5,
    assets: 200,
    assetBytes: 2_000_000_000,
  },
  history: {
    name: 'CORPUS-007',
    projects: 1,
    manuscriptsPerProject: 2,
    chapters: 20,
    scenesPerChapter: 5,
    blocksPerScene: 20,
    wordsPerBlock: 40,
    characters: 10,
    places: 10,
    events: 10,
    revisions: 249,
    snapshots: 25,
    assets: 100,
    assetBytes: 100_000_000,
  },
  large: {
    name: 'CORPUS-017',
    projects: 5,
    manuscriptsPerProject: 2,
    chapters: 50,
    scenesPerChapter: 5,
    blocksPerScene: 20,
    wordsPerBlock: 40,
    characters: 100,
    places: 60,
    events: 300,
    revisions: 49,
    snapshots: 10,
    assets: 5000,
    assetBytes: 5_000_000_000,
  },
} as const satisfies Record<string, CorpusProfile>;

export type ProfileName = keyof typeof PROFILES;

const KINDS: readonly AssetKind[] = ['images', 'covers', 'maps', 'documents'];

const NOISE_BYTES = 1024 * 1024;
const noiseCache = new Map<number, Buffer>();

/** Bloc de bruit déterministe de 1 Mio (au-delà de la fenêtre DEFLATE de 32 Kio). */
function noise(seed: number): Buffer {
  let block = noiseCache.get(seed);

  if (!block) {
    const random = createRandom(seed ^ 0x5eed);
    block = Buffer.allocUnsafe(NOISE_BYTES);
    for (let index = 0; index < NOISE_BYTES; index += 4) {
      block.writeUInt32LE(Math.floor(random() * 0x1_0000_0000) >>> 0, index);
    }
    noiseCache.set(seed, block);
  }

  return block;
}

/** Contenu de ressource déterministe : 3/4 incompressible, 1/4 texte. */
function assetBytes(
  random: () => number,
  seed: number,
  size: number,
  kind: AssetKind,
): { data: Buffer; extension: string } {
  const data = Buffer.allocUnsafe(size);
  const compressibleFrom = Math.floor(size * 0.75);
  const block = noise(seed);
  const offset = Math.floor(random() * NOISE_BYTES);

  for (let position = 0, start = offset; position < compressibleFrom; start = 0) {
    const length = Math.min(NOISE_BYTES - start, compressibleFrom - position);
    block.copy(data, position, start, start + length);
    position += length;
  }

  const text = Buffer.from(`${sentence(random, 20)} `);
  for (let position = compressibleFrom; position < size; position += text.length) {
    text.copy(data, position, 0, Math.min(text.length, size - position));
  }

  const extension = { images: 'png', covers: 'jpg', maps: 'webp', documents: 'pdf' }[kind];
  return { data, extension };
}

export interface GeneratedWorkspace {
  directory: string;
  projectIds: string[];
  manuscriptIds: string[];
  assetCount: number;
  assetBytes: number;
}

/**
 * Crée un espace de travail complet.
 * `assetScale` réduit le volume des ressources (essais rapides).
 */
export async function generateWorkspace(
  fs: FileSystem,
  directory: string,
  profileName: ProfileName,
  options: { seed?: number; assetScale?: number; structureScale?: number } = {},
): Promise<GeneratedWorkspace> {
  const full: CorpusProfile = PROFILES[profileName];
  const structure = options.structureScale ?? 1;
  const scaled = (value: number, minimum: number): number =>
    value === 0 ? 0 : Math.max(minimum, Math.round(value * structure));
  // Réduction de structure pour les essais rapides ; volumes complets : bench.
  const profile: CorpusProfile = {
    ...full,
    chapters: scaled(full.chapters, 1),
    characters: scaled(full.characters, 1),
    places: scaled(full.places, 1),
    events: scaled(full.events, 1),
    revisions: scaled(full.revisions, 1),
    snapshots: scaled(full.snapshots, 1),
    assets: scaled(full.assets, 1),
  };
  const random = createRandom(options.seed ?? 20261208);
  const scale = options.assetScale ?? 1;
  const database: DatabaseSync = await createWorkspace(fs, directory, `Espace ${profile.name}`);
  const result: GeneratedWorkspace = {
    directory,
    projectIds: [],
    manuscriptIds: [],
    assetCount: 0,
    assetBytes: 0,
  };

  try {
    const projects = new ProjectService(database);

    for (let p = 0; p < profile.projects; p += 1) {
      const project = projects.createProject(`Projet fictif ${String(p + 1)}`, { isDemo: true });
      result.projectIds.push(project.id);

      for (const [kind, total] of [
        ['character', profile.characters],
        ['place', profile.places],
        ['event', profile.events],
      ] as const) {
        for (let index = 0; index < Math.ceil(total / profile.projects); index += 1) {
          projects.createEntity(
            project.id,
            kind,
            `${kind} ${String(index + 1)}`,
            sentence(random, 12),
          );
        }
      }

      for (let m = 0; m < profile.manuscriptsPerProject; m += 1) {
        const chapters = generateManuscript(random, {
          chapters: profile.chapters,
          scenesPerChapter: profile.scenesPerChapter,
          blocksPerScene: profile.blocksPerScene,
          wordsPerBlock: profile.wordsPerBlock,
        });
        const { manuscript, revision } = projects.createManuscript(
          project.id,
          `Tome ${String(m + 1)}`,
          { chapters },
        );
        result.manuscriptIds.push(manuscript.id);

        const blocks = chapters.flatMap((chapter) =>
          chapter.scenes.flatMap((scene) => scene.blocks),
        );
        let head = revision.revisionId;
        const revisionIds = [head];

        for (let r = 0; r < profile.revisions; r += 1) {
          const block = blocks[Math.floor(random() * blocks.length)];
          head = projects.revisions.applyChanges(manuscript.id, { expectedRevisionId: head }, [
            {
              op: 'setBlock',
              blockId: block?.id ?? '',
              node: {
                type: 'paragraph',
                content: [{ type: 'text', text: sentence(random, profile.wordsPerBlock || 5) }],
              },
            },
          ]).revisionId;
          revisionIds.push(head);
        }

        for (
          let s = 0;
          s <
          Math.ceil(
            profile.snapshots / Math.max(1, profile.projects * profile.manuscriptsPerProject),
          );
          s += 1
        ) {
          const target =
            revisionIds[Math.floor((s * revisionIds.length) / Math.max(1, profile.snapshots))] ??
            head;
          createSnapshot(database, manuscript.id, target, `Snapshot ${String(s + 1)}`);
        }

        // Une ancre sur le premier bloc (CRIT-049).
        const firstBlock = blocks[0];
        if (firstBlock?.id) {
          projects.revisions.createAnchor({
            revisionId: head,
            blockId: firstBlock.id,
            start: 0,
            end: 1,
            kind: 'comment',
            body: 'Note fictive',
          });
        }
      }
    }

    const perAsset =
      profile.assets > 0
        ? Math.max(1024, Math.floor((profile.assetBytes * scale) / profile.assets))
        : 0;
    const firstProject = result.projectIds[0];

    for (let a = 0; a < profile.assets && firstProject; a += 1) {
      const kind = KINDS[a % KINDS.length] ?? 'images';
      const projectId = result.projectIds[a % result.projectIds.length] ?? firstProject;
      const { data, extension } = assetBytes(random, options.seed ?? 20261208, perAsset, kind);
      await addAsset(fs, directory, database, projectId, kind, data, extension, seededId(random));
      result.assetCount += 1;
      result.assetBytes += data.length;
    }

    // Activité WAL laissée en place (CORPUS-008) : aucune vidange forcée.
    return result;
  } finally {
    database.close();
  }
}

export function workspacePath(root: string, name: string): string {
  return join(root, name);
}
