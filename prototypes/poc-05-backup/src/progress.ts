/**
 * Suivi de progression monotone (BKP-081, CRIT-159, CRIT-160).
 * La valeur 100 n'est émise qu'une fois l'opération confirmée.
 */
export interface ProgressEvent {
  phase: string;
  percent: number;
}

export type ProgressListener = (event: ProgressEvent) => void;

export class ProgressTracker {
  private readonly listener: ProgressListener | undefined;

  private readonly phases: readonly (readonly [string, number])[];

  private current = 0;

  constructor(
    listener: ProgressListener | undefined,
    phases: readonly (readonly [string, number])[],
  ) {
    this.listener = listener;
    this.phases = phases;
  }

  /** Avancement dans une phase : `ratio` entre 0 et 1. */
  report(phase: string, ratio = 0): void {
    let start = 0;
    let weight = 0;

    for (const [name, size] of this.phases) {
      if (name === phase) {
        weight = size;
        break;
      }
      start += size;
    }

    const total = this.phases.reduce((sum, [, size]) => sum + size, 0);
    const percent = Math.min(
      99,
      Math.floor(((start + weight * Math.min(1, Math.max(0, ratio))) / total) * 100),
    );

    if (percent > this.current || this.current === 0) {
      this.current = Math.max(this.current, percent);
      this.listener?.({ phase, percent: this.current });
    }
  }

  complete(): void {
    this.current = 100;
    this.listener?.({ phase: 'done', percent: 100 });
  }
}
