/**
 * Contrôle d'intégrité (CRIT-008, 009, 041, 053, 058, 060) : détection
 * des corruptions introduites en contournant volontairement les protections.
 */
import type { DatabaseSync } from 'node:sqlite';

import { afterEach, beforeEach, expect, test } from 'vitest';

import { newId, nowIso } from '../src/domain/ids.ts';
import { IntegrityService, type IntegrityIssueCode } from '../src/services/integrityService.ts';
import { createDatabase, fingerprint, insertEntity, paragraph, seedMinimal } from './helpers.ts';

let database: DatabaseSync;
let seed: ReturnType<typeof seedMinimal>;

beforeEach(() => {
  database = createDatabase();
  seed = seedMinimal(database);
});

afterEach(() => {
  database.close();
});

function codes(): IntegrityIssueCode[] {
  return new IntegrityService(database).check().issues.map((issue) => issue.code);
}

test('Une base saine est conforme et le contrôle ne modifie rien', () => {
  const before = fingerprint(database);
  expect(new IntegrityService(database).check()).toEqual({ ok: true, issues: [] });
  expect(fingerprint(database)).toBe(before);
});

test('Détecte une empreinte de bloc falsifiée', () => {
  database.exec('DROP TRIGGER block_versions_no_update');
  database.prepare('UPDATE block_versions SET content_hash = ?').run('0'.repeat(64));
  expect(codes()).toContain('BLOCK_HASH');
});

test('Détecte un cycle de révisions', () => {
  const second = seed.revisions.applyChanges(
    seed.manuscript.id,
    { expectedRevisionId: seed.revision.revisionId },
    [{ op: 'setBlock', blockId: seed.ids.blocks[0], node: paragraph('v2') }],
  );
  const third = seed.revisions.applyChanges(
    seed.manuscript.id,
    { expectedRevisionId: second.revisionId },
    [{ op: 'setBlock', blockId: seed.ids.blocks[0], node: paragraph('v3') }],
  );

  database.exec('DROP TRIGGER revisions_no_update');
  database
    .prepare('UPDATE revisions SET parent_id = ? WHERE id = ?')
    .run(third.revisionId, second.revisionId);

  expect(codes()).toContain('REVISION_CYCLE');
});

test('Détecte un index de recherche désynchronisé', () => {
  database.exec('DELETE FROM search_index');
  expect(codes()).toContain('SEARCH_INDEX');
});

test('Détecte une entrée de registre sans table spécialisée', () => {
  insertEntity(database, seed.project.id, 'character');
  expect(codes()).toContain('REGISTRY_ORPHAN');
});

test('Détecte un historique de migrations altéré', () => {
  database.prepare('UPDATE schema_migrations SET checksum = ? WHERE version = 3').run('x');
  expect(codes()).toContain('MIGRATION_HISTORY');
});

test('Détecte des clés étrangères désactivées et des violations', () => {
  database.exec('PRAGMA foreign_keys = OFF');
  database
    .prepare('INSERT INTO entities (id, project_id, kind, created_at) VALUES (?, ?, ?, ?)')
    .run(newId(), newId(), 'place', nowIso());

  const found = codes();
  expect(found).toContain('FOREIGN_KEYS_DISABLED');
  expect(found).toContain('FOREIGN_KEY_VIOLATION');
});

test('Le rapport ne contient aucun texte du manuscrit', () => {
  database.exec('DELETE FROM search_index');
  const report = JSON.stringify(new IntegrityService(database).check());
  expect(report).not.toMatch(/bloc\./u);
  expect(report).not.toMatch(/Premier|Deuxième|Troisième/u);
});
