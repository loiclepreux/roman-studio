/**
 * CAMP-009 — Mesures de performance POC-03A (CRIT-081 à CRIT-088).
 *
 * Usage : pnpm --filter @roman-studio/poc-03a-sqlite bench [--small]
 *
 * Génère un corpus fictif déterministe (CORPUS-014 : 50 000 blocs,
 * 2 000 000 de mots, 500 révisions, 10 manuscrits dans 5 projets),
 * puis mesure chaque scénario 10 fois (médiane et maximum, à chaud).
 * Le résultat est écrit dans fixtures/evidence/ (exclu de Git).
 */
import { mkdirSync, mkdtempSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { cpus, totalmem, tmpdir } from 'node:os';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

import { openDatabase } from '../src/database/connection.ts';
import { migrateDatabase } from '../src/database/migrate.ts';
import { ProjectService } from '../src/services/projectService.ts';
import { RevisionService } from '../src/services/revisionService.ts';
import { SearchService } from '../src/services/searchService.ts';
import { IntegrityService } from '../src/services/integrityService.ts';
import {
  GENERATOR_VERSION,
  createRandom,
  generateManuscript,
  sentence,
} from '../fixtures/generators/corpus.ts';

const SMALL = process.argv.includes('--small');
const SEED = 20261207;
const RUNS = 10;

const SHAPE = SMALL
  ? {
      projects: 1,
      manuscriptsPerProject: 2,
      chapters: 10,
      scenes: 5,
      blocks: 20,
      words: 40,
      revisions: 10,
    }
  : {
      projects: 5,
      manuscriptsPerProject: 2,
      chapters: 50,
      scenes: 5,
      blocks: 20,
      words: 40,
      revisions: 50,
    };

function print(line = ''): void {
  process.stdout.write(`${line}\n`);
}

interface Measure {
  id: string;
  label: string;
  thresholdMs: number;
  medianMs: number;
  maxMs: number;
  ok: boolean;
}

function measure(
  id: string,
  label: string,
  thresholdMs: number,
  operation: (run: number) => void,
): Measure {
  const durations: number[] = [];

  for (let run = 0; run < RUNS; run += 1) {
    const start = performance.now();
    operation(run);
    durations.push(performance.now() - start);
  }

  durations.sort((left, right) => left - right);
  const medianMs = ((durations[4] ?? 0) + (durations[5] ?? 0)) / 2;
  const maxMs = durations.at(-1) ?? 0;

  return { id, label, thresholdMs, medianMs, maxMs, ok: maxMs <= thresholdMs };
}

const directory = mkdtempSync(join(tmpdir(), 'rs-bench-'));
const path = join(directory, 'corpus-014.sqlite');
const random = createRandom(SEED);

try {
  // --------------------------------------------------------------------------
  // Génération
  const generationStart = performance.now();
  let database = openDatabase(path);
  migrateDatabase(database);

  let projects = new ProjectService(database);
  const manuscripts: { id: string; projectId: string; firstBlock: string; firstScene: string }[] =
    [];
  let characterId = '';
  let referenceChapter = { manuscriptId: '', chapterId: '', sceneId: '' };
  let historical = '';
  let totalWords = 0;
  let totalBlocks = 0;

  for (let p = 0; p < SHAPE.projects; p += 1) {
    const project = projects.createProject(`Projet fictif ${String(p + 1)}`, { isDemo: true });

    for (let c = 0; c < (SMALL ? 20 : 200); c += 1) {
      const entity = projects.createEntity(
        project.id,
        'character',
        `Personnage ${String(c + 1)}`,
        sentence(random, 30),
      );
      characterId = entity.id;
    }

    for (let m = 0; m < SHAPE.manuscriptsPerProject; m += 1) {
      const chapters = generateManuscript(random, {
        chapters: SHAPE.chapters,
        scenesPerChapter: SHAPE.scenes,
        blocksPerScene: SHAPE.blocks,
        wordsPerBlock: SHAPE.words,
      });

      const { manuscript, revision } = projects.createManuscript(
        project.id,
        `Manuscrit ${String(m + 1)}`,
        { chapters },
      );
      const blocks = chapters.flatMap((chapter) => chapter.scenes.flatMap((scene) => scene.blocks));
      totalBlocks += blocks.length;
      totalWords += blocks.length * SHAPE.words;

      let expected = revision.revisionId;

      if (!historical) {
        historical = revision.revisionId;
      }

      for (let r = 1; r < SHAPE.revisions; r += 1) {
        const operations = Array.from({ length: 5 }, () => {
          const block = blocks[Math.floor(random() * blocks.length)];
          return {
            op: 'setBlock' as const,
            blockId: block?.id ?? '',
            node: {
              type: 'paragraph' as const,
              content: [{ type: 'text' as const, text: sentence(random, SHAPE.words) }],
            },
          };
        });

        expected = projects.revisions.applyChanges(
          manuscript.id,
          { expectedRevisionId: expected },
          operations,
        ).revisionId;
      }

      manuscripts.push({
        id: manuscript.id,
        projectId: project.id,
        firstBlock: chapters[0]?.scenes[0]?.blocks[0]?.id ?? '',
        firstScene: chapters[0]?.scenes[0]?.id ?? '',
      });
    }
  }

  // Manuscrit de référence : un chapitre de 20 000 mots (500 blocs × 40 mots).
  {
    const first = manuscripts[0];
    if (!first) {
      throw new Error('Corpus vide.');
    }

    const chapters = generateManuscript(random, {
      chapters: 1,
      scenesPerChapter: 25,
      blocksPerScene: 20,
      wordsPerBlock: 40,
    });
    const { manuscript } = projects.createManuscript(first.projectId, 'Chapitre de référence', {
      chapters,
    });
    referenceChapter = {
      manuscriptId: manuscript.id,
      chapterId: chapters[0]?.id ?? '',
      sceneId: chapters[0]?.scenes[0]?.id ?? '',
    };
  }

  database.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  database.close();

  const generationMs = performance.now() - generationStart;

  // --------------------------------------------------------------------------
  // Mesures
  const measures: Measure[] = [];

  measures.push(
    measure('CRIT-081', 'Ouverture d’une base volumineuse', 1000, () => {
      const connection = openDatabase(path);
      connection.prepare('SELECT COUNT(*) FROM projects').get();
      connection.close();
    }),
  );

  database = openDatabase(path);
  projects = new ProjectService(database);
  const revisions = new RevisionService(database);
  const search = new SearchService(database);
  const target = manuscripts[0];

  if (!target) {
    throw new Error('Corpus vide.');
  }

  const referenceHead = revisions.headRevisionId(referenceChapter.manuscriptId);

  measures.push(
    measure('CRIT-082', 'Lecture d’un chapitre de 20 000 mots', 500, () => {
      revisions.read(referenceHead, { chapterId: referenceChapter.chapterId });
    }),
  );

  measures.push(
    measure('CRIT-083', 'Lecture d’une scène de référence', 100, () => {
      revisions.read(referenceHead, { sceneId: referenceChapter.sceneId });
    }),
  );

  measures.push(
    measure('CRIT-084', 'Lecture d’une fiche personnage', 250, () => {
      database.prepare('SELECT * FROM characters WHERE id = ?').get(characterId);
      database
        .prepare('SELECT * FROM entity_relations WHERE source_id = ? OR target_id = ?')
        .all(characterId, characterId);
    }),
  );

  measures.push(
    measure(
      'CRIT-085',
      'Enregistrement d’un bloc modifié (manuscrit de 5 000 blocs)',
      100,
      (run) => {
        revisions.applyChanges(
          target.id,
          { expectedRevisionId: revisions.headRevisionId(target.id) },
          [
            {
              op: 'setBlock',
              blockId: target.firstBlock,
              node: {
                type: 'paragraph',
                content: [{ type: 'text', text: `Mesure ${String(run)}.` }],
              },
            },
          ],
        );
      },
    ),
  );

  measures.push(
    measure('CRIT-086', 'Enregistrement d’une révision de référence (20 blocs)', 500, (run) => {
      revisions.applyChanges(
        target.id,
        { expectedRevisionId: revisions.headRevisionId(target.id) },
        Array.from({ length: 20 }, (_, index) => ({
          op: 'insertBlock' as const,
          sceneId: target.firstScene,
          index: 0,
          node: {
            type: 'paragraph' as const,
            content: [
              {
                type: 'text' as const,
                text: `Ajout ${String(run)}-${String(index)} ${sentence(random, 40)}`,
              },
            ],
          },
        })),
      );
    }),
  );

  measures.push(
    measure('CRIT-087', 'Recherche FTS5 sur base volumineuse', 500, (run) => {
      search.search(
        target.projectId,
        ['lamor', 'vi*', '"sel tan"', 'chanmè', 'bou'][run % 5] ?? 'la',
      );
    }),
  );

  measures.push(
    measure('CRIT-088', 'Lecture d’une révision historique (5 000 blocs)', 500, () => {
      revisions.read(historical);
    }),
  );

  const integrityStart = performance.now();
  const integrity = new IntegrityService(database).check();
  const integrityMs = performance.now() - integrityStart;

  const counts = Object.fromEntries(
    [
      'projects',
      'manuscripts',
      'blocks',
      'block_versions',
      'revisions',
      'revision_scenes',
      'scene_manifests',
      'scene_manifest_blocks',
      'characters',
    ].map((table) => [
      table,
      Number(database.prepare(`SELECT COUNT(*) AS total FROM ${table}`).get()?.['total']),
    ]),
  );

  database.close();

  const sizeMb = statSync(path).size / 1024 / 1024;

  const result = {
    date: new Date().toISOString(),
    generator: { version: GENERATOR_VERSION, seed: SEED, shape: SHAPE, small: SMALL },
    environment: {
      node: process.version,
      platform: `${process.platform} ${process.arch}`,
      cpus: cpus().length,
      cpuModel: cpus()[0]?.model ?? 'inconnu',
      memoryGb: Math.round(totalmem() / 1024 ** 3),
    },
    corpus: {
      totalWords,
      totalBlocks,
      counts,
      sizeMb: Number(sizeMb.toFixed(1)),
      generationMs: Math.round(generationMs),
    },
    integrity: {
      ok: integrity.ok,
      issues: integrity.issues.length,
      durationMs: Math.round(integrityMs),
    },
    measures,
  };

  const evidence = fileURLToPath(new URL('../fixtures/evidence/', import.meta.url));
  mkdirSync(evidence, { recursive: true });
  const file = join(
    evidence,
    `benchmark-${SMALL ? 'small-' : ''}${result.date.replaceAll(':', '-')}.json`,
  );
  writeFileSync(file, `${JSON.stringify(result, null, 2)}\n`);

  print(
    `Corpus : ${String(totalBlocks)} blocs, ${String(totalWords)} mots, ${String(counts['revisions'])} révisions, ${sizeMb.toFixed(1)} Mio, généré en ${(generationMs / 1000).toFixed(1)} s`,
  );
  print(
    `Intégrité : ${integrity.ok ? 'OK' : `${String(integrity.issues.length)} anomalie(s)`} (${String(Math.round(integrityMs))} ms)`,
  );
  print('');
  print('| Critère | Scénario | Seuil | Médiane | Maximum | Résultat |');
  print('| --- | --- | --- | --- | --- | --- |');
  for (const item of measures) {
    print(
      `| ${item.id} | ${item.label} | ${String(item.thresholdMs)} ms | ${item.medianMs.toFixed(1)} ms | ${item.maxMs.toFixed(1)} ms | ${item.ok ? 'Conforme' : 'Non conforme'} |`,
    );
  }
  print('');
  print(`Preuve : ${file}`);
} finally {
  rmSync(directory, { recursive: true, force: true });
}
