import type { RoleCampus } from "@/session/moi";

/*
 * Règles pures du module comptes, séparées des Server Actions et des routes pour être testées
 * (un fichier "use server" ne peut exporter que des fonctions asynchrones).
 */

/**
 * N'accepte qu'une adresse interne (« /campus/notes »). L'adresse est RÉSOLUE comme le ferait le
 * navigateur, puis son origine est comparée : « //site », « /\\site », « /<tabulation>/site » ou
 * « /%09/site » (le navigateur retire tabulations et retours à la ligne) sont refusés.
 */
export function suiteSure(valeur: unknown): string | null {
  if (typeof valeur !== "string" || !valeur.startsWith("/")) return null;
  try {
    const u = new URL(valeur, "http://local.invalid");
    return u.origin === "http://local.invalid" ? u.pathname + u.search + u.hash : null;
  } catch {
    return null;
  }
}

/** Page d'arrivée d'un compte campus selon ses rôles dans l'institution choisie. */
export function accueilCampus(roles: readonly RoleCampus[]): string {
  if (roles.includes("ETUDIANT")) return "/campus";
  if (roles.includes("FORMATEUR")) return "/campus/formateur";
  return "/institution";
}

/**
 * Suppression du compte (CU02, 3a) : l'utilisateur doit saisir le mot de confirmation. Espaces
 * autour et casse sont tolérés (« supprimer » vaut « SUPPRIMER ») ; rien d'autre.
 */
export function confirmationSuppressionValide(saisie: unknown, attendu: string): boolean {
  return typeof saisie === "string" && saisie.trim().toUpperCase() === attendu;
}

const avecSuite =(chemin: string, suite: string | null) => (suite ? `${chemin}?suite=${encodeURIComponent(suite)}` : chemin);

/**
 * Où envoyer l'utilisateur juste après la connexion. Un compte campus est membre d'au moins une
 * institution (GET /api/moi) ; sinon c'est un compte public, qui doit avoir accepté la politique
 * de confidentialité en vigueur (contrat comptes.yaml).
 *
 * @param institutions appartenances avec au moins un rôle ; null si notre API n'a pas répondu
 * @param consentementRequis vrai si GET /api/comptes/moi le demande (compte public seulement)
 */
export function destinationApresConnexion(
  institutions: readonly { institutionId: string; roles: readonly RoleCampus[] }[] | null,
  consentementRequis: boolean,
  suite: string | null
): { chemin: string; institutionId?: string } {
  const campus = (institutions ?? []).filter(i => i.roles.length > 0);
  if (campus.length > 1) return { chemin: avecSuite("/choix-campus", suite) };
  if (campus.length === 1) return { chemin: suite ?? accueilCampus(campus[0].roles), institutionId: campus[0].institutionId };
  if (consentementRequis) return { chemin: avecSuite("/consentement", suite) };
  return { chemin: suite ?? "/" };
}
