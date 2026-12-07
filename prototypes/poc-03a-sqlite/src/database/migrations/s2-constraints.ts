import { immutableColumnsTrigger } from '../sqlChecks.ts';

/**
 * S2 — Évolution des contraintes.
 *
 * - Parenté immuable (AC-042) : projet, manuscrit et type d'entité ne
 *   peuvent plus changer après création.
 * - Aucun manuscrit ni entité ne peut être rattaché à un projet placé
 *   en corbeille (projet incompatible).
 * - Index sur les clés étrangères.
 */
export const s2Constraints = `
  ${immutableColumnsTrigger('entities', ['id', 'project_id', 'kind'])}
  ${immutableColumnsTrigger('manuscripts', ['id', 'project_id', 'entity_kind'])}
  ${immutableColumnsTrigger('chapters', ['id', 'project_id', 'manuscript_id', 'entity_kind'])}
  ${immutableColumnsTrigger('scenes', ['id', 'project_id', 'manuscript_id', 'entity_kind'])}
  ${immutableColumnsTrigger('blocks', ['id', 'project_id', 'manuscript_id', 'entity_kind'])}
  ${immutableColumnsTrigger('characters', ['id', 'project_id', 'entity_kind'])}
  ${immutableColumnsTrigger('places', ['id', 'project_id', 'entity_kind'])}
  ${immutableColumnsTrigger('events', ['id', 'project_id', 'entity_kind'])}
  ${immutableColumnsTrigger('objects', ['id', 'project_id', 'entity_kind'])}
  ${immutableColumnsTrigger('entity_relations', ['id', 'project_id', 'source_id', 'target_id'])}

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
  CREATE INDEX characters_project ON characters (project_id);
  CREATE INDEX places_project ON places (project_id);
  CREATE INDEX events_project ON events (project_id);
  CREATE INDEX objects_project ON objects (project_id);
  CREATE INDEX entity_relations_target ON entity_relations (target_id);
`;
