import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  APP_ORIGIN,
  contentSecurityPolicy,
  createStyleNonce,
  contentTypeOf,
  describeBlockedRequest,
  isAllowedRequest,
  isTrustedSender,
  OFFLINE_SWITCHES,
  resolveInsideRoot,
  STYLE_NONCE_PLACEHOLDER,
  withStyleNonce,
} from '../src/main/security.ts';

const ROOT = resolve('/rs/renderer');
const DEV = 'http://127.0.0.1:5173';

describe('CSP stricte (REQ-FUN-013.04)', () => {
  it('production : aucune source externe, aucun script en ligne, aucun cadre', () => {
    const csp = contentSecurityPolicy();

    expect(csp).toContain("default-src 'none'");
    expect(csp).toContain("script-src 'self';");
    expect(csp).toContain("frame-src 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).not.toMatch(/unsafe-inline|unsafe-eval|https?:|\*/u);
  });

  it('développement : seule l’origine locale de Vite est ajoutée', () => {
    const csp = contentSecurityPolicy(DEV);

    expect(csp).toContain(`connect-src 'self' ${DEV} ws://127.0.0.1:5173`);
    expect(csp).not.toContain('unsafe-eval');
  });
});

describe('Styles des composants : code par chargement (L05.01)', () => {
  it('production : la feuille portant le code passe, aucun style en ligne libre', () => {
    const csp = contentSecurityPolicy(undefined, 'Q29kZUZpY3RpZjEyMzQ1Njc4');

    expect(csp).toContain("style-src 'self' 'nonce-Q29kZUZpY3RpZjEyMzQ1Njc4'");
    expect(csp).toContain("script-src 'self';");
    expect(csp).not.toContain('unsafe-inline');
  });

  it('développement : aucun code (Vite injecte ses styles en ligne)', () => {
    expect(contentSecurityPolicy(DEV, 'Q29kZQ==')).not.toContain('nonce-');
  });

  it('un code neuf et imprévisible à chaque chargement', () => {
    const codes = new Set(Array.from({ length: 50 }, () => createStyleNonce()));

    expect(codes.size).toBe(50);
    for (const code of codes) {
      expect(code).toMatch(/^[A-Za-z0-9+/]{24}$/u);
    }
  });

  it('le code est inséré dans la page ; un code malformé est refusé', () => {
    const html = `<meta name="rs-style-nonce" content="${STYLE_NONCE_PLACEHOLDER}" />`;

    expect(withStyleNonce(html, 'Q29kZQ==')).toBe(
      '<meta name="rs-style-nonce" content="Q29kZQ==" />',
    );
    expect(() => withStyleNonce(html, '" /><script>')).toThrow(/invalide/u);
  });
});

describe('Filtre réseau hors ligne (REQ-FUN-001.04, 004.03, 006.01)', () => {
  it.each([
    ['app://roman-studio/index.html', true],
    ['app://roman-studio/assets/index.js', true],
    ['data:image/png;base64,AAAA', true],
    ['app://autre-hote/index.html', false],
    ['https://example.org/', false],
    ['http://127.0.0.1:5173/', false],
    ['ws://127.0.0.1:5173/', false],
    ['file:///C:/Windows/win.ini', false],
    ['ftp://example.org/', false],
    ['pas une url', false],
  ])('%s → %s', (url, allowed) => {
    expect(isAllowedRequest(url)).toBe(allowed);
  });

  it('développement : seul le serveur Vite local est autorisé', () => {
    expect(isAllowedRequest(`${DEV}/main.tsx`, DEV)).toBe(true);
    expect(isAllowedRequest('ws://127.0.0.1:5173/', DEV)).toBe(true);
    expect(isAllowedRequest('https://example.org/', DEV)).toBe(false);
    expect(isAllowedRequest('http://127.0.0.1:9999/', DEV)).toBe(false);
  });

  it('le journal ne garde que le schéma et l’hôte, jamais le chemin', () => {
    expect(describeBlockedRequest('https://example.org/secret/manuscrit.docx?x=1')).toBe(
      'https://example.org',
    );
  });

  it('les connexions de fond de Chromium sont désactivées', () => {
    expect(OFFLINE_SWITCHES).toContain('disable-component-update');
    expect(OFFLINE_SWITCHES).toContain('disable-background-networking');
  });
});

describe('Vérification de l’expéditeur IPC (REQ-FUN-013.02)', () => {
  const main = { url: `${APP_ORIGIN}/index.html`, isMainFrameOfAppWindow: true };

  it('accepte le cadre principal de la fenêtre, sur l’origine attendue', () => {
    expect(isTrustedSender(main, APP_ORIGIN)).toBe(true);
    expect(isTrustedSender({ url: `${DEV}/`, isMainFrameOfAppWindow: true }, DEV)).toBe(true);
  });

  it('régression : URL.origin vaut « null » pour app: et file: sous Node.js', () => {
    expect(new URL('app://roman-studio/').origin).toBe(new URL('file:///x').origin);
    expect(isTrustedSender({ url: 'file:///x', isMainFrameOfAppWindow: true }, APP_ORIGIN)).toBe(
      false,
    );
  });

  it.each([
    ['cadre absent', null],
    ['sous-cadre', { ...main, isMainFrameOfAppWindow: false }],
    ['autre origine', { url: 'https://example.org/', isMainFrameOfAppWindow: true }],
    ['fichier local', { url: 'file:///C:/x.html', isMainFrameOfAppWindow: true }],
    ['autre hôte app', { url: 'app://autre/index.html', isMainFrameOfAppWindow: true }],
    ['url invalide', { url: 'n importe quoi', isMainFrameOfAppWindow: true }],
    ['page vide', { url: 'about:blank', isMainFrameOfAppWindow: true }],
  ])('refuse : %s', (_label, frame) => {
    expect(isTrustedSender(frame, APP_ORIGIN)).toBe(false);
  });
});

describe('Fichiers servis par app:// (REQ-FUN-007.01)', () => {
  it('résout les fichiers de la fenêtre', () => {
    expect(resolveInsideRoot(ROOT, 'app://roman-studio/')).toBe(join(ROOT, 'index.html'));
    expect(resolveInsideRoot(ROOT, 'app://roman-studio/assets/a.js')).toBe(
      join(ROOT, 'assets', 'a.js'),
    );
  });

  it.each([
    ['remontée encodée', 'app://roman-studio/..%2F..%2Fpackage.json'],
    [
      'remontée encodée profonde',
      'app://roman-studio/assets/..%2F..%2F..%2Fdata%2Froman-studio.db',
    ],
    ['barre oblique inverse', 'app://roman-studio/..%5C..%5Cpackage.json'],
    ['octet nul', 'app://roman-studio/index.html%00.js'],
    ['autre hôte', 'app://autre/index.html'],
    ['autre schéma', 'file:///rs/renderer/index.html'],
  ])('refuse : %s', (_label, url) => {
    expect(resolveInsideRoot(ROOT, url)).toBeNull();
  });

  it('type de contenu par extension, binaire par défaut', () => {
    expect(contentTypeOf('a/index.html')).toBe('text/html; charset=utf-8');
    expect(contentTypeOf('a/x.js')).toBe('text/javascript; charset=utf-8');
    expect(contentTypeOf('a/x.inconnu')).toBe('application/octet-stream');
  });
});

describe('Fenêtre sans accès Node ni noyau (REQ-FUN-007.03)', () => {
  const directory = new URL('../src/renderer/', import.meta.url);
  const files = readdirSync(directory).filter((name) => /\.tsx?$/u.test(name));

  it.each(files)('%s : ni Node, ni Electron, ni noyau, ni base', (name) => {
    const source = readFileSync(new URL(name, directory), 'utf8');

    expect(source).not.toMatch(/from ['"](node:|electron|@roman-studio\/(core|database))/u);
    expect(source).not.toMatch(/\brequire\(/u);
  });

  it('le preload n’expose qu’une méthode, figée', () => {
    const source = readFileSync(new URL('../src/preload/index.ts', import.meta.url), 'utf8');

    expect(source.match(/exposeInMainWorld/gu)).toHaveLength(1);
    expect(source).toContain('Object.freeze');
    expect(source).not.toMatch(/ipcRenderer\.(send|on|sendSync)\b/u);
  });
});
