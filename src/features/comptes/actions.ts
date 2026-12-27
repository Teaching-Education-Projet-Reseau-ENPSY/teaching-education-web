"use server";
import { cookies } from "next/headers";
import { redirect, unstable_rethrow } from "next/navigation";
import { ErreurAppelApi } from "@/api/erreurs";
import { COOKIE_ACCES, COOKIE_INSTITUTION, COOKIE_RENOUVELLEMENT, COOKIE_TENANT, COOKIES_SESSION, optionsCookie } from "@/session/cookies";
import { deconnexionKernel } from "@/session/jetons";
import { alignerOrganisation } from "@/session/organisation";
import { moi } from "@/session/serveur";
import { startLogin } from "@/kernel/server/yowauth-sso";
import { adresseSortie, COOKIE_SSO, configSso, DUREE_SSO_S, ecrireAttente } from "@/session/sso";
import { consentir } from "./api-comptes";
import { accueilCampus, suiteSure } from "./regles";

/*
 * La connexion et la création de compte se font sur YowAuth (routes /api/auth/sso/start et
 * /auth/callback) : aucune action ici ne reçoit de mot de passe.
 */

/**
 * Choix de l'institution quand le compte en a plusieurs. L'appartenance est revérifiée, puis la
 * session passe dans l'organisation Kernel du campus (nouveaux jetons, switch-context). Si le Kernel
 * exige un second facteur, YowAuth le demande (prompt=select_account) avant de revenir.
 */
export async function choisirInstitution(formulaire: FormData): Promise<void> {
  const id = String(formulaire.get("institutionId") ?? "");
  const suite = suiteSure(formulaire.get("suite"));
  const appartenance = (await moi()).institutions.find(i => i.institutionId === id && i.roles.length > 0);
  if (!appartenance) redirect("/choix-campus");
  const destination = suite ?? accueilCampus(appartenance.roles);
  const magasin = await cookies();
  if ((await alignerOrganisation(id)) === "mfa") {
    // Départ SSO lancé ici, comme /api/auth/sso/start : une redirection de Server Action vers une
    // route serait suivie deux fois et laisserait un state orphelin.
    const { url, pending } = startLogin(configSso(), { prompt: "select_account" });
    magasin.set(COOKIE_SSO, ecrireAttente({ ...pending, suite: destination, institution: id }), optionsCookie(DUREE_SSO_S));
    redirect(url);
  }
  const restant = magasin.get(COOKIE_RENOUVELLEMENT) ? 14 * 24 * 3600 : 0;
  magasin.set(COOKIE_INSTITUTION, id, optionsCookie(restant));
  redirect(destination);
}

/**
 * Déconnexion (guide SSO) : révoque la session au Kernel, efface les cookies dans tous les cas,
 * puis passe par la sortie de YowAuth, qui ferme aussi la session du portail et revient ici.
 */
export async function deconnecter(): Promise<void> {
  const magasin = await cookies();
  const renouvellement = magasin.get(COOKIE_RENOUVELLEMENT)?.value;
  if (renouvellement) await deconnexionKernel(magasin.get(COOKIE_ACCES)?.value, renouvellement, magasin.get(COOKIE_TENANT)?.value);
  for (const nom of COOKIES_SESSION) magasin.delete(nom);
  redirect(adresseSortie("/"));
}

/** Page /consentement : acceptation de la politique en vigueur (contrat comptes.yaml). */
export async function accepterPolitique(formulaire: FormData): Promise<void> {
  const version = String(formulaire.get("version") ?? "");
  const suite = suiteSure(formulaire.get("suite"));
  const retour = `/consentement${suite ? `?suite=${encodeURIComponent(suite)}` : ""}`;
  try {
    await consentir(version);
  } catch (e) {
    // Compte supprimé ou suspendu : appelApi redirige vers la fermeture de session.
    unstable_rethrow(e);
    // 409 POLITIQUE_PERIMEE : la politique a changé entre l'affichage et l'envoi ; on réaffiche.
    if (e instanceof ErreurAppelApi && e.code === "POLITIQUE_PERIMEE") redirect(retour);
    redirect(`${retour}${suite ? "&" : "?"}erreur=1`);
  }
  redirect(suite ?? "/");
}
