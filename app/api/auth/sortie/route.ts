import type { NextRequest } from "next/server";
import { appelApi } from "@/api/serveur";
import { COOKIE_ACCES, COOKIE_RENOUVELLEMENT, COOKIE_TENANT, COOKIES_SESSION } from "@/session/cookies";
import { motifFermeture, motifSur, pageFermeture } from "@/session/fermeture";
import { deconnexionKernel } from "@/session/jetons";
import { Moi } from "@/session/moi";
import { adresseSortie } from "@/session/sso";
import { redirectionLocale } from "@/session/sso-serveur";

export const dynamic = "force-dynamic";

/**
 * Fermeture de session imposée par notre API : compte supprimé (COMPTE_SUPPRIME) ou suspendu
 * (COMPTE_SUSPENDU). appelApi et apiClient redirigent ici, car un composant serveur ne peut pas
 * effacer de cookies.
 *
 * Le motif est REVÉRIFIÉ auprès de l'API avant de fermer quoi que ce soit : un lien forgé
 * (« /api/auth/sortie?motif=compte-supprime ») ne déconnecte pas un compte actif et n'affiche pas
 * un faux message. Ensuite : révocation au Kernel, cookies effacés, sortie de YowAuth, puis la page
 * qui explique la fermeture.
 */
export async function GET(requete: NextRequest) {
  const motif = motifSur(requete.nextUrl.searchParams.get("motif"));
  const acces = requete.cookies.get(COOKIE_ACCES)?.value;
  if (!motif || !acces) return redirectionLocale("/");

  try {
    await appelApi("/api/moi", { schema: Moi, jeton: acces });
    return redirectionLocale("/"); // l'API accepte ce compte : rien à fermer
  } catch (e) {
    if (motifFermeture(e) !== motif) return redirectionLocale("/");
  }

  const renouvellement = requete.cookies.get(COOKIE_RENOUVELLEMENT)?.value;
  if (renouvellement) await deconnexionKernel(acces, renouvellement, requete.cookies.get(COOKIE_TENANT)?.value);
  const reponse = redirectionLocale(adresseSortie(pageFermeture(motif)));
  for (const nom of COOKIES_SESSION) reponse.cookies.delete(nom);
  return reponse;
}
