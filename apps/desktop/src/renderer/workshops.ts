/**
 * Ateliers de Roman Studio (L05.02 ; REQ-FUN-001.03, 019.02), d'après les
 * parties du cahier des charges. Chaque atelier dépend d'un module du
 * noyau : présent, l'atelier s'ouvre ; absent, il est signalé « bientôt
 * disponible » et ne s'ouvre pas.
 */

export interface Workshop {
  readonly id: string;
  readonly label: string;
  /** Module du noyau dont l'atelier a besoin. */
  readonly module: string;
}

export const WORKSHOPS: readonly Workshop[] = [
  { id: 'ecriture', label: 'Écriture', module: 'manuscripts' },
  { id: 'correction', label: 'Correction', module: 'correction' },
  { id: 'personnages', label: 'Personnages et univers', module: 'characters' },
  { id: 'chronologie', label: 'Chronologie', module: 'timeline' },
  { id: 'graphisme', label: 'Création graphique', module: 'graphics' },
  { id: 'publication', label: 'Publication', module: 'publishing' },
  { id: 'reglages', label: 'Réglages', module: 'privacy' },
];

export interface WorkshopEntry extends Workshop {
  readonly available: boolean;
}

/** Disponibilité de chaque atelier selon les modules présents. */
export function workshopEntries(modules: readonly string[]): WorkshopEntry[] {
  const present = new Set(modules);
  return WORKSHOPS.map((workshop) => ({ ...workshop, available: present.has(workshop.module) }));
}
