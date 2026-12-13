import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { isAppError } from '../src/errors.ts';
import { defineCommand, ModuleRegistry } from '../src/modules.ts';

function command(name: string) {
  return defineCommand({
    name,
    mutates: false,
    payload: z.strictObject({}),
    async handle() {
      return null;
    },
  });
}

function codeOf(action: () => void): string | undefined {
  try {
    action();
  } catch (error) {
    return isAppError(error) ? error.code : 'AUTRE';
  }
  return undefined;
}

describe('Registre des modules (REQ-FUN-011.04)', () => {
  it('enregistre un module et ses commandes', () => {
    const registry = new ModuleRegistry();
    registry.register({ id: 'note', commands: [command('note:create'), command('note:list')] });

    expect(registry.modules()).toEqual(['note']);
    expect(registry.command('note:create')?.name).toBe('note:create');
    expect(registry.command('note:delete')).toBeUndefined();
  });

  it('refuse un second module de même identifiant', () => {
    const registry = new ModuleRegistry();
    registry.register({ id: 'note', commands: [command('note:create')] });

    expect(codeOf(() => registry.register({ id: 'note', commands: [command('note:other')] }))).toBe(
      'CONFLICT',
    );
    expect(registry.command('note:other')).toBeUndefined();
  });

  it('refuse une commande en double, sans rien enregistrer du module', () => {
    const registry = new ModuleRegistry();

    expect(
      codeOf(() =>
        registry.register({
          id: 'note',
          commands: [command('note:create'), command('note:create')],
        }),
      ),
    ).toBe('CONFLICT');
    expect(registry.modules()).toEqual([]);
    expect(registry.command('note:create')).toBeUndefined();
  });

  it.each([
    ['identifiant de module', 'Note', 'Note:create'],
    ['commande d’un autre module', 'note', 'other:create'],
    ['commande sans action', 'note', 'note'],
    ['commande à trois parties', 'note', 'note:a:b'],
  ])('refuse un nom invalide : %s', (_label, id, name) => {
    const registry = new ModuleRegistry();
    expect(codeOf(() => registry.register({ id, commands: [command(name)] }))).toBe('INVALID');
  });
});

describe('Domaine indépendant de React et d’Electron (REQ-FUN-011.02)', () => {
  const directory = new URL('../src/', import.meta.url);
  const files = readdirSync(directory).filter((name) => name.endsWith('.ts'));

  it.each(files)('%s : aucun import de React ni d’Electron', (name) => {
    const source = readFileSync(new URL(name, directory), 'utf8');

    expect(source).not.toMatch(/from ['"](react|react-dom|electron)(\/[^'"]*)?['"]/u);
  });
});
