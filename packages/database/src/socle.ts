import type { Migration } from './migrations.ts';

/**
 * Migration 1 « socle » (décision 2 du 2026-12-13, L03.03) : seules les
 * tables du noyau. Les tables métier arrivent avec leurs lots (L04, puis
 * RS-DOC v2 pour les annexes).
 *
 * - command_results : réponses des commandes déjà exécutées (idempotence).
 * - outbox_events : événements écrits avec leur modification, diffusés
 *   après validation (delivered_at nul tant qu'ils ne le sont pas).
 * - event_receipts : traitement unique de chaque événement par consommateur.
 */
export const socleMigration: Migration = {
  version: 1,
  name: 'socle-noyau',
  sql: `
    CREATE TABLE command_results (
      command_id TEXT PRIMARY KEY NOT NULL CHECK (length(command_id) = 36),
      command TEXT NOT NULL CHECK (length(command) BETWEEN 3 AND 81),
      payload_hash TEXT NOT NULL CHECK (length(payload_hash) = 64),
      response_json TEXT NOT NULL CHECK (json_valid(response_json)),
      created_at TEXT NOT NULL
    ) STRICT;

    CREATE TABLE outbox_events (
      sequence INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT NOT NULL UNIQUE CHECK (length(event_id) = 36),
      type TEXT NOT NULL CHECK (length(type) BETWEEN 3 AND 81),
      subject_id TEXT NOT NULL,
      data_json TEXT NOT NULL CHECK (json_valid(data_json)),
      created_at TEXT NOT NULL,
      delivered_at TEXT
    ) STRICT;

    CREATE INDEX outbox_events_pending ON outbox_events (sequence) WHERE delivered_at IS NULL;

    CREATE TABLE event_receipts (
      consumer TEXT NOT NULL CHECK (length(consumer) BETWEEN 1 AND 80),
      event_id TEXT NOT NULL REFERENCES outbox_events (event_id) ON DELETE CASCADE,
      processed_at TEXT NOT NULL,
      PRIMARY KEY (consumer, event_id)
    ) STRICT, WITHOUT ROWID;
  `,
};
