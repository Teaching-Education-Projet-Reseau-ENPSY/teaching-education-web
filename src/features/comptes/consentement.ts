import { cookies } from "next/headers";
import { COOKIE_CONSENTEMENT_INSCRIPTION } from "@/session/cookies";
import { consentir, lireCompte } from "./api-comptes";
import { accordInscriptionValable } from "./regles";

/**
 * Après la connexion d'un compte public : le consentement à la politique en vigueur est-il
 * enregistré ? Sinon, on enregistre l'accord donné à l'inscription s'il vaut pour cette version ;
 * à défaut, l'utilisateur doit passer par /consentement.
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
  const accordLe = magasin.get(COOKIE_CONSENTEMENT_INSCRIPTION)?.value;
  if (accordInscriptionValable(accordLe, compte.politiqueEnVigueur.enVigueurDepuis)) {
    try {
      await consentir(compte.politiqueEnVigueur.version, jeton);
      magasin.delete(COOKIE_CONSENTEMENT_INSCRIPTION);
      return "ok";
    } catch {
      return "requis";
    }
  }
  return "requis";
}
