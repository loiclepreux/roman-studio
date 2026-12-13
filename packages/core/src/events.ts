/**
 * Événements du domaine (REQ-FUN-012, RM-012).
 *
 * Un événement est écrit dans l'outbox par la même transaction que la
 * modification qui le produit ; il n'est diffusé qu'après la validation
 * de cette transaction. Chaque consommateur le traite au plus une fois,
 * grâce à son identifiant stable (eventId).
 */

export interface DomainEvent {
  /** Identifiant stable et unique (UUID). */
  readonly eventId: string;
  /** Type « module:fait », par exemple « note:renamed ». */
  readonly type: string;
  /** Identifiant de l'entité concernée, pour une invalidation ciblée. */
  readonly subjectId: string;
  /** Données minimales, sans contenu sensible. */
  readonly data: Readonly<Record<string, string | number | boolean | null>>;
}

/** Port d'écriture dans l'outbox, à appeler dans une unité de travail. */
export interface Outbox {
  append(event: DomainEvent): Promise<void>;
}

/** Consommateur d'événements : un nom stable, un traitement. */
export interface EventConsumer {
  readonly name: string;
  accepts(event: DomainEvent): boolean;
  handle(event: DomainEvent): Promise<void>;
}
