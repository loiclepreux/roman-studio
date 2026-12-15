import type { Migration } from '../migrations.ts';
import { immutableColumnsTrigger } from './sqlChecks.ts';

/**
 * Migration 3 « contraintes » (L04.01a).
 *
 * - Parenté immuable : projet, manuscrit et type d'entité ne changent
 *   plus après la création.
 * - Aucune entité ne peut être rattachée à un projet placé en corbeille.
 * - Index sur les clés étrangères.
 */
export const constraintsMigration: Migration = {
  version: 3,
  name: 'contraintes',
  sql: `
    ${immutableColumnsTrigger('entities', ['id', 'project_id', 'kind'])}
    ${immutableColumnsTrigger('manuscripts', ['id', 'project_id', 'entity_kind'])}
    ${immutableColumnsTrigger('chapters', ['id', 'project_id', 'manuscript_id', 'entity_kind'])}
    ${immutableColumnsTrigger('scenes', ['id', 'project_id', 'manuscript_id', 'entity_kind'])}
    ${immutableColumnsTrigger('blocks', ['id', 'project_id', 'manuscript_id', 'entity_kind'])}

    CREATE TRIGGER entities_project_active
    BEFORE INSERT ON entities
    WHEN (SELECT deleted_at FROM projects WHERE id = NEW.project_id) IS NOT NULL
    BEGIN
      SELECT RAISE(ABORT, 'RS_PROJECT_IN_TRASH');
    END;

    CREATE INDEX entities_project ON entities (project_id, kind);
    CREATE INDEX manuscripts_project ON manuscripts (project_id);
    CREATE INDEX chapters_manuscript ON chapters (manuscript_id);
    CREATE INDEX scenes_manuscript ON scenes (manuscript_id);
    CREATE INDEX blocks_manuscript ON blocks (manuscript_id);
  `,
};
