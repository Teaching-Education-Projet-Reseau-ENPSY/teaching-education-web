/**
 * Cookies de session. Tous httpOnly : le JavaScript du navigateur ne lit jamais les jetons
 * (RNF-07). Ils sont posés par la route /auth/callback (retour de YowAuth) et renouvelés par
 * proxy.ts.
 */
/**
 * Jeton d'accès, découpé en morceaux te_acces.0, te_acces.1… : le jeton du Kernel dépasse 8 Ko
 * (il liste toutes les permissions) et un navigateur refuse tout cookie de plus de 4 Ko. Lire et
 * écrire uniquement par lireAcces et ecritureAcces. te_acces seul est l'ancien format, encore lu.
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

/** Cookies d'une session ouverte, effacés ensemble à la déconnexion (avec les morceaux, voir cookiesSession). */
export const COOKIES_SESSION = [COOKIE_ACCES, COOKIE_RENOUVELLEMENT, COOKIE_INSTITUTION, COOKIE_TENANT] as const;

/** Taille d'un morceau : nom, valeur et attributs restent sous la limite de 4 096 octets. */
export const TAILLE_MORCEAU = 3500;
/** Au-delà (plus de 35 Ko), le jeton est refusé : aucun en-tête ne le porterait jusqu'à l'API. */
export const MORCEAUX_MAX = 10;

const MORCEAU = /^te_acces\.(\d+)$/;
const nomMorceau = (i: number) => `${COOKIE_ACCES}.${i}`;

/** Ce qu'on lit des cookies : magasin de next/headers, request.cookies ou response.cookies. */
export type LecteurCookies = { get(nom: string): { value: string } | undefined; getAll(): { name: string; value: string }[] };

/** Jeton d'accès recollé, ou undefined si un morceau manque (session à renouveler). */
export function lireAcces(c: LecteurCookies): string | undefined {
  const premier = c.get(nomMorceau(0))?.value;
  if (premier === undefined) return c.get(COOKIE_ACCES)?.value || undefined;
  const morceaux = [premier];
  for (let i = 1; i < MORCEAUX_MAX; i++) {
    const m = c.get(nomMorceau(i))?.value;
    if (m === undefined) break;
    morceaux.push(m);
  }
  // Le dernier morceau est le seul à pouvoir être plus court : sinon il en manque un.
  const jeton = morceaux.join("");
  return morceaux.slice(0, -1).every(m => m.length === TAILLE_MORCEAU) && jeton ? jeton : undefined;
}

/** Morceaux à poser pour ce jeton, et cookies d'accès en trop à effacer (ancien format, morceaux d'un jeton plus long). */
export function ecritureAcces(jeton: string, existants: LecteurCookies): { aPoser: { nom: string; valeur: string }[]; aEffacer: string[] } {
  const aPoser: { nom: string; valeur: string }[] = [];
  for (let i = 0; i * TAILLE_MORCEAU < jeton.length; i++) aPoser.push({ nom: nomMorceau(i), valeur: jeton.slice(i * TAILLE_MORCEAU, (i + 1) * TAILLE_MORCEAU) });
  if (aPoser.length > MORCEAUX_MAX) throw new Error(`Jeton d'accès trop long (${jeton.length} caractères).`);
  const poses = new Set(aPoser.map(m => m.nom));
  const aEffacer = cookiesAcces(existants).filter(n => !poses.has(n));
  return { aPoser, aEffacer };
}

/** Cookies qu'on écrit : response.cookies ou magasin de next/headers dans une Server Action. */
export type EcrivainCookies = { set(nom: string, valeur: string, options: ReturnType<typeof optionsCookie>): unknown; delete(nom: string): unknown };

/** Pose le jeton d'accès en morceaux et efface les morceaux qui ne servent plus. */
export function poserAcces(cible: EcrivainCookies, jeton: string, maxAgeSecondes: number, existants: LecteurCookies) {
  const { aPoser, aEffacer } = ecritureAcces(jeton, existants);
  for (const nom of aEffacer) cible.delete(nom);
  for (const m of aPoser) cible.set(m.nom, m.valeur, optionsCookie(maxAgeSecondes));
}

/** Noms des cookies d'accès présents : ancien format et morceaux. */
function cookiesAcces(c: LecteurCookies): string[] {
  return c.getAll().map(x => x.name).filter(n => n === COOKIE_ACCES || MORCEAU.test(n));
}

/** Tous les cookies de session présents, morceaux compris : ceux à effacer à la déconnexion. */
export function cookiesSession(c: LecteurCookies): string[] {
  return [...new Set([...COOKIES_SESSION, ...cookiesAcces(c)])];
}

export const optionsCookie = (maxAgeSecondes: number) => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: Math.max(0, Math.floor(maxAgeSecondes))
});

/** Le jeton d'accès est renouvelé quand il lui reste moins que cette marge. */
export const MARGE_RENOUVELLEMENT_S = 60;
