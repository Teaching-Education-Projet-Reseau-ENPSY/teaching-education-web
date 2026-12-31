import { expect, type Page, test } from "@playwright/test";

const KERNEL = "http://localhost:9101";
export const PORTAIL = "http://localhost:9103";
type Entree = { service: string; chemin: string; institution?: string | null; jeton?: boolean; tailleJeton?: number; tenant?: string | null; cleApi?: string | null; prompt?: string | null; parametres?: Record<string, string>; retour?: string | null; corps?: unknown; organisation?: string | null };
type Journal = { journal: Entree[]; violations: unknown[] };

export async function journal(): Promise<Journal> {
  return (await fetch(`${KERNEL}/_test/journal`)).json();
}
/** Ferme (COMPTE_SUPPRIME, COMPTE_SUSPENDU) ou rouvre (null) un compte côté fausse API. */
export async function etatCompte(sub: string, code: "COMPTE_SUPPRIME" | "COMPTE_SUSPENDU" | null) {
  await fetch(`${KERNEL}/_test/etat-compte`, { method: "POST", body: JSON.stringify({ sub, code }) });
}
/** Contexte Kernel simulé : second facteur exigé ou organisation non abonnée à l'application. */
export async function contextes(reglages: { mfa?: string[]; nonEligibles?: string[] }) {
  await fetch(`${KERNEL}/_test/contextes`, { method: "POST", body: JSON.stringify(reglages) });
}
/** Panne simulée de notre API : les lectures (GET) sous ces préfixes répondent 503. */
export async function pannes(prefixes: string[]) {
  await fetch(`${KERNEL}/_test/pannes`, { method: "POST", body: JSON.stringify({ prefixes }) });
}
/** Renouvellement simulé : délai de réponse (ms), taille ajoutée au jeton d'accès, jetons à révoquer. */
export async function renouvellement(reglages: { delai?: number; rembourrage?: number; revoquer?: string[] }) {
  await fetch(`${KERNEL}/_test/renouvellement`, { method: "POST", body: JSON.stringify(reglages) });
}
export async function dureeJeton(secondes: number) {
  await fetch(`${KERNEL}/_test/duree-jeton`, { method: "POST", body: JSON.stringify({ secondes }) });
}

/** Avant chaque test : faux services remis à zéro. Après : aucun écart au contrat ni route interdite. */
export function avecFauxServices() {
  test.beforeEach(async () => { await fetch(`${KERNEL}/_test/reinitialiser`, { method: "POST" }); });
  test.afterEach(async () => { expect((await journal()).violations, "corps non conformes ou routes interdites au web").toEqual([]); });
}

/** Message d'erreur ou d'état affiché (hors annonceur de route de Next). */
export const message = (page: Page) => page.locator('[role="alert"]:not(#__next-route-announcer__), [role="status"]').filter({ hasText: /\S/ }).first();

/**
 * Connexion par YowAuth depuis la page /connexion déjà ouverte : bouton « Se connecter avec
 * Yowyob », puis choix du compte sur le faux portail (libellé, ex. « homonyme@exemple.cm (ENSP) »).
 */
export async function seConnecter(page: Page, compte: string) {
  await page.getByRole("link", { name: "Se connecter avec Yowyob" }).click();
  await expect(page).toHaveURL(new RegExp(`^${PORTAIL}/authorize`));
  await page.getByRole("link", { name: `Continuer : ${compte}`, exact: true }).click();
}

export async function cookies(page: Page) {
  return Object.fromEntries((await page.context().cookies()).map(c => [c.name, c]));
}
