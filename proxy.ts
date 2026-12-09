import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_ACCES, COOKIE_INSTITUTION, COOKIE_RENOUVELLEMENT, MARGE_RENOUVELLEMENT_S, optionsCookie } from "@/session/cookies";
import { expirationJeton, renouvellementKernel } from "@/session/jetons";

/** Espaces réservés à un utilisateur connecté (les droits fins restent vérifiés par l'API). */
const ESPACES_PRIVES = ["/campus", "/institution", "/choix-campus", "/compte"];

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
  // Seul le chargement complet d'une page anticipe le renouvellement. Les requêtes qui partent en
  // parallèle (appels /api/..., navigations et préchargements RSC) ne renouvellent qu'un jeton
  // vraiment expiré, et leur échec ne ferme pas la session : une requête voisine a pu renouveler
  // juste avant avec le même jeton de renouvellement.
  // Next retire les en-têtes RSC avant le proxy ; Sec-Fetch-Dest, posé par le navigateur, vaut
  // « document » uniquement pour un chargement de page.
  const chargementPage = requete.headers.get("sec-fetch-dest") === "document";
  const marge = chargementPage ? MARGE_RENOUVELLEMENT_S : 0;
  const reste = acces ? expirationJeton(acces) : null;
  if (renouvellement && (!acces || (reste !== null && reste < marge))) {
    try {
      const j = await renouvellementKernel(renouvellement);
      acces = j.acces;
      aPoser.push({ nom: COOKIE_ACCES, valeur: j.acces, maxAge: j.accesExpireDans },
        { nom: COOKIE_RENOUVELLEMENT, valeur: j.renouvellement, maxAge: j.renouvellementExpireDans });
    } catch {
      // Jeton de renouvellement refusé ou Kernel injoignable : la session est terminée.
      acces = undefined;
      aEffacer = chargementPage;
    }
  }

  const prive = ESPACES_PRIVES.some(e => chemin === e || chemin.startsWith(`${e}/`));
  let reponse: NextResponse;
  if (prive && !acces) {
    const url = new URL("/connexion", requete.url);
    url.searchParams.set("suite", chemin + requete.nextUrl.search);
    reponse = NextResponse.redirect(url);
  } else {
    // La page rendue juste après doit voir le NOUVEAU jeton : on réécrit aussi la requête.
    for (const c of aPoser) requete.cookies.set(c.nom, c.valeur);
    if (aEffacer) for (const nom of [COOKIE_ACCES, COOKIE_RENOUVELLEMENT, COOKIE_INSTITUTION]) requete.cookies.delete(nom);
    reponse = NextResponse.next({ request: { headers: requete.headers } });
  }
  for (const c of aPoser) reponse.cookies.set(c.nom, c.valeur, optionsCookie(c.maxAge));
  if (aEffacer) for (const nom of [COOKIE_ACCES, COOKIE_RENOUVELLEMENT, COOKIE_INSTITUTION]) reponse.cookies.delete(nom);
  return reponse;
}

export const config = {
  // Tout sauf les ressources statiques.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"]
};
