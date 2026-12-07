/**
 * Sonde de mesure POC-02 (CRIT-025 à CRIT-027), active dans l'application.
 *
 * - Saisie : temps entre l'événement `beforeinput` et la deuxième image
 *   affichée ensuite (le texte saisi est alors peint à l'écran).
 * - Changement de chapitre : temps entre le clic et l'affichage de
 *   l'éditeur du nouveau chapitre.
 *
 * Aucune donnée n'est enregistrée ni transmise : les mesures restent en
 * mémoire et s'affichent dans le panneau (bouton « Mesures » ou Ctrl+Maj+M).
 */

export interface LatencySummary {
  count: number;
  median: number;
  p95: number;
  max: number;
}

export interface ProbeSnapshot {
  input: LatencySummary;
  lastSwitchMs: number | null;
  lastSwitchLabel: string | null;
}

const MAX_SAMPLES = 200;

type Listener = (snapshot: ProbeSnapshot) => void;

function percentile(sorted: readonly number[], ratio: number): number {
  if (sorted.length === 0) {
    return 0;
  }

  const index = Math.min(sorted.length - 1, Math.ceil(ratio * sorted.length) - 1);
  return sorted[Math.max(0, index)] ?? 0;
}

export function summarize(samples: readonly number[]): LatencySummary {
  const sorted = [...samples].sort((left, right) => left - right);

  return {
    count: sorted.length,
    median: percentile(sorted, 0.5),
    p95: percentile(sorted, 0.95),
    max: sorted.at(-1) ?? 0,
  };
}

function afterNextPaint(callback: () => void): void {
  requestAnimationFrame(() => requestAnimationFrame(callback));
}

class PerformanceProbe {
  private samples: number[] = [];

  private switchStart: { time: number; label: string } | null = null;

  private lastSwitch: { duration: number; label: string } | null = null;

  private readonly listeners = new Set<Listener>();

  private installed = false;

  install(): void {
    if (this.installed) {
      return;
    }

    this.installed = true;

    document.addEventListener(
      'beforeinput',
      () => {
        const start = performance.now();
        afterNextPaint(() => this.recordInput(performance.now() - start));
      },
      { capture: true },
    );
  }

  markSwitch(label: string): void {
    this.switchStart = { time: performance.now(), label };
  }

  editorReady(): void {
    const pending = this.switchStart;

    if (!pending) {
      return;
    }

    this.switchStart = null;

    afterNextPaint(() => {
      this.lastSwitch = { duration: performance.now() - pending.time, label: pending.label };
      this.emit();
    });
  }

  reset(): void {
    this.samples = [];
    this.lastSwitch = null;
    this.emit();
  }

  snapshot(): ProbeSnapshot {
    return {
      input: summarize(this.samples),
      lastSwitchMs: this.lastSwitch?.duration ?? null,
      lastSwitchLabel: this.lastSwitch?.label ?? null,
    };
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private recordInput(duration: number): void {
    this.samples.push(duration);

    if (this.samples.length > MAX_SAMPLES) {
      this.samples.shift();
    }

    this.emit();
  }

  private emit(): void {
    const snapshot = this.snapshot();

    for (const listener of this.listeners) {
      listener(snapshot);
    }
  }
}

export const performanceProbe = new PerformanceProbe();

const WORDS = ['nuit', 'ville', 'lumière', 'été', 'rivière', 'silence', 'mémoire', 'forêt'];

/** Texte fictif de 20 000 mots : 500 paragraphes de 40 mots. */
export function createTestChapterText(): string {
  return Array.from({ length: 500 }, (_, paragraph) =>
    Array.from({ length: 40 }, (_, word) => WORDS[(paragraph + word) % WORDS.length]).join(' '),
  ).join('\n');
}
