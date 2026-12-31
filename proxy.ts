import { NextResponse, type NextRequest } from "next/server";
import { ErreurKernel } from "@/kernel/server/kernelServeur";
import { COOKIE_RENOUVELLEMENT, COOKIE_TENANT, cookiesSession, ecritureAcces, lireAcces, optionsCookie } from "@/session/cookies";
import { expirationJeton, renouvellementKernel } from "@/session/jetons";
import { doitRenouveler, estChargementPage, estEspacePrive } from "@/session/renouvellement";
import { RenouvellementRefuse, renouvelerUneFois } from "@/session/renouvellement-unique";

/** Le Kernel a refusé le jeton de renouvellement (révoqué, expiré) : ce n'est pas une panne. */
const estRefus = (e: unknown) => e instanceof ErreurKernel && e.status >= 400 && e.status < 500;

/**
 * Avant chaque page et chaque appel relayé :
 *  1. renouvelle le jeton d'accès s'il manque ou expire bientôt (POST /api/auth/refresh), une
 *     seule fois à la fois pour une même session (renouvellement-unique.ts) ;
 *  2. renvoie vers /connexion un visiteur qui ouvre un espace privé.
 */
export async function proxy(requete: NextRequest) {
  let acces = lireAcces(requete.cookies);
  const renouvellement = requete.cookies.get(COOKIE_RENOUVELLEMENT)?.value;
  const aPoser: { nom: string; valeur: string; maxAge: number }[] = [];
  const aEffacer: string[] = [];
  let relire = false;

  const chemin = requete.nextUrl.pathname;
  const chargementPage = estChargementPage(requete.headers);
  if (doitRenouveler(acces, renouvellement, chargementPage) && renouvellement) {
    try {
      const j = await renouvelerUneFois(renouvellement, () => renouvellementKernel(renouvellement, requete.cookies.get(COOKIE_TENANT)?.value), estRefus);
      acces = j.acces;
      const e = ecritureAcces(j.acces, requete.cookies);
      for (const m of e.aPoser) aPoser.push({ ...m, maxAge: j.accesExpireDans });
      aEffacer.push(...e.aEffacer);
      if (j.renouvellement) aPoser.push({ nom: COOKIE_RENOUVELLEMENT, valeur: j.renouvellement, maxAge: j.renouvellementExpireDans });
    } catch (e) {
      // Jeton d'accès encore valable (renouvellement anticipé) : on le garde, rien n'est fermé.
      if (!acces || (expirationJeton(acces) ?? 0) <= 0) {
        acces = undefined;
        if (e instanceof RenouvellementRefuse && chargementPage) {
          // Les cookies de cette requête peuvent être plus vieux que ceux du navigateur : un autre
          // onglet a pu renouveler entre-temps. On recharge donc une fois la page, qui repart avec
          // les cookies à jour. Si elle présente encore le jeton refusé (deja), la session est
          // vraiment terminée et ses cookies sont effacés.
          if (e.deja) aEffacer.push(...cookiesSession(requete.cookies));
          else relire = requete.method === "GET" || requete.method === "HEAD";
        }
        // Kernel injoignable, ou requête parallèle : on ne ferme pas la session.
      }
    }
  }

  let reponse: NextResponse;
  if (relire) {
    reponse = NextResponse.redirect(requete.nextUrl, 307);
    reponse.headers.set("cache-control", "no-store");
  } else if (estEspacePrive(chemin) && !acces) {
    const url = new URL("/connexion", requete.url);
    url.searchParams.set("suite", chemin + requete.nextUrl.search);
    reponse = NextResponse.redirect(url);
  } else {
    // La page rendue juste après doit voir le NOUVEAU jeton : on réécrit aussi la requête.
    for (const nom of aEffacer) requete.cookies.delete(nom);
    for (const c of aPoser) requete.cookies.set(c.nom, c.valeur);
    reponse = NextResponse.next({ request: { headers: requete.headers } });
  }
  for (const nom of aEffacer) reponse.cookies.delete(nom);
  for (const c of aPoser) reponse.cookies.set(c.nom, c.valeur, optionsCookie(c.maxAge));
  return reponse;
}

export const config = {
  // Tout sauf les ressources statiques.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|txt|xml)$).*)"]
};
