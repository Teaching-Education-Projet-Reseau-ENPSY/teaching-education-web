import { logoutUrl, SsoError, type PendingLogin, type WorkContext, type YowAuthSsoConfig } from "@/kernel/server/yowauth-sso";
import { suiteSure } from "@/features/comptes/regles";

/*
 * Connexion par YowAuth (SSO Yowyob, OAuth 2.0 code d'autorisation + PKCE). Règles pures, testées
 * dans tests/unit/sso.test.ts ; les routes /api/auth/sso/start et /auth/callback s'en servent.
 * Guide : https://auth-dev.yowyob.com/docs/sso ; résumé dans docs/SOCLE.md.
 */

/** Connexion en attente (state, vérificateur PKCE, page où revenir) : cookie httpOnly, SameSite=Lax. */
export const COOKIE_SSO = "te_sso";
/** Le portail laisse 10 minutes pour revenir (guide SSO). */
export const DUREE_SSO_S = 600;

export type Invite = "login" | "create" | "select_account";
const INVITES: readonly Invite[] = ["login", "create", "select_account"];

/** N'accepte que les valeurs de `prompt` prévues par le portail ; toute autre est ignorée. */
export function inviteSure(valeur: unknown): Invite | undefined {
  return INVITES.find(i => i === valeur);
}

export class ConfigurationSsoManquante extends Error {}

/**
 * Configuration du SSO, lue dans l'environnement du serveur. L'identifiant et la clé du web sont
 * ceux qu'il a déjà pour le Kernel (KERNEL_CLIENT_ID, KERNEL_API_KEY) ; jamais de NEXT_PUBLIC_.
 */
export function configSso(env: Record<string, string | undefined> = process.env): YowAuthSsoConfig {
  const valeurs = {
    YOWAUTH_URL: env.YOWAUTH_URL,
    YOWAUTH_REDIRECT_URI: env.YOWAUTH_REDIRECT_URI,
    KERNEL_CLIENT_ID: env.KERNEL_CLIENT_ID,
    KERNEL_API_KEY: env.KERNEL_API_KEY
  };
  const manquantes = Object.entries(valeurs).filter(([, v]) => !v).map(([k]) => k);
  if (manquantes.length) throw new ConfigurationSsoManquante(`Variables manquantes : ${manquantes.join(", ")}`);
  return {
    portalUrl: valeurs.YOWAUTH_URL as string,
    // Nos applications ne sont validées que sur le Kernel de développement (M1, 26/12/2026).
    kernelUrl: env.KERNEL_BASE_URL || "https://kernel-core-dev.yowyob.com",
    clientId: valeurs.KERNEL_CLIENT_ID as string,
    clientSecret: valeurs.KERNEL_API_KEY as string,
    redirectUri: valeurs.YOWAUTH_REDIRECT_URI as string
  };
}

/** Adresse publique du web, tirée de l'adresse de retour déclarée (retour après déconnexion). */
export function origineWeb(config: YowAuthSsoConfig): string {
  return new URL(config.redirectUri).origin;
}

/**
 * Après la fermeture de la session locale : passer par la sortie de YowAuth, qui ferme aussi la
 * session du portail, puis revenir sur `chemin` de notre site. Sans configuration SSO, `chemin`.
 */
export function adresseSortie(chemin: string, env: Record<string, string | undefined> = process.env): string {
  try {
    const config = configSso(env);
    return logoutUrl(config, `${origineWeb(config)}${chemin}`);
  } catch {
    return chemin;
  }
}

/**
 * Connexion en attente. `institution` : campus choisi avant un passage par YowAuth pour le second
 * facteur ; il est repris au retour (s'il est toujours un campus du compte) au lieu de redemander.
 */
export type Attente = PendingLogin & { suite: string | null; institution?: string | null };

export function ecrireAttente(attente: Attente): string {
  return JSON.stringify(attente);
}

/** Cookie illisible, incomplet ou falsifié : aucune connexion en attente. La suite est revérifiée. */
export function lireAttente(valeur: string | undefined): Attente | null {
  if (!valeur) return null;
  try {
    const v: unknown = JSON.parse(valeur);
    if (typeof v !== "object" || v === null) return null;
    const { state, verifier, suite, institution } = v as Record<string, unknown>;
    if (typeof state !== "string" || !state || typeof verifier !== "string" || !verifier) return null;
    const attente: Attente = { state, verifier, suite: suiteSure(suite) };
    if (typeof institution === "string" && /^[\w-]{1,64}$/.test(institution)) attente.institution = institution;
    return attente;
  } catch {
    return null;
  }
}

/** Ce que l'écran de connexion affiche après un retour du portail qui n'a pas abouti. */
export type ErreurSso = "expiree" | "invalide" | "refusee" | "indisponible" | "configuration";
export const ERREURS_SSO: readonly ErreurSso[] = ["expiree", "invalide", "refusee", "indisponible", "configuration"];

export function erreurSso(e: unknown): ErreurSso {
  if (e instanceof ConfigurationSsoManquante) return "configuration";
  if (!(e instanceof SsoError)) return "indisponible"; // réseau, délai dépassé
  if (e.code === "login_expired") return "expiree";
  // Code déjà utilisé (rechargement de la page de retour), expiré ou state falsifié : recommencer.
  if (e.code === "invalid_state" || e.code === "invalid_grant") return "invalide";
  if (e.code === "invalid_client") return "configuration";
  if (e.status !== undefined && e.status >= 500) return "indisponible";
  return "refusee";
}

export function erreurSsoSure(valeur: unknown): ErreurSso | null {
  return ERREURS_SSO.find(e => e === valeur) ?? null;
}

// ----- Changement d'organisation (guide SSO : nouveaux jetons, jamais un simple en-tête)

/**
 * Organisation Kernel d'une institution (organisationKernelId de GET /api/institutions/{id}, donné
 * à tous ses membres). Jamais le code : le Kernel permet de le modifier, et rien ne le garantit
 * unique dans le tenant partagé (décision M1, revue de la PR #16).
 */
export type CibleOrganisation = { organisationKernelId?: string | null };

/** Identifiant de l'organisation Kernel, ou null si l'institution n'y est pas encore reliée. */
export function organisationReliee(cible: CibleOrganisation): string | null {
  return cible.organisationKernelId?.trim() || null;
}

/**
 * Contexte Kernel où travailler pour cette institution : même identifiant d'organisation. Null si
 * l'institution n'est pas reliée, si aucun contexte ne correspond, ou si l'organisation n'ouvre pas
 * notre application.
 */
export function contexteDeLInstitution(contextes: readonly WorkContext[], cible: CibleOrganisation): WorkContext | null {
  const id = organisationReliee(cible);
  const trouve = id ? contextes.find(c => c.organizationId === id) : undefined;
  return trouve && trouve.eligible ? trouve : null;
}

/**
 * Choix envoyé à switch-context : toute l'organisation si la personne y a droit, sinon son agence
 * principale (siège), à défaut la première de ses agences.
 */
export function choixDuContexte(c: WorkContext): { tenantId: string; organizationId: string | null; agencyId: string | null } {
  const agence = c.organizationWide ? null : (c.agencies.find(a => a.headquarter) ?? c.agencies[0] ?? null);
  return { tenantId: c.tenantId, organizationId: c.organizationId, agencyId: agence?.agencyId ?? null };
}

