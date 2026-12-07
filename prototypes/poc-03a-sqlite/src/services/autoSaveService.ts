export type AutoSaveStatus = 'idle' | 'pending' | 'saving' | 'saved' | 'error';

export interface AutoSaveState {
  status: AutoSaveStatus;
  pendingCount: number;
  lastSavedAt: string | null;
  error: string | null;
}

export interface AutoSaveOptions {
  delayMs?: number;
  maxDelayMs?: number;
}

export class AutoSaveService<T> {
  private readonly writer: (key: string, value: T) => void;

  private readonly delayMs: number;
  private readonly maxDelayMs: number;

  private readonly pending = new Map<string, T>();

  private timer: ReturnType<typeof setTimeout> | null = null;

  private firstPendingAt: number | null = null;

  private status: AutoSaveStatus = 'idle';

  private lastSavedAt: string | null = null;

  private error: string | null = null;

  private closed = false;

  constructor(writer: (key: string, value: T) => void, options: AutoSaveOptions = {}) {
    this.writer = writer;

    this.delayMs = options.delayMs ?? 1000;
    this.maxDelayMs = options.maxDelayMs ?? 5000;

    if (
      !Number.isFinite(this.delayMs) ||
      !Number.isFinite(this.maxDelayMs) ||
      this.delayMs < 0 ||
      this.maxDelayMs < this.delayMs
    ) {
      throw new Error('Temporisation de sauvegarde invalide.');
    }
  }

  getState(): AutoSaveState {
    return {
      status: this.status,
      pendingCount: this.pending.size,
      lastSavedAt: this.lastSavedAt,
      error: this.error,
    };
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private schedule(): void {
    this.clearTimer();

    const now = Date.now();

    this.firstPendingAt ??= now;

    const elapsed = now - this.firstPendingAt;

    const remaining = Math.max(0, this.maxDelayMs - elapsed);

    const delay = Math.min(this.delayMs, remaining);

    this.timer = setTimeout(() => {
      this.timer = null;
      this.flush();
    }, delay);
  }

  queue(key: string, value: T): void {
    if (this.closed) {
      throw new Error('Service de sauvegarde fermé.');
    }

    if (this.status === 'saving') {
      throw new Error('Sauvegarde déjà en cours.');
    }

    if (typeof key !== 'string' || !key.trim()) {
      throw new Error('Identifiant de sauvegarde invalide.');
    }

    const snapshot = structuredClone(value);

    this.pending.set(key, snapshot);

    this.status = 'pending';
    this.error = null;

    this.schedule();
  }

  flush(): boolean {
    if (this.status === 'saving') {
      return false;
    }

    this.clearTimer();

    if (this.pending.size === 0) {
      return true;
    }

    this.status = 'saving';
    this.error = null;

    try {
      for (const [key, value] of this.pending) {
        this.writer(key, structuredClone(value));

        this.pending.delete(key);

        this.lastSavedAt = new Date().toISOString();
      }

      this.firstPendingAt = null;
      this.status = 'saved';

      return true;
    } catch (error) {
      this.status = 'error';

      this.error = error instanceof Error ? error.message : String(error);

      return false;
    }
  }

  retry(): boolean {
    return this.flush();
  }

  close(): boolean {
    if (this.closed) {
      return true;
    }

    if (!this.flush()) {
      return false;
    }

    this.closed = true;

    return true;
  }
}
