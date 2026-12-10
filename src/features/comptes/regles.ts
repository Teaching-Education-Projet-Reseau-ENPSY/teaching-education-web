import { ErreurKernel } from "@/kernel/server/kernelServeur";
import type { RoleCampus } from "@/session/moi";

/*
 * Règles pures du module comptes, séparées des Server Actions pour être testées
 * (un fichier "use server" ne peut exporter que des fonctions asynchrones).
 */

export const MOT_DE_PASSE_MIN = 8;

/**
 * N'accepte qu'une adresse interne (« /campus/notes »). L'adresse est RÉSOLUE comme le ferait le
 * navigateur, puis son origine est comparée : « //site », « /\\site », « /<tabulation>/site » ou
 * « /%09/site » (le navigateur retire tabulations et retours à la ligne) sont refusés.
 */
export function suiteSure(valeur: unknown): string | null {
  if (typeof valeur !== "string" || !valeur.startsWith("/")) return null;
  try {
    const u = new URL(valeur, "http://local.invalid");
    return u.origin === "http://local.invalid" ? u.pathname + u.search + u.hash : null;
  } catch {
    return null;
  }
}

export type ErreurConnexion = "champsManquants" | "identifiantsIncorrects" | "bloque" | "refuse" | "indisponible" | "aucunCampus" | "campusIndisponible";

/** Erreurs du Kernel → message neutre : on ne dit jamais quel identifiant est faux (CU53, 4a). */
export function erreurConnexion(e: unknown): ErreurConnexion {
  if (!(e instanceof ErreurKernel)) return "indisponible";
  if (e.status === 400 || e.status === 401 || e.status === 404) return "identifiantsIncorrects";
  if (e.status === 423 || e.status === 429) return "bloque";
  if (e.status === 403) return "refuse";
  return "indisponible";
}

/** Page d'arrivée d'un compte campus selon ses rôles dans l'institution choisie. */
export function accueilCampus(roles: readonly RoleCampus[]): string {
  if (roles.includes("ETUDIANT")) return "/campus";
  if (roles.includes("FORMATEUR")) return "/campus/formateur";
  return "/institution";
}

export type ErreurInscriptionKernel = "emailUtilise" | "refuse" | "indisponible";

/** Refus du Kernel à l'inscription : adresse déjà prise, données refusées, ou panne. */
export function erreurInscription(e: unknown): ErreurInscriptionKernel {
  if (!(e instanceof ErreurKernel)) return "indisponible";
  if (e.status === 409 || /exist|already|déjà|utilis/i.test(`${e.code} ${e.message}`)) return "emailUtilise";
  if (e.status >= 400 && e.status < 500) return "refuse";
  return "indisponible";
}

/** Refus du Kernel au changement de mot de passe : mot de passe refusé, ou lien expiré. */
export function erreurReinitialisation(e: unknown): "refuse" | "expire" | "indisponible" {
  if (!(e instanceof ErreurKernel) || e.status >= 500) return "indisponible";
  // 400 sans mention du jeton : c'est le mot de passe qui est refusé (politique du Kernel).
  if (e.status === 400 && !/token|jeton|expir/i.test(`${e.code} ${e.message}`)) return "refuse";
  return "expire";
}

/** Libellé d'un compte à réinitialiser : identifiant et e-mail, sans doublon. */
export function libelleCompte(c: { contextId: string; username?: string | null; email?: string | null }): string {
  return [c.username, c.email].filter((v): v is string => !!v).filter((v, i, t) => t.indexOf(v) === i).join(" · ") || c.contextId;
}

/** Refus du Kernel au changement de mot de passe d'un utilisateur connecté. */
export function erreurChangementMotDePasse(e: unknown): "actuelIncorrect" | "refuse" | "indisponible" {
  if (!(e instanceof ErreurKernel) || e.status >= 500) return "indisponible";
  if (e.status === 401 || e.status === 403) return "actuelIncorrect";
  if (/current|actuel|incorrect|invalid credential|wrong|bad credential/i.test(`${e.code} ${e.message}`)) return "actuelIncorrect";
  return "refuse";
}

/** Contexte de connexion renvoyé par POST /api/auth/discover-contexts (un par compte du Kernel). */
export type ContexteConnexion = {
  contextId: string;
  organizations?: { organizationId?: string | null; organizationCode?: string | null }[] | null;
};

/**
 * Connexion campus (CU53, RF-CPT-02) : deux comptes campus peuvent avoir le même e-mail dans deux
 * institutions. Le code d'institution saisi désigne l'organisation Kernel de l'institution : on
 * garde le seul contexte qui y donne accès. Aucun, ou plusieurs (ambigu) : null.
 */
export function contexteCampus(contextes: readonly ContexteConnexion[], codeInstitution: string): { contextId: string; organizationId: string } | null {
  const code = codeInstitution.trim().toUpperCase();
  if (!code) return null;
  const trouves = contextes.flatMap(c => (c.organizations ?? [])
    .filter(o => o.organizationId && o.organizationCode?.trim().toUpperCase() === code)
    .map(o => ({ contextId: c.contextId, organizationId: o.organizationId as string })));
  return trouves.length === 1 ? trouves[0] : null;
}

/** Accord donné à l'inscription, gardé dans un cookie httpOnly jusqu'à la première connexion. */
export type AccordInscription = { email: string; le: string };

const normaliser = (email: string) => email.trim().toLowerCase();

export function ecrireAccordInscription(email: string, le: Date = new Date()): string {
  return JSON.stringify({ email: normaliser(email), le: le.toISOString() } satisfies AccordInscription);
}

export function lireAccordInscription(valeur: string | undefined): AccordInscription | null {
  if (!valeur) return null;
  try {
    const v: unknown = JSON.parse(valeur);
    if (typeof v === "object" && v !== null && typeof (v as AccordInscription).email === "string" && typeof (v as AccordInscription).le === "string") {
      return v as AccordInscription;
    }
  } catch { /* cookie illisible ou ancien format (date seule) : aucun accord */ }
  return null;
}

/**
 * L'accord donné à l'inscription vaut pour l'utilisateur connecté si et seulement si :
 * - il a été donné par CE compte (même e-mail que le jeton) : sur un ordinateur partagé, B ne doit
 *   pas hériter de l'accord de A ;
 * - il est postérieur à l'entrée en vigueur de la politique (la page affichait alors cette version).
 */
export function accordInscriptionValable(accord: AccordInscription | null, emailJeton: string | null | undefined, enVigueurDepuis: string): boolean {
  if (!accord || !emailJeton || normaliser(accord.email) !== normaliser(emailJeton)) return false;
  const le = Date.parse(accord.le), vigueur = Date.parse(enVigueurDepuis);
  return Number.isFinite(le) && Number.isFinite(vigueur) && le >= vigueur;
}
