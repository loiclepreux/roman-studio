import { AppError } from './errors.ts';

/**
 * Confidentialité et sorties externes (L04.04a ; REQ-FUN-071.01, 071.02,
 * 071.04, scénario de réception du chapitre 71).
 *
 * Toute fonction qui voudrait joindre l'extérieur (IA, cloud, mises à
 * jour…) passe par la porte unique EgressGate. La décision est prise
 * AVANT toute résolution d'adresse ou connexion : un refus n'émet rien.
 *
 * - « local-strict » : tout est refusé. C'est le profil d'une installation
 *   neuve (réseau interdit par défaut).
 * - Autres profils : une sortie exige une autorisation explicite pour ce
 *   fournisseur et cette catégorie ; une autorisation retirée fait
 *   refuser l'appel suivant. Les différences fines entre « standard »,
 *   « prive » et « confidentiel » seront précisées avec les fonctions
 *   qui sortent (IA, cloud) ; d'ici là, elles se comportent de même.
 */

export const PRIVACY_PROFILES = ['standard', 'prive', 'confidentiel', 'local-strict'] as const;

export type PrivacyProfile = (typeof PRIVACY_PROFILES)[number];

export const DEFAULT_PRIVACY_PROFILE: PrivacyProfile = 'local-strict';

export const EGRESS_CATEGORIES = ['ia', 'cloud', 'mise-a-jour', 'sauvegarde-distante'] as const;

export type EgressCategory = (typeof EGRESS_CATEGORIES)[number];

/** Identifiant de fournisseur : minuscules, chiffres et tirets. */
export const PROVIDER_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/u;

export interface EgressRequest {
  readonly provider: string;
  readonly category: EgressCategory;
}

export type EgressRefusalReason = 'local-strict' | 'no-permission' | 'invalid-provider';

export type EgressDecision =
  { readonly allowed: true } | { readonly allowed: false; readonly reason: EgressRefusalReason };

/** Source des réglages : profil choisi et autorisations accordées. */
export interface PrivacyPolicySource {
  profile(): PrivacyProfile;
  hasPermission(provider: string, category: EgressCategory): boolean;
}

export interface EgressGateOptions {
  /** Refus journalisé (sans URL ni contenu). */
  readonly onRefusal?: (request: EgressRequest, reason: EgressRefusalReason) => void;
}

const MESSAGES: Record<EgressRefusalReason, string> = {
  'local-strict': 'Mode local strict : aucune connexion externe n’est autorisée.',
  'no-permission': 'Connexion externe non autorisée pour ce fournisseur.',
  'invalid-provider': 'Fournisseur inconnu.',
};

export class EgressGate {
  readonly #policy: PrivacyPolicySource;

  readonly #onRefusal: NonNullable<EgressGateOptions['onRefusal']>;

  constructor(policy: PrivacyPolicySource, options: EgressGateOptions = {}) {
    this.#policy = policy;
    this.#onRefusal = options.onRefusal ?? (() => undefined);
  }

  /** Décision seule, sans effet (pour l'affichage). */
  decide(request: EgressRequest): EgressDecision {
    if (!PROVIDER_PATTERN.test(request.provider)) {
      return { allowed: false, reason: 'invalid-provider' };
    }

    if (this.#policy.profile() === 'local-strict') {
      return { allowed: false, reason: 'local-strict' };
    }

    return this.#policy.hasPermission(request.provider, request.category)
      ? { allowed: true }
      : { allowed: false, reason: 'no-permission' };
  }

  /**
   * Exécute une sortie seulement si elle est autorisée. Refusée, l'action
   * n'est jamais appelée : ni résolution d'adresse, ni connexion.
   */
  async run<T>(request: EgressRequest, action: () => Promise<T>): Promise<T> {
    const decision = this.decide(request);

    if (!decision.allowed) {
      this.#onRefusal(request, decision.reason);
      throw new AppError('FORBIDDEN', MESSAGES[decision.reason]);
    }

    return action();
  }
}
