"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ErreurKernel } from "@/kernel/server/kernelServeur";
import { COOKIE_ACCES, COOKIE_INSTITUTION, COOKIE_RENOUVELLEMENT, optionsCookie } from "@/session/cookies";
import { connexionKernel, deconnexionKernel } from "@/session/jetons";
import type { Moi, RoleCampus } from "@/session/moi";
import { moi } from "@/session/serveur";

/** Clé du message d'erreur (dictionnaire comptes.connexion), jamais le texte brut du Kernel. */
export type ErreurConnexion = "champsManquants" | "identifiantsIncorrects" | "bloque" | "refuse" | "indisponible" | "aucunCampus" | "campusIndisponible";
export type EtatConnexion = { erreur?: ErreurConnexion; principal?: string } | undefined;

/** N'accepte qu'une adresse interne (« /campus/notes »), jamais « //site » ni « https://… ». */
function suiteSure(valeur: FormDataEntryValue | null): string | null {
  const s = typeof valeur === "string" ? valeur : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : null;
}

/** Erreurs du Kernel → message neutre : on ne dit jamais quel identifiant est faux (CU53, 4a). */
function erreurDepuis(e: unknown): ErreurConnexion {
  if (!(e instanceof ErreurKernel)) return "indisponible";
  if (e.status === 400 || e.status === 401 || e.status === 404) return "identifiantsIncorrects";
  if (e.status === 423 || e.status === 429) return "bloque";
  if (e.status === 403) return "refuse";
  return "indisponible";
}

/** Page d'arrivée d'un compte campus selon ses rôles dans l'institution choisie. */
function accueilCampus(roles: readonly RoleCampus[]): string {
  if (roles.includes("ETUDIANT")) return "/campus";
  if (roles.includes("FORMATEUR")) return "/campus/formateur";
  return "/institution";
}

/** CU53 : connexion d'un compte public (marché) ou d'un compte campus. */
export async function connecter(_etat: EtatConnexion, formulaire: FormData): Promise<EtatConnexion> {
  const espace = formulaire.get("espace") === "campus" ? "campus" : "public";
  const principal = String(formulaire.get("principal") ?? "").trim();
  const motDePasse = String(formulaire.get("motDePasse") ?? "");
  const suite = suiteSure(formulaire.get("suite"));
  if (!principal || !motDePasse) return { erreur: "champsManquants", principal };

  let jetons;
  try {
    jetons = await connexionKernel(principal, motDePasse);
  } catch (e) {
    return { erreur: erreurDepuis(e), principal };
  }

  const magasin = await cookies();
  magasin.set(COOKIE_ACCES, jetons.acces, optionsCookie(jetons.accesExpireDans));
  magasin.set(COOKIE_RENOUVELLEMENT, jetons.renouvellement, optionsCookie(jetons.renouvellementExpireDans));
  magasin.delete(COOKIE_INSTITUTION);

  if (espace === "public") redirect(suite ?? "/");

  let utilisateur: Moi;
  try {
    utilisateur = await moi(jetons.acces);
  } catch {
    return { erreur: "campusIndisponible", principal };
  }
  const institutions = utilisateur.institutions.filter(i => i.roles.length > 0);
  if (institutions.length === 0) return { erreur: "aucunCampus", principal };
  if (institutions.length > 1) redirect(`/choix-campus${suite ? `?suite=${encodeURIComponent(suite)}` : ""}`);

  magasin.set(COOKIE_INSTITUTION, institutions[0].institutionId, optionsCookie(jetons.renouvellementExpireDans));
  redirect(suite ?? accueilCampus(institutions[0].roles));
}

/** Choix de l'institution quand le compte en a plusieurs. L'appartenance est revérifiée. */
export async function choisirInstitution(formulaire: FormData): Promise<void> {
  const id = String(formulaire.get("institutionId") ?? "");
  const suite = suiteSure(formulaire.get("suite"));
  const appartenance = (await moi()).institutions.find(i => i.institutionId === id && i.roles.length > 0);
  if (!appartenance) redirect("/choix-campus");
  const magasin = await cookies();
  const restant = magasin.get(COOKIE_RENOUVELLEMENT) ? 7 * 24 * 3600 : 0;
  magasin.set(COOKIE_INSTITUTION, id, optionsCookie(restant));
  redirect(suite ?? accueilCampus(appartenance.roles));
}

/** Déconnexion : révoque la session au Kernel, puis efface les cookies dans tous les cas. */
export async function deconnecter(): Promise<void> {
  const magasin = await cookies();
  const renouvellement = magasin.get(COOKIE_RENOUVELLEMENT)?.value;
  if (renouvellement) await deconnexionKernel(magasin.get(COOKIE_ACCES)?.value, renouvellement);
  for (const nom of [COOKIE_ACCES, COOKIE_RENOUVELLEMENT, COOKIE_INSTITUTION]) magasin.delete(nom);
  redirect("/");
}
