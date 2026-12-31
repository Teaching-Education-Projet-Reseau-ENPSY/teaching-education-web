import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifierConsentement } from "@/features/comptes/consentement";
import { destinationApresConnexion } from "@/features/comptes/regles";
import { appelApi } from "@/api/serveur";
import { startLogin, type SsoTokens } from "@/kernel/server/yowauth-sso";
import { COOKIE_INSTITUTION, COOKIE_RENOUVELLEMENT, COOKIE_TENANT, optionsCookie, poserAcces } from "./cookies";
import { motifFermeture, pageFermeture } from "./fermeture";
import { deconnexionKernel, jetonsSso } from "./jetons";
import { Moi } from "./moi";
import { changementOrganisation } from "./organisation";
import { adresseSortie, COOKIE_SSO, configSso, DUREE_SSO_S, ecrireAttente } from "./sso";

/**
 * Redirection RELATIVE : derrière Traefik, l'adresse de la requête peut être interne
 * (0.0.0.0:3000) ; le navigateur résout « Location: /campus » sur l'adresse qu'il voit (guide SSO).
 */
export function redirectionLocale(chemin: string): NextResponse {
  return new NextResponse(null, { status: 303, headers: { Location: chemin, "Cache-Control": "no-store" } });
}

/**
 * Retour de YowAuth réussi : choisit la page d'arrivée (campus, choix du campus, consentement ou
 * page demandée), puis pose les cookies de session sur la réponse. Quand le campus est connu (un
 * seul campus, ou campus choisi avant le second facteur), la session passe dans son organisation
 * Kernel. `institutionVoulue` n'est présent qu'au retour d'un passage pour le second facteur : on
 * n'y renvoie pas une seconde fois (pas de boucle), la session garde alors son organisation.
 */
export async function ouvrirSession(tokens: SsoTokens, suite: string | null, institutionVoulue: string | null = null): Promise<NextResponse> {
  let jetons = jetonsSso(tokens);
  let tenant = tokens.tenantId;
  let institutions: Moi["institutions"] | null = null;
  try {
    institutions = (await appelApi("/api/moi", { schema: Moi, jeton: jetons.acces })).institutions;
  } catch (e) {
    // Compte supprimé ou suspendu : aucune session. Les jetons émis sont révoqués, puis la sortie
    // de YowAuth ferme la session du portail (sinon « Se connecter » rouvrirait aussitôt ce compte).
    const motif = motifFermeture(e);
    if (motif) {
      if (jetons.renouvellement) await deconnexionKernel(jetons.acces, jetons.renouvellement, tokens.tenantId);
      return redirectionLocale(adresseSortie(pageFermeture(motif)));
    }
    // API injoignable : on continue comme un compte public ; le campus revérifiera à l'entrée.
  }
  const estCampus = (institutions ?? []).some(i => i.roles.length > 0);
  const consentementRequis = !estCampus && (await verifierConsentement(jetons.acces)) === "requis";
  const destination = destinationApresConnexion(institutions, consentementRequis, suite, institutionVoulue);

  if (destination.institutionId) {
    const changement = await changementOrganisation(destination.institutionId, { acces: jetons.acces, renouvellement: jetons.renouvellement, tenant });
    if (changement.etat === "change") {
      jetons = jetonsSso({ ...changement.session, userId: tokens.userId });
      tenant = changement.session.tenantId;
    } else if (changement.etat === "mfa" && !institutionVoulue) {
      return departSecondFacteur(destination.chemin, destination.institutionId, jetons.acces, jetons.renouvellement, tenant);
    }
  }

  const reponse = redirectionLocale(destination.chemin);
  // Morceaux d'une session précédente effacés s'ils ne servent plus (jeton plus court).
  poserAcces(reponse.cookies, jetons.acces, jetons.accesExpireDans, await cookies());
  if (jetons.renouvellement) {
    reponse.cookies.set(COOKIE_RENOUVELLEMENT, jetons.renouvellement, optionsCookie(jetons.renouvellementExpireDans));
  } else {
    reponse.cookies.delete(COOKIE_RENOUVELLEMENT);
  }
  reponse.cookies.set(COOKIE_TENANT, tenant, optionsCookie(jetons.renouvellementExpireDans));
  if (destination.institutionId) {
    reponse.cookies.set(COOKIE_INSTITUTION, destination.institutionId, optionsCookie(jetons.renouvellementExpireDans));
  } else {
    reponse.cookies.delete(COOKIE_INSTITUTION);
  }
  return reponse;
}

/**
 * Le Kernel exige un second facteur pour l'organisation du campus : la session qui vient d'être
 * ouverte est révoquée, puis YowAuth le demande (prompt=select_account). Le campus et la page
 * visée sont gardés dans le cookie de connexion en attente.
 */
export async function departSecondFacteur(suite: string, institution: string, acces: string, renouvellement: string | null, tenant: string): Promise<NextResponse> {
  if (renouvellement) await deconnexionKernel(acces, renouvellement, tenant);
  const { url, pending } = startLogin(configSso(), { prompt: "select_account" });
  const reponse = new NextResponse(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store" } });
  reponse.cookies.set(COOKIE_SSO, ecrireAttente({ ...pending, suite, institution }), optionsCookie(DUREE_SSO_S));
  return reponse;
}
