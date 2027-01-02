import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ACCES, COOKIE_RENOUVELLEMENT, COOKIE_TENANT, COOKIES_SESSION, optionsCookie } from "@/session/cookies";
import { renouvellementKernel } from "@/session/jetons";
import { doitRenouveler, estChargementPage, estEspacePrive } from "@/session/renouvellement";

/**
 * Avant chaque page et chaque appel relayé :
 *  1. renouvelle le jeton d'accès s'il manque ou expire bientôt (POST /api/auth/refresh) ;
 *  2. renvoie vers /connexion un visiteur qui ouvre un espace privé.
 */
export async function proxy(requete: NextRequest) {
  let acces = requete.cookies.get(COOKIE_ACCES)?.value;
  const renouvellement = requete.cookies.get(COOKIE_RENOUVELLEMENT)?.value;
  const aPoser: { nom: string; valeur: string; maxAge: number }[] = [];
  let aEffacer = false;

  const chemin = requete.nextUrl.pathname;
  const chargementPage = estChargementPage(requete.headers);
  if (doitRenouveler(acces, renouvellement, chargementPage) && renouvellement) {
    try {
      const j = await renouvellementKernel(renouvellement, requete.cookies.get(COOKIE_TENANT)?.value);
      acces = j.acces;
      aPoser.push({ nom: COOKIE_ACCES, valeur: j.acces, maxAge: j.accesExpireDans });
      if (j.renouvellement) aPoser.push({ nom: COOKIE_RENOUVELLEMENT, valeur: j.renouvellement, maxAge: j.renouvellementExpireDans });
    } catch {
      // Renouvellement refusé ou Kernel injoignable : sur un chargement de page, la session est
      // terminée ; sur une requête parallèle, on laisse une requête voisine avoir renouvelé.
      acces = undefined;
      aEffacer = chargementPage;
    }
  }

  let reponse: NextResponse;
  if (estEspacePrive(chemin) && !acces) {
    const url = new URL("/connexion", requete.url);
    url.searchParams.set("suite", chemin + requete.nextUrl.search);
    reponse = NextResponse.redirect(url);
  } else {
    // La page rendue juste après doit voir le NOUVEAU jeton : on réécrit aussi la requête.
    for (const c of aPoser) requete.cookies.set(c.nom, c.valeur);
    if (aEffacer) for (const nom of COOKIES_SESSION) requete.cookies.delete(nom);
    reponse = NextResponse.next({ request: { headers: requete.headers } });
  }
  for (const c of aPoser) reponse.cookies.set(c.nom, c.valeur, optionsCookie(c.maxAge));
  if (aEffacer) for (const nom of COOKIES_SESSION) reponse.cookies.delete(nom);
  return reponse;
}

export const config = {
  // Tout sauf les ressources statiques et le téléversement (le proxy garderait le fichier en mémoire et
  // le couperait à 10 Mo ; la route vérifie elle-même le jeton).
  matcher: ["/((?!api/fichiers$|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"]
};
