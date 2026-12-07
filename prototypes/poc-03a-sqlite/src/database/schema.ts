export const initialSchema = `
  CREATE TABLE IF NOT EXISTS manuscripts (
    id TEXT PRIMARY KEY NOT NULL,
    title TEXT NOT NULL,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  ) STRICT;

  CREATE TABLE IF NOT EXISTS chapters (
    id TEXT PRIMARY KEY NOT NULL,
    manuscript_id TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '',
    position INTEGER NOT NULL CHECK (position >= 0),
    content TEXT NOT NULL DEFAULT '',
    rich_content TEXT CHECK (
      rich_content IS NULL OR (
        json_valid(rich_content)
        AND json_type(rich_content) = 'object'
      )
    ),
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL,

    FOREIGN KEY (manuscript_id)
      REFERENCES manuscripts(id)
      ON DELETE CASCADE,

    UNIQUE (manuscript_id, position)
  ) STRICT;

  CREATE TABLE IF NOT EXISTS page_layouts (
    manuscript_id TEXT PRIMARY KEY NOT NULL,
    settings_json TEXT NOT NULL CHECK (
      json_valid(settings_json)
      AND json_type(settings_json) = 'object'
    ),
    updated_at TEXT NOT NULL,

    FOREIGN KEY (manuscript_id)
      REFERENCES manuscripts(id)
      ON DELETE CASCADE
  ) STRICT;

  CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY NOT NULL,
    applied_at TEXT NOT NULL
  ) STRICT;
`;
