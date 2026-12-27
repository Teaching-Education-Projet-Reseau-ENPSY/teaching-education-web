import type { NextRequest } from "next/server";
import { handleCallback, SsoError, type SsoTokens } from "@/kernel/server/yowauth-sso";
import { COOKIE_ACCES } from "@/session/cookies";
import { COOKIE_SSO, configSso, erreurSso, lireAttente } from "@/session/sso";
import { ouvrirSession, redirectionLocale } from "@/session/sso-serveur";

export const dynamic = "force-dynamic";

/**
 * Retour de YowAuth : YOWAUTH_REDIRECT_URI (déclarée au Kernel, comparaison exacte) pointe ici.
 * Vérifie le state, échange le code contre les jetons (POST /oauth2/token, côté serveur), puis
 * ouvre la session. Le cookie de connexion en attente est effacé dans tous les cas : un code ne
 * sert qu'une fois.
 */
export async function GET(requete: NextRequest) {
  const attente = lireAttente(requete.cookies.get(COOKIE_SSO)?.value);
  const parametres = requete.nextUrl.searchParams;

  // Rechargement de cette page après une connexion réussie : la session existe déjà.
  if (!attente && requete.cookies.get(COOKIE_ACCES)?.value) return sansAttente(redirectionLocale("/"));

  let tokens: SsoTokens;
  try {
    if (parametres.get("error")) throw new SsoError(String(parametres.get("error")), "Connexion refusée par le portail.");
    tokens = await handleCallback(configSso(), parametres, attente && { state: attente.state, verifier: attente.verifier });
  } catch (e) {
    const suite = attente?.suite ? `&suite=${encodeURIComponent(attente.suite)}` : "";
    return sansAttente(redirectionLocale(`/connexion?erreur=${erreurSso(e)}${suite}`));
  }
  return sansAttente(await ouvrirSession(tokens, attente?.suite ?? null, attente?.institution ?? null));
}

/** Efface la connexion en attente, sauf si la réponse en ouvre une nouvelle (départ pour le second facteur). */
function sansAttente<R extends { cookies: { get(nom: string): unknown; delete(nom: string): unknown } }>(reponse: R): R {
  if (!reponse.cookies.get(COOKIE_SSO)) reponse.cookies.delete(COOKIE_SSO);
  return reponse;
}
