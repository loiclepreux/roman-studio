import { readFile, stat } from 'node:fs/promises';
import { basename } from 'node:path';

import { z } from 'zod';

import { AppError, defineCommand, type ModuleDefinition } from '@roman-studio/core';

import { FILE_TOKEN_PATTERN, type FileTokenStore } from './fileTokens.ts';

/** Taille maximale d'un fichier texte inspecté (démonstration L03.04b). */
export const INSPECT_MAX_BYTES = 10 * 1024 * 1024;

export interface FilesModuleDependencies {
  readonly tokens: FileTokenStore;
  /** Ouvre la fenêtre de choix du système ; undefined si l'auteur annule. */
  readonly chooseFile: () => Promise<string | undefined>;
  /** Compte les caractères et les mots dans le processus isolé. */
  readonly inspect: (text: string) => Promise<unknown>;
}

const inspectionSchema = z.strictObject({
  characters: z.number().int().nonnegative(),
  words: z.number().int().nonnegative(),
});

/**
 * Module « files » (L03.04b) : choix d'un fichier par l'auteur, puis
 * inspection par jeton (REQ-FUN-013.03) dans un processus isolé
 * (REQ-FUN-007.04). Le chemin et le contenu ne quittent jamais le
 * processus principal et le worker.
 */
export function filesModule(dependencies: FilesModuleDependencies): ModuleDefinition {
  return {
    id: 'files',
    commands: [
      defineCommand({
        name: 'files:choose',
        mutates: false,
        payload: z.strictObject({}),
        async handle() {
          const path = await dependencies.chooseFile();

          if (path === undefined) {
            throw new AppError('CANCELLED', 'Choix de fichier annulé.');
          }

          return {
            token: dependencies.tokens.issue(path, 'import'),
            name: basename(path),
            expiresInMs: dependencies.tokens.ttlMs,
          };
        },
      }),
      defineCommand({
        name: 'files:inspect',
        mutates: false,
        payload: z.strictObject({ token: z.string().regex(FILE_TOKEN_PATTERN) }),
        async handle({ token }) {
          const path = dependencies.tokens.consume(token, 'import');
          const text = await readText(path);
          const parsed = inspectionSchema.safeParse(await dependencies.inspect(text));

          if (!parsed.success) {
            throw new AppError('IO_ERROR', 'Résultat du traitement isolé invalide.');
          }

          return { name: basename(path), bytes: Buffer.byteLength(text), ...parsed.data };
        },
      }),
    ],
  };
}

async function readText(path: string): Promise<string> {
  let size: number;

  try {
    size = (await stat(path)).size;
  } catch (error) {
    throw new AppError('NOT_FOUND', 'Fichier introuvable.', { cause: error });
  }

  if (size > INSPECT_MAX_BYTES) {
    throw new AppError('INVALID', 'Fichier trop volumineux.');
  }

  let bytes: Buffer;

  try {
    bytes = await readFile(path);
  } catch (error) {
    throw new AppError('IO_ERROR', 'Lecture du fichier impossible.', { cause: error });
  }

  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch (error) {
    throw new AppError('INVALID', 'Fichier texte illisible (UTF-8 attendu).', { cause: error });
  }
}
