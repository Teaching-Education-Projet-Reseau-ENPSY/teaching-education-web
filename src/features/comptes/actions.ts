"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ErreurAppelApi } from "@/api/erreurs";
import { logoutUrl } from "@/kernel/server/yowauth-sso";
import { COOKIE_ACCES, COOKIE_INSTITUTION, COOKIE_RENOUVELLEMENT, COOKIE_TENANT, COOKIES_SESSION, optionsCookie } from "@/session/cookies";
import { deconnexionKernel } from "@/session/jetons";
import { moi } from "@/session/serveur";
import { configSso, origineWeb } from "@/session/sso";
import { consentir } from "./api-comptes";
import { accueilCampus, suiteSure } from "./regles";

/*
 * La connexion et la création de compte se font sur YowAuth (routes /api/auth/sso/start et
 * /auth/callback) : aucune action ici ne reçoit de mot de passe.
 */

/** Choix de l'institution quand le compte en a plusieurs. L'appartenance est revérifiée. */
export async function choisirInstitution(formulaire: FormData): Promise<void> {
  const id = String(formulaire.get("institutionId") ?? "");
  const suite = suiteSure(formulaire.get("suite"));
  const appartenance = (await moi()).institutions.find(i => i.institutionId === id && i.roles.length > 0);
  if (!appartenance) redirect("/choix-campus");
  const magasin = await cookies();
  const restant = magasin.get(COOKIE_RENOUVELLEMENT) ? 14 * 24 * 3600 : 0;
  magasin.set(COOKIE_INSTITUTION, id, optionsCookie(restant));
  redirect(suite ?? accueilCampus(appartenance.roles));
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
  let sortie = "/";
  try {
    const config = configSso();
    sortie = logoutUrl(config, `${origineWeb(config)}/`);
  } catch {
    // SSO non configuré : la session locale est fermée, on reste sur le site.
  }
  redirect(sortie);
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
  redirect(suite ?? "/");
}
