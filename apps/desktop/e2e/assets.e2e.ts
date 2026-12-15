import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

/** Image fictive : signature PNG puis octets générés. */
const IMAGE = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(3_000, 7),
]);

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp();
  const file = join(launched.userData, 'illustration-fictive.png');
  writeFileSync(file, IMAGE);

  // Remplace la fenêtre de choix du système par un choix fictif.
  await launched.app.evaluate(({ dialog }, chosen) => {
    dialog.showOpenDialog = () => Promise.resolve({ canceled: false, filePaths: [chosen] });
  }, file);
});

afterAll(async () => {
  await launched.close();
});

const invoke = (command: string, payload: unknown) =>
  launched.page.evaluate(
    ([name, value]) =>
      window.romanStudio.invoke(name, {
        requestId: crypto.randomUUID(),
        commandId: crypto.randomUUID(),
        payload: value,
      }),
    [command, payload] as const,
  );

describe('Images dans l’application (L04.03b ; REQ-FUN-015.01, 013.03)', () => {
  it('choix par jeton puis import : image rangée dans l’espace de travail, chemin jamais transmis', async () => {
    const chosen = (await invoke('assets:choose', {})) as {
      ok: boolean;
      data: { token: string; name: string };
    };
    expect(chosen).toMatchObject({ ok: true, data: { name: 'illustration-fictive.png' } });

    const imported = (await invoke('assets:import', { token: chosen.data.token })) as {
      ok: boolean;
      data: { sha256: string; deduplicated: boolean };
    };
    expect(imported).toMatchObject({ ok: true, data: { deduplicated: false } });

    const { sha256 } = imported.data;
    expect(existsSync(join(launched.workspace, 'ressources', sha256.slice(0, 2), sha256))).toBe(
      true,
    );
    expect(JSON.stringify([chosen, imported])).not.toContain(launched.userData);

    // Même image une seconde fois : aucun nouveau fichier.
    const again = (await invoke('assets:choose', {})) as { data: { token: string } };
    expect(await invoke('assets:import', { token: again.data.token })).toMatchObject({
      ok: true,
      data: { sha256, deduplicated: true },
    });
  });
});
