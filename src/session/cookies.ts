/**
 * Cookies de session. Tous httpOnly : le JavaScript du navigateur ne lit jamais les jetons
 * (RNF-07). Ils sont posés par la route /auth/callback (retour de YowAuth) et renouvelés par
 * proxy.ts.
 */
export const COOKIE_ACCES = "te_acces";
export const COOKIE_RENOUVELLEMENT = "te_renouvellement";
/** Institution campus choisie : envoyée à notre API dans X-Institution-Id. */
export const COOKIE_INSTITUTION = "te_institution";
/**
 * Tenant Kernel de la session, renvoyé par YowAuth à l'échange du code (tenant_id). Il remplace
 * KERNEL_TENANT_ID pour les appels au Kernel faits au nom de l'utilisateur (guide SSO).
 */
export const COOKIE_TENANT = "te_tenant";

/** Cookies d'une session ouverte, effacés ensemble à la déconnexion. */
export const COOKIES_SESSION = [COOKIE_ACCES, COOKIE_RENOUVELLEMENT, COOKIE_INSTITUTION, COOKIE_TENANT] as const;

export const optionsCookie = (maxAgeSecondes: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: Math.max(0, Math.floor(maxAgeSecondes))
});

/** Le jeton d'accès est renouvelé quand il lui reste moins que cette marge. */
export const MARGE_RENOUVELLEMENT_S = 60;
