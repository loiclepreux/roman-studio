/**
 * CAMP-008 — Recherche FTS5 (CORPUS-013 : 1 000 blocs, 50 recherches).
 * Traçabilité : REQ-FUN-033.01, REQ-FUN-012.03 (réindexation ciblée).
 */
import type { DatabaseSync } from 'node:sqlite';

import { afterAll, beforeAll, describe, expect, test } from 'vitest';

import { newId } from '../src/domain/ids.ts';
import type { ChapterInput } from '../src/domain/manuscriptTree.ts';
import { ProjectService } from '../src/services/projectService.ts';
import { SearchService, toFtsQuery } from '../src/services/searchService.ts';
import { IntegrityService } from '../src/services/integrityService.ts';
import { createDatabase, paragraph, seedMinimal } from './helpers.ts';

/**
 * Corpus déterministe : 1 000 blocs. Chaque bloc contient un marqueur
 * unique `mkNNNN`, un mot de cycle et une phrase accentuée tous les 10 blocs.
 * Les résultats attendus sont calculés à partir des règles du générateur,
 * indépendamment du moteur FTS.
 */
const CYCLE = [
  'lune',
  'forêt',
  'rivière',
  'château',
  'orage',
  'lanterne',
  'été',
  'hiver',
  'épée',
  'cœur',
];

function blockText(index: number): string {
  const cycle = CYCLE[index % CYCLE.length] ?? '';
  const accent = index % 10 === 0 ? ' Élodie traversa la clairière.' : '';
  return `Fragment mk${String(index).padStart(4, '0')} ${cycle}.${accent}`;
}

let database: DatabaseSync;
let search: SearchService;
let projectId: string;
let otherProjectId: string;
let manuscriptId: string;

beforeAll(() => {
  database = createDatabase();

  const projects = new ProjectService(database);
  const project = projects.createProject('Corpus FTS');
  projectId = project.id;

  const chapters: ChapterInput[] = Array.from({ length: 10 }, (_, c) => ({
    title: `Chapitre ${String(c + 1)}`,
    scenes: Array.from({ length: 10 }, (_, s) => ({
      title: `Scène ${String(s + 1)}`,
      blocks: Array.from({ length: 10 }, (_, b) => ({
        node: paragraph(blockText(c * 100 + s * 10 + b)),
      })),
    })),
  }));

  manuscriptId = projects.createManuscript(projectId, 'Corpus', { chapters }).manuscript.id;

  // Projet voisin contenant les mêmes mots : ne doit jamais apparaître.
  const other = seedMinimal(database, 'Projet voisin');
  otherProjectId = other.project.id;
  other.revisions.applyChanges(
    other.manuscript.id,
    { expectedRevisionId: other.revision.revisionId },
    [{ op: 'setBlock', blockId: other.ids.blocks[0], node: paragraph('lune Élodie mk0001') }],
  );

  search = new SearchService(database);
});

afterAll(() => {
  database.close();
});

describe('Recherches (50)', () => {
  test.each(CYCLE.map((word) => [word]))('Mot simple « %s » → 100 résultats', (word) => {
    expect(search.search(projectId, word, { limit: 500 })).toHaveLength(100);
  });

  test.each(
    Array.from({ length: 10 }, (_, i) => [
      `mk${String(i * 97).padStart(4, '0')} ${CYCLE[(i * 97) % 10] ?? ''}`,
    ]),
  )('Plusieurs mots « %s » → 1 résultat', (query) => {
    expect(search.search(projectId, query)).toHaveLength(1);
  });

  test.each([
    ['"Élodie traversa"', 100],
    ['"traversa la clairière"', 100],
    ['"la clairière traversa"', 0],
    ['"Fragment mk0010"', 1],
    ['"mk0010 orage"', 0],
  ] as const)('Expression exacte %s → %i', (query, expected) => {
    expect(search.search(projectId, query, { limit: 500 })).toHaveLength(expected);
  });

  test.each([
    ['mk000*', 10],
    ['mk01*', 100],
    ['lant*', 100],
    ['clair*', 100],
    ['frag*', 500],
  ] as const)('Préfixe %s → %i', (query, expected) => {
    expect(search.search(projectId, query, { limit: 500 })).toHaveLength(Math.min(expected, 500));
  });

  test.each([
    ['elodie', 100],
    ['ÉLODIE', 100],
    ['foret', 100],
    ['chateau', 100],
    ['epee', 100],
  ] as const)('Accents « %s » → %i', (query, expected) => {
    expect(search.search(projectId, query, { limit: 500 })).toHaveLength(expected);
  });

  test.each(['dragon', 'mk9999', 'NEAR(lune foret)', '"', 'lune AND NOT'])(
    'Sans résultat ou syntaxe neutralisée « %s »',
    (query) => {
      const hits = search.search(projectId, query);
      expect(Array.isArray(hits)).toBe(true);
      expect(hits.every((hit) => hit.manuscriptId === manuscriptId)).toBe(true);
    },
  );
});

