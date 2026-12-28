import { lireCompte } from "./api-comptes";

/**
 * Après la connexion d'un compte public : le consentement à la politique en vigueur est-il
 * enregistré (contrat comptes.yaml) ? Le compte est créé sur YowAuth, hors de notre application :
 * l'accord se donne donc toujours sur la page /consentement, à la première connexion.
 *
 * Non bloquant si l'API ne répond pas : la connexion continue (« inconnu »).
 */
export async function verifierConsentement(jeton: string): Promise<"ok" | "requis" | "inconnu"> {
  try {
    return (await lireCompte(jeton)).consentementRequis ? "requis" : "ok";
  } catch {
    return "inconnu";
  }
}
