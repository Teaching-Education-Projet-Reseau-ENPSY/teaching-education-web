import { NextResponse } from "next/server";
import { verifierConsentement } from "@/features/comptes/consentement";
import { destinationApresConnexion } from "@/features/comptes/regles";
import { appelApi } from "@/api/serveur";
import type { SsoTokens } from "@/kernel/server/yowauth-sso";
import { COOKIE_ACCES, COOKIE_INSTITUTION, COOKIE_RENOUVELLEMENT, COOKIE_TENANT, optionsCookie } from "./cookies";
import { motifFermeture, pageFermeture } from "./fermeture";
import { deconnexionKernel, jetonsSso } from "./jetons";
import { Moi } from "./moi";
import { adresseSortie } from "./sso";

/**
 * Redirection RELATIVE : derrière Traefik, l'adresse de la requête peut être interne
 * (0.0.0.0:3000) ; le navigateur résout « Location: /campus » sur l'adresse qu'il voit (guide SSO).
 */
export function redirectionLocale(chemin: string): NextResponse {
  return new NextResponse(null, { status: 303, headers: { Location: chemin, "Cache-Control": "no-store" } });
}

/**
 * Retour de YowAuth réussi : choisit la page d'arrivée (campus, choix du campus, consentement ou
 * page demandée), puis pose les cookies de session sur la réponse.
 */
export async function ouvrirSession(tokens: SsoTokens, suite: string | null): Promise<NextResponse> {
  const jetons = jetonsSso(tokens);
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
  const destination = destinationApresConnexion(institutions, consentementRequis, suite);

  const reponse = redirectionLocale(destination.chemin);
  reponse.cookies.set(COOKIE_ACCES, jetons.acces, optionsCookie(jetons.accesExpireDans));
  if (jetons.renouvellement) {
    reponse.cookies.set(COOKIE_RENOUVELLEMENT, jetons.renouvellement, optionsCookie(jetons.renouvellementExpireDans));
  } else {
    reponse.cookies.delete(COOKIE_RENOUVELLEMENT);
  }
  reponse.cookies.set(COOKIE_TENANT, tokens.tenantId, optionsCookie(jetons.renouvellementExpireDans));
  if (destination.institutionId) {
    reponse.cookies.set(COOKIE_INSTITUTION, destination.institutionId, optionsCookie(jetons.renouvellementExpireDans));
  } else {
    reponse.cookies.delete(COOKIE_INSTITUTION);
  }
  return reponse;
}
