import { randomUUID } from 'node:crypto';

import { AppError } from './errors.ts';

export type TaskState = 'running' | 'cancelling' | 'cancelled' | 'completed' | 'failed';

/** Travail annulable : il doit surveiller le signal et s'arrêter proprement. */
export type TaskWork<R> = (signal: AbortSignal) => Promise<R>;

interface TaskRecord {
  readonly name: string;
  state: TaskState;
  readonly controller: AbortController;
  readonly done: Promise<TaskState>;
}

/**
 * Tâches longues annulables (REQ-FUN-010.03).
 *
 * L'annulation se fait en deux temps : la demande passe la tâche à
 * « cancelling » ; l'état « cancelled » n'est atteint qu'après l'arrêt
 * effectif du travail (CA-010.03). Un travail qui se termine normalement
 * malgré la demande est déclaré « completed » : son résultat existe.
 */
export class TaskManager {
  readonly #tasks = new Map<string, TaskRecord>();

  readonly #results = new Map<string, unknown>();

  start<R>(name: string, work: TaskWork<R>): string {
    const taskId = randomUUID();
    const controller = new AbortController();

    const record: TaskRecord = {
      name,
      state: 'running',
      controller,
      done: work(controller.signal).then(
        (result) => {
          this.#results.set(taskId, result);
          record.state = 'completed';
          return record.state;
        },
        () => {
          record.state = controller.signal.aborted ? 'cancelled' : 'failed';
          return record.state;
        },
      ),
    };

    this.#tasks.set(taskId, record);
    return taskId;
  }

  state(taskId: string): TaskState {
    return this.#get(taskId).state;
  }

  /** Demande l'annulation ; renvoie l'état final, une fois le travail arrêté. */
  cancel(taskId: string): Promise<TaskState> {
    const record = this.#get(taskId);

    if (record.state !== 'running' && record.state !== 'cancelling') {
      throw new AppError('CONFLICT', 'Cette tâche ne peut plus être annulée.');
    }

    record.state = 'cancelling';
    record.controller.abort();
    return record.done;
  }

  /** Attend la fin de la tâche, quelle qu'elle soit. */
  wait(taskId: string): Promise<TaskState> {
    return this.#get(taskId).done;
  }

  result(taskId: string): unknown {
    if (this.#get(taskId).state !== 'completed') {
      throw new AppError('CONFLICT', "La tâche n'est pas terminée.");
    }

    return this.#results.get(taskId);
  }

  #get(taskId: string): TaskRecord {
    const record = this.#tasks.get(taskId);

    if (record === undefined) {
      throw new AppError('NOT_FOUND', 'Tâche inconnue.');
    }

    return record;
  }
}
