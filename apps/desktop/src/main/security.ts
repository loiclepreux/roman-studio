import { randomBytes } from 'node:crypto';
import { isAbsolute, relative, resolve, sep } from 'node:path';

/**
 * Règles de sécurité de la fenêtre (REQ-FUN-007, 013 ; hors réseau
 * REQ-FUN-001.04, 004.03, 006.01). Fonctions pures, sans Electron, pour
 * être testées directement.
 */

/** Schéma interne qui sert la fenêtre (décision 2 du 2026-12-14). */
export const APP_SCHEME = 'app';
export const APP_HOST = 'roman-studio';
export const APP_ORIGIN = `${APP_SCHEME}://${APP_HOST}`;
export const APP_ENTRY = `${APP_ORIGIN}/index.html`;

/**
 * Commutateurs Chromium : aucune connexion de fond (mises à jour de
 * composants, rapports, pings), observée sinon vers redirector.gvt1.com.
 */
export const OFFLINE_SWITCHES = [
  'disable-component-update',
  'disable-background-networking',
  'disable-domain-reliability',
  'no-pings',
  'disable-sync',
] as const;

/**
 * Code aléatoire qui autorise, pour un seul chargement de la fenêtre, les
 * feuilles de style insérées par les composants (L05.01 : la fenêtre de
 * dialogue bloque le défilement de l'arrière-plan). Aucun script n'est
 * concerné : script-src reste limité aux fichiers de l'application.
 */
export const STYLE_NONCE_PLACEHOLDER = '__RS_STYLE_NONCE__';

export function createStyleNonce(): string {
  return randomBytes(18).toString('base64');
}

/** Insère le code du chargement dans la page (balise meta rs-style-nonce). */
export function withStyleNonce(html: string, nonce: string): string {
  if (!/^[A-Za-z0-9+/]+={0,2}$/u.test(nonce)) {
    throw new Error('Code de style invalide.');
  }

  return html.replaceAll(STYLE_NONCE_PLACEHOLDER, nonce);
}

/** Politique de sécurité du contenu (REQ-FUN-013.04). */
export function contentSecurityPolicy(developmentOrigin?: string, styleNonce?: string): string {
  const development = developmentOrigin !== undefined;
  const wsOrigin = developmentOrigin?.replace(/^http/u, 'ws');
  // Vite injecte les styles en ligne en développement uniquement ; en
  // production, seules les feuilles portant le code du chargement passent.
  const inlineStyles = development
    ? " 'unsafe-inline'"
    : styleNonce === undefined
      ? ''
      : ` 'nonce-${styleNonce}'`;

  return [
    "default-src 'none'",
    `script-src 'self'${development ? " 'unsafe-inline'" : ''}`,
    `style-src 'self'${inlineStyles}`,
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self'${development ? ` ${String(developmentOrigin)} ${String(wsOrigin)}` : ''}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
    "frame-src 'none'",
    "frame-ancestors 'none'",
  ].join('; ');
}

/**
 * Filtre réseau : seules les ressources internes sont autorisées. Toute
 * requête http, https, ws, wss, ftp ou file est refusée (hors réseau).
 */
export function isAllowedRequest(url: string, developmentOrigin?: string): boolean {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  if (parsed.protocol === `${APP_SCHEME}:`) {
    return parsed.host === APP_HOST;
  }

  if (parsed.protocol === 'devtools:' || parsed.protocol === 'data:') {
    return true;
  }

  if (developmentOrigin !== undefined) {
    const development = new URL(developmentOrigin);
    const sameHost = parsed.host === development.host;
    return sameHost && ['http:', 'ws:'].includes(parsed.protocol);
  }

  return false;
}

/** Hôte d'une requête refusée, sans chemin ni paramètres (journal sans contenu). */
export function describeBlockedRequest(url: string): string {
  try {
    const parsed = new URL(url);
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return 'url-invalide';
  }
}

/** Ce que le processus principal sait du cadre qui envoie un message IPC. */
export interface SenderFrame {
  readonly url: string;
  /** Vrai si le cadre est le cadre principal de la fenêtre de l'application. */
  readonly isMainFrameOfAppWindow: boolean;
}

/**
 * Vérification de l'expéditeur (REQ-FUN-013.02) : seul le cadre principal
 * de la fenêtre de l'application, chargé depuis l'origine attendue.
 */
export function isTrustedSender(frame: SenderFrame | null, trustedOrigin: string): boolean {
  if (frame === null || !frame.isMainFrameOfAppWindow) {
    return false;
  }

  // Pour un schéma non standard (app:, file:), URL.origin vaut « null » sous
  // Node.js : comparer l'origine rendrait égaux tous ces schémas. On compare
  // donc explicitement le schéma et l'hôte.
  const actual = schemeAndHost(frame.url);
  return actual !== null && actual === schemeAndHost(trustedOrigin);
}

function schemeAndHost(url: string): string | null {
  try {
    const parsed = new URL(url);
    return parsed.host === '' ? null : `${parsed.protocol}//${parsed.host}`;
  } catch {
    return null;
  }
}

/**
 * Résout le chemin d'une requête app:// dans le dossier de la fenêtre.
 * Renvoie null pour tout chemin qui sortirait de ce dossier.
 */
export function resolveInsideRoot(root: string, url: string): string | null {
  let pathname: string;

  try {
    const parsed = new URL(url);

    if (parsed.protocol !== `${APP_SCHEME}:` || parsed.host !== APP_HOST) {
      return null;
    }

    pathname = decodeURIComponent(parsed.pathname);
  } catch {
    return null;
  }

  if (pathname.includes('\0') || pathname.includes('\\')) {
    return null;
  }

  const target = resolve(root, `.${pathname === '/' ? '/index.html' : pathname}`);
  const inside = relative(root, target);

  if (inside === '' || inside === '..' || inside.startsWith(`..${sep}`) || isAbsolute(inside)) {
    return null;
  }

  return target;
}

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

export function contentTypeOf(path: string): string {
  const extension = path.slice(path.lastIndexOf('.')).toLowerCase();
  return CONTENT_TYPES[extension] ?? 'application/octet-stream';
}
