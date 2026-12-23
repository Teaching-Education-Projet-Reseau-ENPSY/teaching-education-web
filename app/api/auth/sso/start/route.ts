import { NextResponse, type NextRequest } from "next/server";
import { suiteSure } from "@/features/comptes/regles";
import { startLogin } from "@/kernel/server/yowauth-sso";
import { optionsCookie } from "@/session/cookies";
import { COOKIE_SSO, configSso, DUREE_SSO_S, ecrireAttente, inviteSure } from "@/session/sso";
import { redirectionLocale } from "@/session/sso-serveur";

export const dynamic = "force-dynamic";

/**
 * Départ vers YowAuth (boutons « Se connecter » et « Créer un compte »). Paramètres facultatifs :
 *   prompt=create | login | select_account   (création de compte, reconnexion forcée, choix de l'organisation)
 *   suite=/campus/notes                       (page où revenir après la connexion)
 * Le state et le vérificateur PKCE restent sur le serveur, dans un cookie httpOnly SameSite=Lax de
 * 10 minutes : Strict le perdrait au retour, qui vient d'un autre site.
 */
export function GET(requete: NextRequest) {
  const parametres = requete.nextUrl.searchParams;
  const suite = suiteSure(parametres.get("suite"));
  let config;
  try {
    config = configSso();
  } catch {
    return redirectionLocale("/connexion?erreur=configuration");
  }
  const { url, pending } = startLogin(config, { prompt: inviteSure(parametres.get("prompt")) });
  const reponse = new NextResponse(null, { status: 302, headers: { Location: url, "Cache-Control": "no-store" } });
  reponse.cookies.set(COOKIE_SSO, ecrireAttente({ ...pending, suite }), optionsCookie(DUREE_SSO_S));
  return reponse;
}