describe('Cohérence transactionnelle de l’index', () => {
  test('Après insertion, modification, suppression et ROLLBACK', () => {
    const local = createDatabase();
    const seed = seedMinimal(local);
    const localSearch = new SearchService(local);
    const id = newId();

    const inserted = seed.revisions.applyChanges(
      seed.manuscript.id,
      { expectedRevisionId: seed.revision.revisionId },
      [{ op: 'insertBlock', sceneId: seed.ids.scene, blockId: id, node: paragraph('Zéphyr') }],
    );
    // Après insertion (3).
    expect(localSearch.search(seed.project.id, 'zephyr').map((hit) => hit.blockId)).toEqual([id]);
    expect(localSearch.search(seed.project.id, 'Zéphyr')).toHaveLength(1);
    expect(localSearch.search(seed.project.id, 'zeph*')).toHaveLength(1);

    const modified = seed.revisions.applyChanges(
      seed.manuscript.id,
      { expectedRevisionId: inserted.revisionId },
      [{ op: 'setBlock', blockId: id, node: paragraph('Mistral') }],
    );
    // Après modification (3).
    expect(localSearch.search(seed.project.id, 'zephyr')).toHaveLength(0);
    expect(localSearch.search(seed.project.id, 'mistral')).toHaveLength(1);
    expect(localSearch.search(seed.project.id, 'mistr*')).toHaveLength(1);

    const removed = seed.revisions.applyChanges(
      seed.manuscript.id,
      { expectedRevisionId: modified.revisionId },
      [{ op: 'removeBlock', blockId: id }],
    );
    // Après suppression (2).
    expect(localSearch.search(seed.project.id, 'mistral')).toHaveLength(0);
    expect(localSearch.search(seed.project.id, 'bloc')).toHaveLength(3);

    // ROLLBACK : une révision refusée ne modifie pas l'index.
    expect(() =>
      seed.revisions.applyChanges(seed.manuscript.id, { expectedRevisionId: removed.revisionId }, [
        { op: 'insertBlock', sceneId: seed.ids.scene, node: paragraph('Sirocco') },
        { op: 'removeBlock', blockId: newId() },
      ]),
    ).toThrow();
    // Après ROLLBACK (2).
    expect(localSearch.search(seed.project.id, 'sirocco')).toHaveLength(0);
    expect(localSearch.search(seed.project.id, 'bloc')).toHaveLength(3);

    expect(new IntegrityService(local).check()).toEqual({ ok: true, issues: [] });
    local.close();
  });

  test('CRIT-080 — aucun résultat d’un autre projet', () => {
    const own = search.search(projectId, 'lune', { limit: 500 });
    const other = search.search(otherProjectId, 'lune', { limit: 500 });

    expect(own.every((hit) => hit.manuscriptId === manuscriptId)).toBe(true);
    expect(other).toHaveLength(1);
    expect(other[0]?.manuscriptId).not.toBe(manuscriptId);
  });

  test('Un projet en corbeille n’apparaît plus dans les résultats', () => {
    const projects = new ProjectService(database);
    projects.trashProject(otherProjectId);
    expect(search.search(otherProjectId, 'lune')).toHaveLength(0);
    projects.restoreProject(otherProjectId);
  });

  test('La saisie utilisateur ne peut pas injecter de syntaxe FTS', () => {
    expect(toFtsQuery('lune OR foret')).toBe('"lune" "OR" "foret"');
    expect(toFtsQuery('"exact phrase" pre*')).toBe('"exact phrase" "pre"*');
    expect(toFtsQuery('a"b')).toBe('"ab"');
  });
});
