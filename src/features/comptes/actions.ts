"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ErreurAppelApi } from "@/api/erreurs";
import { COOKIE_ACCES, COOKIE_CONSENTEMENT_INSCRIPTION, COOKIE_INSTITUTION, COOKIE_RENOUVELLEMENT, optionsCookie } from "@/session/cookies";
import { AucunCompteCampus, connexionCampusKernel, connexionKernel, deconnexionKernel } from "@/session/jetons";
import type { Moi } from "@/session/moi";
import { moi } from "@/session/serveur";
import { consentir } from "./api-comptes";
import { verifierConsentement } from "./consentement";
import { accueilCampus, erreurConnexion, suiteSure, type ErreurConnexion } from "./regles";

export type { ErreurConnexion } from "./regles";
export type EtatConnexion = { erreur?: ErreurConnexion; principal?: string; codeInstitution?: string } | undefined;

/** CU53 : connexion d'un compte public (marché) ou d'un compte campus. */
export async function connecter(_etat: EtatConnexion, formulaire: FormData): Promise<EtatConnexion> {
  const espace = formulaire.get("espace") === "campus" ? "campus" : "public";
  const principal = String(formulaire.get("principal") ?? "").trim();
  const motDePasse = String(formulaire.get("motDePasse") ?? "");
  const codeInstitution = String(formulaire.get("codeInstitution") ?? "").trim();
  const suite = suiteSure(formulaire.get("suite"));
  if (!principal || !motDePasse || (espace === "campus" && !codeInstitution)) return { erreur: "champsManquants", principal, codeInstitution };

  let jetons;
  try {
    // Campus : le code d'institution désigne le compte voulu quand un même e-mail sert à plusieurs
    // comptes campus (RF-CPT-02) ; le Kernel les distingue par discover-contexts / select-context.
    jetons = espace === "campus"
      ? await connexionCampusKernel(codeInstitution, principal, motDePasse)
      : await connexionKernel(principal, motDePasse);
  } catch (e) {
    return { erreur: e instanceof AucunCompteCampus ? "identifiantsIncorrects" : erreurConnexion(e), principal, codeInstitution };
  }

  const magasin = await cookies();
  magasin.set(COOKIE_ACCES, jetons.acces, optionsCookie(jetons.accesExpireDans));
  magasin.set(COOKIE_RENOUVELLEMENT, jetons.renouvellement, optionsCookie(jetons.renouvellementExpireDans));
  magasin.delete(COOKIE_INSTITUTION);

  if (espace === "public") {
    if (await verifierConsentement(jetons.acces) === "requis") {
      redirect(`/consentement${suite ? `?suite=${encodeURIComponent(suite)}` : ""}`);
    }
    redirect(suite ?? "/");
  }

  let utilisateur: Moi;
  try {
    utilisateur = await moi(jetons.acces);
  } catch {
    return { erreur: "campusIndisponible", principal, codeInstitution };
  }
  const institutions = utilisateur.institutions.filter(i => i.roles.length > 0);
  if (institutions.length === 0) return { erreur: "aucunCampus", principal, codeInstitution };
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

/** Page /consentement : acceptation de la politique en vigueur (contrat comptes.yaml). */
export async function accepterPolitique(formulaire: FormData): Promise<void> {
  const version = String(formulaire.get("version") ?? "");
  const suite = suiteSure(formulaire.get("suite"));
  const retour = `/consentement${suite ? `?suite=${encodeURIComponent(suite)}` : ""}`;
  try {
    await consentir(version);
  } catch (e) {
    // 409 POLITIQUE_PERIMEE : la politique a changé entre l'affichage et l'envoi ; on réaffiche.
    if (e instanceof ErreurAppelApi && e.code === "POLITIQUE_PERIMEE") redirect(retour);
    redirect(`${retour}${suite ? "&" : "?"}erreur=1`);
  }
  (await cookies()).delete(COOKIE_CONSENTEMENT_INSCRIPTION);
  redirect(suite ?? "/");
}
