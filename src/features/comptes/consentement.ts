import { cookies } from "next/headers";
import { COOKIE_CONSENTEMENT_INSCRIPTION } from "@/session/cookies";
import { consentir, lireCompte } from "./api-comptes";
import { contenuJeton } from "@/session/jetons";
import { accordInscriptionValable, lireAccordInscription } from "./regles";

/**
 * Après la connexion d'un compte public : le consentement à la politique en vigueur est-il
 * enregistré ? Sinon, on enregistre l'accord donné à l'inscription s'il a été donné par CE compte
 * (même e-mail que le jeton) et pour cette version ; à défaut, l'utilisateur passe par /consentement.
 *
 * Non bloquant tant que le module comptes de l'API n'est pas déployé : si l'API ne répond pas,
 * la connexion continue (« inconnu »).
 */
export async function verifierConsentement(jeton: string): Promise<"ok" | "requis" | "inconnu"> {
  let compte;
  try {
    compte = await lireCompte(jeton);
  } catch {
    return "inconnu";
  }
  if (!compte.consentementRequis) return "ok";
  const magasin = await cookies();
  const accord = lireAccordInscription(magasin.get(COOKIE_CONSENTEMENT_INSCRIPTION)?.value);
  // L'accord du cookie ne sert qu'une fois, et seulement au compte qui l'a donné.
  magasin.delete(COOKIE_CONSENTEMENT_INSCRIPTION);
  const email = contenuJeton(jeton)?.email;
  if (!accordInscriptionValable(accord, typeof email === "string" ? email : null, compte.politiqueEnVigueur.enVigueurDepuis)) return "requis";
  try {
    await consentir(compte.politiqueEnVigueur.version, jeton);
    return "ok";
  } catch {
    return "requis";
  }
}
