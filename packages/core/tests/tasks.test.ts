import { describe, expect, it } from 'vitest';

import { isAppError } from '../src/errors.ts';
import { TaskManager } from '../src/tasks.ts';

/** Travail fictif qui avance par étapes et s'arrête au signal d'annulation. */
function cooperative(steps: number[], release: Promise<void>) {
  return async (signal: AbortSignal): Promise<number> => {
    for (let step = 0; step < 1000; step += 1) {
      await release;
      steps.push(step);
      if (signal.aborted) {
        throw new Error('arrêt');
      }
      await new Promise((resolve) => setTimeout(resolve, 1));
    }
    return steps.length;
  };
}

describe('Tâches annulables (REQ-FUN-010.03)', () => {
  it('annulée seulement après l’arrêt confirmé du travail', async () => {
    const tasks = new TaskManager();
    const steps: number[] = [];
    let release: () => void = () => undefined;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    const taskId = tasks.start('analyse fictive', cooperative(steps, gate));
    expect(tasks.state(taskId)).toBe('running');

    const final = tasks.cancel(taskId);
    // La demande est enregistrée, mais le travail n'est pas encore arrêté.
    expect(tasks.state(taskId)).toBe('cancelling');

    release();
    expect(await final).toBe('cancelled');
    expect(tasks.state(taskId)).toBe('cancelled');
    expect(steps.length).toBeGreaterThan(0);
  });

  it('une tâche terminée donne son résultat et ne peut plus être annulée', async () => {
    const tasks = new TaskManager();
    const taskId = tasks.start('courte', async () => 42);

    expect(await tasks.wait(taskId)).toBe('completed');
    expect(tasks.result(taskId)).toBe(42);
    expect(() => tasks.cancel(taskId)).toThrow('Cette tâche ne peut plus être annulée.');
  });

  it('une tâche en échec est « failed », pas « cancelled »', async () => {
    const tasks = new TaskManager();
    const taskId = tasks.start('en échec', async () => {
      throw new Error('panne fictive');
    });

    expect(await tasks.wait(taskId)).toBe('failed');
  });

  it('une tâche inconnue est refusée (NOT_FOUND)', () => {
    const tasks = new TaskManager();
    try {
      tasks.state('00000000-0000-4000-8000-000000000000');
      expect.unreachable();
    } catch (error) {
      expect(isAppError(error, 'NOT_FOUND')).toBe(true);
    }
  });
});
