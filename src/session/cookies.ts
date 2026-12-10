/**
 * Cookies de session. Tous httpOnly : le JavaScript du navigateur ne lit jamais les jetons
 * (RNF-07). Ils sont posés par les Server Actions de connexion et renouvelés par src/proxy.ts.
 */
export const COOKIE_ACCES = "te_acces";
export const COOKIE_RENOUVELLEMENT = "te_renouvellement";
/** Institution campus choisie : envoyée à notre API dans X-Institution-Id. */
export const COOKIE_INSTITUTION = "te_institution";

export const optionsCookie = (maxAgeSecondes: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: Math.max(0, Math.floor(maxAgeSecondes))
});

/** Le jeton d'accès est renouvelé quand il lui reste moins que cette marge. */
export const MARGE_RENOUVELLEMENT_S = 60;

/**
 * Accord donné à l'inscription (date ISO). Le compte est créé sans jeton : notre API ne peut pas
 * enregistrer le consentement à ce moment-là. Il l'est à la première connexion (contrat comptes.yaml).
 */
export const COOKIE_CONSENTEMENT_INSCRIPTION = "te_consentement_inscription";
export const DUREE_CONSENTEMENT_INSCRIPTION_S = 30 * 24 * 3600;
