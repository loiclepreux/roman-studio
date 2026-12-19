import type { z } from 'zod';

import { AppError } from './errors.ts';

/** Contexte transmis au gestionnaire d'une commande (sans contenu sensible). */
export interface CommandContext {
  readonly requestId: string;
  readonly commandId: string | undefined;
  readonly projectId: string | undefined;
  readonly expectedRevision: number | undefined;
}

/** Commande prête à être enregistrée : la validation du contenu est incluse. */
export interface RegisteredCommand {
  readonly name: string;
  readonly mutates: boolean;
  /** Hors de la file des transactions (voir CommandDefinition.queued). */
  readonly queued: boolean;
  execute(payload: unknown, context: CommandContext): Promise<unknown>;
}

export interface CommandDefinition<P, R> {
  /** Nom « module:action », par exemple « note:create ». */
  readonly name: string;
  /** Une commande qui modifie des données exige un commandId (idempotence). */
  readonly mutates: boolean;
  /**
   * Par défaut, chaque commande passe dans la file des transactions : une
   * à la fois. Une longue opération qui ne modifie pas la base (exportation,
   * L09.02) peut en sortir (`queued: false`) : elle ne bloque alors ni
   * l'enregistrement du texte ni son propre bouton « Annuler ». Interdit
   * pour une commande qui modifie des données.
   */
  readonly queued?: boolean;
  readonly payload: z.ZodType<P>;
  handle(payload: P, context: CommandContext): Promise<R>;
}

/**
 * Déclare une commande typée (REQ-FUN-010.01).
 *
 * Le contenu est validé par son schéma Zod avant tout appel du
 * gestionnaire : une commande invalide ne modifie aucune donnée.
 */
export function defineCommand<P, R>(definition: CommandDefinition<P, R>): RegisteredCommand {
  const queued = definition.queued ?? true;

  if (!queued && definition.mutates) {
    throw new AppError(
      'INVALID',
      `La commande ${definition.name} modifie des données : elle reste dans la file.`,
    );
  }

  return {
    name: definition.name,
    mutates: definition.mutates,
    queued,
    async execute(payload, context) {
      const parsed = definition.payload.safeParse(payload);

      if (!parsed.success) {
        throw new AppError('INVALID', `Contenu invalide pour la commande ${definition.name}.`, {
          cause: parsed.error,
        });
      }

      return definition.handle(parsed.data, context);
    },
  };
}

export interface ModuleDefinition {
  /** Identifiant stable du module, en minuscules (ex. « note »). */
  readonly id: string;
  readonly commands: readonly RegisteredCommand[];
}

const MODULE_ID = /^[a-z][a-z0-9-]{0,39}$/u;
const ACTION = /^[a-z][A-Za-z0-9]{0,39}$/u;

/** Registre des modules et de leurs commandes (REQ-FUN-011.04). */
export class ModuleRegistry {
  readonly #modules = new Set<string>();

  readonly #commands = new Map<string, RegisteredCommand>();

  register(module: ModuleDefinition): void {
    if (!MODULE_ID.test(module.id)) {
      throw new AppError('INVALID', `Identifiant de module invalide : ${module.id}.`);
    }

    if (this.#modules.has(module.id)) {
      throw new AppError('CONFLICT', `Module déjà enregistré : ${module.id}.`);
    }

    const names = new Set<string>();

    for (const command of module.commands) {
      const [prefix, action, ...rest] = command.name.split(':');

      if (prefix !== module.id || action === undefined || !ACTION.test(action) || rest.length > 0) {
        throw new AppError('INVALID', `Nom de commande invalide : ${command.name}.`);
      }

      if (names.has(command.name) || this.#commands.has(command.name)) {
        throw new AppError('CONFLICT', `Commande déjà enregistrée : ${command.name}.`);
      }

      names.add(command.name);
    }

    // Enregistrement tout ou rien : rien n'est ajouté si une commande est refusée.
    this.#modules.add(module.id);

    for (const command of module.commands) {
      this.#commands.set(command.name, command);
    }
  }

  command(name: string): RegisteredCommand | undefined {
    return this.#commands.get(name);
  }

  modules(): string[] {
    return [...this.#modules].sort();
  }
}
