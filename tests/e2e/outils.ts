import { expect, type Page, test } from "@playwright/test";

const KERNEL = "http://localhost:9101";
type Journal = { journal: { service: string; chemin: string; institution?: string | null; jeton?: boolean }[]; violations: unknown[] };

export async function journal(): Promise<Journal> {
  return (await fetch(`${KERNEL}/_test/journal`)).json();
}
export async function dureeJeton(secondes: number) {
  await fetch(`${KERNEL}/_test/duree-jeton`, { method: "POST", body: JSON.stringify({ secondes }) });
}

/** Avant chaque test : faux services remis à zéro. Après : aucun écart au contrat du Kernel. */
export function avecFauxServices() {
  test.beforeEach(async () => { await fetch(`${KERNEL}/_test/reinitialiser`, { method: "POST" }); });
  test.afterEach(async () => { expect((await journal()).violations, "corps non conformes au contrat du Kernel").toEqual([]); });
}

/** Message d'erreur ou d'état affiché (hors annonceur de route de Next). */
export const message = (page: Page) => page.locator('[role="alert"]:not(#__next-route-announcer__), [role="status"]').filter({ hasText: /\S/ }).first();

/** Connexion par le formulaire. Campus : `codeInstitution` (ISL par défaut). */
export async function seConnecter(page: Page, espace: "public" | "campus", principal: string, motDePasse = "secret", codeInstitution = "ISL") {
  if (espace === "campus") await page.getByRole("tab", { name: "Compte campus" }).click();
  const panneau = page.getByRole("tabpanel");
  if (espace === "campus") await panneau.locator('input[name="codeInstitution"]').fill(codeInstitution);
  await panneau.locator('input[name="principal"]').fill(principal);
  await panneau.locator('input[name="motDePasse"]').fill(motDePasse);
  await panneau.getByRole("button", { name: "Se connecter" }).click();
}

export async function cookies(page: Page) {
  return Object.fromEntries((await page.context().cookies()).map(c => [c.name, c]));
}
