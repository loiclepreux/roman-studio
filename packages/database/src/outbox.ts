import type { DatabaseSync } from 'node:sqlite';

import type { DomainEvent, EventConsumer, Outbox, UnitOfWork } from '@roman-studio/core';

/**
 * Outbox transactionnelle (REQ-FUN-012.01) : l'événement est écrit par la
 * transaction qui produit la modification. Si elle est annulée,
 * l'événement disparaît avec elle et n'est jamais diffusé.
 */
export class SqliteOutbox implements Outbox {
  readonly #database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.#database = database;
  }

  async append(event: DomainEvent): Promise<void> {
    if (!this.#database.isTransaction) {
      throw new Error("L'outbox s'écrit uniquement dans une unité de travail.");
    }

    this.#database
      .prepare(
        `INSERT INTO outbox_events (event_id, type, subject_id, data_json, created_at)
         VALUES (?, ?, ?, ?, ?)`,
      )
      .run(
        event.eventId,
        event.type,
        event.subjectId,
        JSON.stringify(event.data),
        new Date().toISOString(),
      );
  }
}

export interface DeliveryReport {
  /** Événements entièrement diffusés pendant cet appel. */
  readonly delivered: number;
  /** Événement en échec, laissé en attente pour une reprise. */
  readonly failedEventId?: string;
}

/**
 * Diffusion après validation (RM-012, REQ-FUN-012.02 et 012.04).
 *
 * Pour chaque événement en attente, dans l'ordre : chaque consommateur
 * concerné le traite dans une unité de travail qui enregistre aussi son
 * accusé (event_receipts). Un événement déjà accusé n'est jamais retraité :
 * rejouer un eventId, ou reprendre après une panne, ne double aucun effet.
 * L'événement n'est marqué diffusé qu'une fois tous les consommateurs
 * passés ; en cas d'échec, il reste en attente et la diffusion s'arrête.
 */
export class OutboxDispatcher {
  readonly #database: DatabaseSync;

  readonly #unitOfWork: UnitOfWork;

  readonly #consumers: readonly EventConsumer[];

  constructor(database: DatabaseSync, unitOfWork: UnitOfWork, consumers: readonly EventConsumer[]) {
    const names = new Set(consumers.map((consumer) => consumer.name));

    if (names.size !== consumers.length) {
      throw new Error('Deux consommateurs portent le même nom.');
    }

    this.#database = database;
    this.#unitOfWork = unitOfWork;
    this.#consumers = consumers;
  }

  pending(): DomainEvent[] {
    return this.#database
      .prepare(
        `SELECT event_id, type, subject_id, data_json FROM outbox_events
         WHERE delivered_at IS NULL ORDER BY sequence`,
      )
      .all()
      .map((row) => ({
        eventId: String(row['event_id']),
        type: String(row['type']),
        subjectId: String(row['subject_id']),
        data: JSON.parse(String(row['data_json'])) as DomainEvent['data'],
      }));
  }

  async deliverPending(): Promise<DeliveryReport> {
    let delivered = 0;

    for (const event of this.pending()) {
      try {
        for (const consumer of this.#consumers) {
          if (consumer.accepts(event)) {
            await this.deliver(consumer, event);
          }
        }

        await this.#unitOfWork.run(async () => {
          this.#database
            .prepare('UPDATE outbox_events SET delivered_at = ? WHERE event_id = ?')
            .run(new Date().toISOString(), event.eventId);
        });
        delivered += 1;
      } catch {
        return { delivered, failedEventId: event.eventId };
      }
    }

    return { delivered };
  }

  /** Remet un événement à un consommateur ; sans effet s'il l'a déjà traité. */
  async deliver(consumer: EventConsumer, event: DomainEvent): Promise<boolean> {
    return this.#unitOfWork.run(async () => {
      const receipt = this.#database
        .prepare('SELECT 1 FROM event_receipts WHERE consumer = ? AND event_id = ?')
        .get(consumer.name, event.eventId);

      if (receipt !== undefined) {
        return false;
      }

      await consumer.handle(event);

      this.#database
        .prepare('INSERT INTO event_receipts (consumer, event_id, processed_at) VALUES (?, ?, ?)')
        .run(consumer.name, event.eventId, new Date().toISOString());
      return true;
    });
  }
}
