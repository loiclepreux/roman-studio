import { randomUUID } from 'node:crypto';

import { z } from 'zod';

import { AppError } from '../../src/errors.ts';
import type { Repository } from '../../src/memory.ts';
import { defineCommand, type ModuleDefinition } from '../../src/modules.ts';

/**
 * Module d'essai fictif « note » (décision du 2026-12-13, point 5).
 * Il ne sert qu'aux preuves du noyau ; ce n'est pas une fonctionnalité.
 */
export interface Note {
  readonly id: string;
  readonly title: string;
}

export function noteModule(repository: Repository<Note>): ModuleDefinition {
  return {
    id: 'note',
    commands: [
      defineCommand({
        name: 'note:create',
        mutates: true,
        payload: z.strictObject({ title: z.string().trim().min(1).max(200) }),
        async handle({ title }) {
          const note = { id: randomUUID(), title };
          await repository.save(note);
          return { id: note.id };
        },
      }),
      defineCommand({
        name: 'note:list',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          return (await repository.list()).map((note) => note.title).sort();
        },
      }),
      defineCommand({
        name: 'note:fail',
        mutates: false,
        payload: z.strictObject({ kind: z.enum(['app', 'internal']) }),
        async handle({ kind }) {
          if (kind === 'app') {
            throw new AppError(
              'NOT_FOUND',
              'Note introuvable dans C:\\Users\\auteur\\secret\\x.db',
            );
          }
          throw new Error('Échec interne : /home/auteur/manuscrit.docx — clé sk-123');
        },
      }),
    ],
  };
}

/** Dépôt simulant un stockage indisponible (CA-011.03). */
export class UnavailableRepository implements Repository<Note> {
  async get(): Promise<Note | undefined> {
    throw new AppError('IO_ERROR', 'Stockage indisponible.');
  }

  async save(): Promise<void> {
    throw new AppError('IO_ERROR', 'Stockage indisponible.');
  }

  async list(): Promise<Note[]> {
    throw new AppError('IO_ERROR', 'Stockage indisponible.');
  }
}
