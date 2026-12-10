import { MARGE_RENOUVELLEMENT_S } from "./cookies";
import { expirationJeton } from "./jetons";

/**
 * Règles du proxy, pures pour être testées.
 *
 * Seul le chargement complet d'une page anticipe le renouvellement. Les requêtes qui partent en
 * parallèle (appels /api/..., navigations et préchargements RSC) ne renouvellent qu'un jeton
 * vraiment expiré, et leur échec ne ferme pas la session : une requête voisine a pu renouveler
 * juste avant avec le même jeton de renouvellement.
 */

/** Next retire les en-têtes RSC avant le proxy ; Sec-Fetch-Dest vaut « document » pour une page. */
export function estChargementPage(entetes: Headers): boolean {
  return entetes.get("sec-fetch-dest") === "document";
}

export function doitRenouveler(acces: string | undefined, renouvellement: string | undefined, chargementPage: boolean): boolean {
  if (!renouvellement) return false;
  if (!acces) return true;
  const reste = expirationJeton(acces);
  return reste !== null && reste < (chargementPage ? MARGE_RENOUVELLEMENT_S : 0);
}

/** Espaces réservés à un utilisateur connecté (les droits fins restent vérifiés par l'API). */
export const ESPACES_PRIVES = ["/campus", "/institution", "/choix-campus", "/compte", "/consentement"];

export function estEspacePrive(chemin: string): boolean {
  return ESPACES_PRIVES.some(e => chemin === e || chemin.startsWith(`${e}/`));
}
