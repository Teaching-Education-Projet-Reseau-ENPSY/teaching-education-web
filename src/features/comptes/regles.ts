import { ErreurKernel } from "@/kernel/server/kernelServeur";
import type { RoleCampus } from "@/session/moi";

/*
 * Règles pures du module comptes, séparées des Server Actions pour être testées
 * (un fichier "use server" ne peut exporter que des fonctions asynchrones).
 */

export const MOT_DE_PASSE_MIN = 8;

/** N'accepte qu'une adresse interne (« /campus/notes »), jamais « //site », « /\site » ni « https://… ». */
export function suiteSure(valeur: unknown): string | null {
  const s = typeof valeur === "string" ? valeur : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : null;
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
