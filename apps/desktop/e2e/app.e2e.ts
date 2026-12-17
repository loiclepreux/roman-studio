import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { launchApp, type LaunchedApp } from './launch.ts';

let launched: LaunchedApp;

beforeAll(async () => {
  launched = await launchApp();
});

afterAll(async () => {
  await launched.close();
});

const invoke = (command: string, request: unknown) =>
  launched.page.evaluate(([name, value]) => window.romanStudio.invoke(name, value), [
    command,
    request,
  ] as const);

describe('Démarrage', () => {
  it('affiche l’écran du socle : base au schéma 13, hors ligne', async () => {
    const { page } = launched;

    expect(page.url()).toBe('app://roman-studio/index.html');
    expect(await page.textContent('[data-testid=schema-version]')).toBe('schéma 13');
    expect(await page.textContent('[data-testid=offline]')).toContain('hors ligne');
  });
});

describe('Fenêtre sans Node et preload minimal (REQ-FUN-007.02, 007.03)', () => {
  it('require, process, module et Buffer sont indisponibles', async () => {
    const types = await launched.page.evaluate(() => [
      typeof (globalThis as Record<string, unknown>)['require'],
      typeof (globalThis as Record<string, unknown>)['process'],
      typeof (globalThis as Record<string, unknown>)['module'],
      typeof (globalThis as Record<string, unknown>)['Buffer'],
    ]);

    expect(types).toEqual(['undefined', 'undefined', 'undefined', 'undefined']);
  });

  it('seule la méthode déclarée est exposée, et elle est figée', async () => {
    const api = await launched.page.evaluate(() => ({
      keys: Object.keys(window.romanStudio),
      frozen: Object.isFrozen(window.romanStudio),
      electron: typeof (globalThis as Record<string, unknown>)['electron'],
      ipcRenderer: typeof (globalThis as Record<string, unknown>)['ipcRenderer'],
    }));

    expect(api).toEqual({
      keys: ['invoke'],
      frozen: true,
      electron: 'undefined',
      ipcRenderer: 'undefined',
    });
  });
});

describe('Accès disque réservé au processus principal (REQ-FUN-007.01)', () => {
  it('lecture directe d’un fichier local refusée', async () => {
    const result = await launched.page.evaluate(async () => {
      try {
        await fetch('file:///C:/Windows/win.ini');
        return 'lu';
      } catch {
        return 'refusé';
      }
    });

    expect(result).toBe('refusé');
  });

  it('remontée hors du dossier de la fenêtre refusée', async () => {
    const status = await launched.page.evaluate(
      async () => (await fetch('app://roman-studio/..%2F..%2Fpackage.json')).status,
    );

    expect(status).toBe(404);
  });
});

describe('Validation des messages (REQ-FUN-013.01)', () => {
  it('message sans requestId : rejeté avant le service', async () => {
    const response = await invoke('system:status', { payload: {} });

    expect(response).toMatchObject({ ok: false, error: { code: 'INVALID' } });
  });

  it('contenu inattendu : rejeté', async () => {
    const response = await invoke('system:status', {
      requestId: '11111111-1111-4111-8111-111111111111',
      payload: { path: 'C:\\Users' },
    });

    expect(response).toMatchObject({ ok: false, error: { code: 'INVALID' } });
  });
});

describe('Vérification de l’expéditeur (REQ-FUN-013.02)', () => {
  it('une autre fenêtre, même avec le preload et la même page, est refusée', async () => {
    const response = await launched.app.evaluate(async ({ app, BrowserWindow }) => {
      const intruder = new BrowserWindow({
        show: false,
        webPreferences: {
          preload: `${app.getAppPath()}/out/preload/index.cjs`,
          sandbox: true,
          contextIsolation: true,
        },
      });
      await intruder.loadURL('app://roman-studio/index.html');
      const result: unknown = await intruder.webContents.executeJavaScript(
        "window.romanStudio.invoke('system:status', { requestId: crypto.randomUUID(), payload: {} })",
      );
      intruder.destroy();
      return result;
    });

    expect(response).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(launched.journal()).toContainEqual(
      expect.objectContaining({ kind: 'sender-refused', origin: 'app://roman-studio' }),
    );
  });
});

describe('CSP et cadres (REQ-FUN-013.02, 013.04)', () => {
  it('script distant, script en ligne et cadre bloqués', async () => {
    const result = await launched.page.evaluate(async () => {
      const violations: string[] = [];
      document.addEventListener('securitypolicyviolation', (event) => {
        violations.push(event.violatedDirective);
      });

      const remote = document.createElement('script');
      remote.src = 'https://distant.example/attaque.js';
      document.head.append(remote);

      const inline = document.createElement('script');
      inline.textContent = 'window.__attaque = true;';
      document.head.append(inline);

      const frame = document.createElement('iframe');
      frame.src = 'app://roman-studio/index.html';
      document.body.append(frame);

      await new Promise((resolve) => setTimeout(resolve, 1000));
      return {
        violations: violations.sort(),
        executed: (globalThis as Record<string, unknown>)['__attaque'] === true,
      };
    });

    expect(result.executed).toBe(false);
    expect(result.violations).toEqual(['frame-src', 'script-src-elem', 'script-src-elem']);
  });
});

describe('Hors réseau (REQ-FUN-001.04, 004.03, 006.01)', () => {
  it('requête externe depuis la fenêtre refusée', async () => {
    const result = await launched.page.evaluate(async () => {
      try {
        await fetch('https://example.org/');
        return 'connecté';
      } catch {
        return 'refusé';
      }
    });

    expect(result).toBe('refusé');
  });

  it('requête externe depuis le processus principal bloquée et journalisée', async () => {
    const result = await launched.app.evaluate(async ({ net }) => {
      try {
        await net.fetch('https://example.org/');
        return 'connecté';
      } catch {
        return 'refusé';
      }
    });

    expect(result).toBe('refusé');
    expect(launched.journal()).toContainEqual(
      expect.objectContaining({ kind: 'request-blocked', target: 'https://example.org' }),
    );
  });

  it('nouvelle fenêtre et navigation externe refusées', async () => {
    await launched.page.evaluate(() => {
      window.open('https://example.org/');
    });
    await launched.page
      .evaluate(() => {
        window.location.href = 'https://example.org/';
      })
      .catch(() => undefined);
    await new Promise((resolve) => setTimeout(resolve, 1000));

    expect(launched.page.url()).toBe('app://roman-studio/index.html');
    expect(launched.app.windows()).toHaveLength(1);
    const kinds = launched.journal().map((entry) => entry['kind']);
    expect(kinds).toContain('window-blocked');
    expect(kinds).toContain('navigation-blocked');
  });
});
