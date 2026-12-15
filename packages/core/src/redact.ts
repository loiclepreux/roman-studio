/**
 * Expurgation des journaux (L04.04b ; REQ-FUN-071.03, RM-071).
 *
 * Tout ce qui ressemble à un secret est masqué avant d'être écrit :
 * clés d'API et jetons connus, en-têtes d'autorisation, valeurs
 * étiquetées (password=…, token: …), identifiants dans une adresse,
 * paramètres sensibles d'une URL, clés privées, adresses e-mail et
 * chemins de fichiers. Dans un objet, la valeur d'un champ au nom
 * sensible (password, token, secret…) est masquée en entier.
 *
 * Le masquage est volontairement large : mieux vaut un journal moins
 * précis qu'un secret écrit sur le disque.
 */

export const MASK = '[masqué]';

const RULES: readonly (readonly [RegExp, string])[] = [
  // Clés privées complètes.
  [
    /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z ]*PRIVATE KEY-----|$)/gu,
    `[clé privée ${MASK}]`,
  ],
  // Identifiants dans une adresse : https://utilisateur:motdepasse@hôte
  [/([a-z][a-z0-9+.-]*:\/\/)[^/\s:@]+:[^/\s@]+@/giu, `$1${MASK}@`],
  // Paramètres sensibles d'une URL.
  [
    /([?&](?:api[_-]?key|key|token|access_token|refresh_token|secret|password|sig|signature|auth)=)[^&\s#"']+/giu,
    `$1${MASK}`,
  ],
  // En-têtes d'autorisation.
  [/\b(Bearer|Basic|Token)\s+[A-Za-z0-9._~+/=-]{8,}/gu, `$1 ${MASK}`],
  // Valeurs étiquetées : password=…, "api_key": "…", mot de passe : …
  [
    /\b(api[_-]?key|apikey|secret|client[_-]?secret|password|passwd|pwd|mot de passe|token|access[_-]?token|authorization|cookie)(["']?\s*[:=]\s*["']?)[^\s"',;}&]+/giu,
    `$1$2${MASK}`,
  ],
  // Formats de clés connus (OpenAI, Anthropic, AWS, GitHub, Slack, Google, JWT).
  [/\bsk-[A-Za-z0-9_-]{16,}/gu, `[secret ${MASK}]`],
  [/\bAKIA[0-9A-Z]{16}\b/gu, `[secret ${MASK}]`],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}\b/gu, `[secret ${MASK}]`],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/gu, `[secret ${MASK}]`],
  [/\bAIza[0-9A-Za-z_-]{35}\b/gu, `[secret ${MASK}]`],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/gu, `[secret ${MASK}]`],
  // Adresses e-mail.
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/gu, `[e-mail ${MASK}]`],
  // Chemins Windows (C:\…, \\serveur\…) et chemins personnels Unix.
  [/\b[A-Za-z]:[\\/][^\s"'<>|]*/gu, `[chemin ${MASK}]`],
  [/\\\\[^\s"'<>|\\]+\\[^\s"'<>|]*/gu, `[chemin ${MASK}]`],
  [
    /(?<![\w:/.])\/(?:home|Users|root|tmp|var|mnt|media|private|opt|srv|etc|run)\/[^\s"'<>]*/gu,
    `[chemin ${MASK}]`,
  ],
];

/** Nom de champ dont la valeur est toujours masquée. */
const SENSITIVE_KEY =
  /pass(?:word|wd)?|secret|token|api[_-]?key|apikey|authorization|cookie|credential|private[_-]?key/iu;

export function redactText(text: string): string {
  let result = text;

  for (const [pattern, replacement] of RULES) {
    result = result.replace(pattern, replacement);
  }

  return result;
}

/** Copie expurgée d'une valeur JSON (objets, tableaux, textes). */
export function redactValue(value: unknown, depth = 0): unknown {
  if (typeof value === 'string') {
    return redactText(value);
  }

  if (depth > 8 || value === null || typeof value !== 'object') {
    return value;
  }

  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, depth + 1));
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      SENSITIVE_KEY.test(key) && item !== undefined && item !== null
        ? MASK
        : redactValue(item, depth + 1),
    ]),
  );
}

/** Description courte et expurgée d'une erreur inattendue, pour le journal. */
export function describeError(error: unknown): string {
  const text =
    error instanceof Error
      ? `${error.name}: ${error.message}`
      : typeof error === 'string'
        ? error
        : 'erreur non décrite';

  return redactText(text).slice(0, 500);
}
