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
  suite: string | null,
  institutionVoulue: string | null = null
): { chemin: string; institutionId?: string } {
  const campus = (institutions ?? []).filter(i => i.roles.length > 0);
  // Campus déjà choisi avant un passage par YowAuth (second facteur) : pas de nouveau choix.
  const voulu = campus.find(i => i.institutionId === institutionVoulue);
  if (voulu) return { chemin: suite ?? accueilCampus(voulu.roles), institutionId: voulu.institutionId };
  if (campus.length > 1) return { chemin: avecSuite("/choix-campus", suite) };
  if (campus.length === 1) return { chemin: suite ?? accueilCampus(campus[0].roles), institutionId: campus[0].institutionId };
  if (consentementRequis) return { chemin: avecSuite("/consentement", suite) };
  return { chemin: suite ?? "/" };
}

// ----- Export des données (CU02, étapes 3-4)

/** Refus du téléchargement d'une archive, affiché sur le profil (/compte?export=…). */
export const REFUS_EXPORT = ["nonPret", "echec", "expire", "introuvable", "indisponible"] as const;
export type RefusExport = (typeof REFUS_EXPORT)[number];

const REFUS_PAR_CODE: Record<string, RefusExport> = {
  EXPORT_NON_PRET: "nonPret",
  EXPORT_ECHEC: "echec",
  EXPORT_EXPIRE: "expire",
  RESSOURCE_INTROUVABLE: "introuvable"
};

/** Code d'erreur de l'API (contrat comptes.yaml) → refus affichable. */
export function refusExport(code: string | undefined, status: number | undefined): RefusExport {
  if (code && REFUS_PAR_CODE[code]) return REFUS_PAR_CODE[code];
  if (status === 404) return "introuvable";
  if (status === 410) return "expire";
  return "indisponible";
}

/** Lit le paramètre ?export= du profil ; toute autre valeur est ignorée. */
export function lireRefusExport(valeur: unknown): RefusExport | null {
  return typeof valeur === "string" && (REFUS_EXPORT as readonly string[]).includes(valeur) ? (valeur as RefusExport) : null;
}

/** Identifiant d'export (UUID) : rien d'autre n'est relayé vers l'API. */
export function identifiantExportValide(valeur: unknown): valeur is string {
  return typeof valeur === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valeur);
}

/**
 * Lien de téléchargement délivré par l'API : accepté seulement s'il pointe vers l'origine de
 * TE_API_URL (même schéma, hôte et port), sans identifiants. L'API construit l'adresse à partir de
 * l'en-tête Host : un Host trafiqué ne doit pas faire télécharger le serveur web ailleurs.
 */
export function lienTelechargementSur(url: string, origineApi: string): URL | null {
  try {
    const u = new URL(url);
    const api = new URL(origineApi);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    return u.origin === api.origin ? u : null;
  } catch {
    return null;
  }
}

/** Taille lisible d'une archive (« 12 Ko », « 1,4 Mo »). */
export function tailleLisible(octets: number, langue: "fr" | "en"): string {
  const unites = langue === "en" ? ["B", "KB", "MB", "GB"] : ["o", "Ko", "Mo", "Go"];
  let valeur = Math.max(0, octets);
  let i = 0;
  while (valeur >= 1024 && i < unites.length - 1) {
    valeur /= 1024;
    i++;
  }
  const format = new Intl.NumberFormat(langue === "en" ? "en-GB" : "fr-FR", { maximumFractionDigits: i === 0 || valeur >= 10 ? 0 : 1 });
  return `${format.format(valeur)} ${unites[i]}`;
}
