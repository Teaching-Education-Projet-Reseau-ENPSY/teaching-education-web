import { expect, test } from "@playwright/test";
import { avecFauxServices, cookies, journal, seConnecter } from "./outils";

/**
 * Consentement à la politique de confidentialité (CU01 étape 5, RF-CPT-03), selon le contrat
 * comptes.yaml : GET /api/comptes/moi, puis POST /api/comptes/moi/consentements si requis.
 */
avecFauxServices();

const enregistrements = async () => (await journal()).journal.filter(e => e.service === "api" && e.chemin === "/api/comptes/moi/consentements");

test("l'inscription n'envoie plus le consentement au Kernel", async ({ page }) => {
  await page.goto("/inscription");
  for (const [n, v] of Object.entries({ prenom: "Ali", nom: "Bello", email: "nouveau@exemple.cm", motDePasse: "motdepasse1", confirmation: "motdepasse1" })) await page.locator(`input[name="${n}"]`).fill(v);
  await page.locator('input[name="politique"]').check();
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/inscription\/verification/);
  // Le faux Kernel refuse tout champ hors contrat : onboardingData n'est plus envoyé.
  expect((await journal()).journal.some(e => e.chemin === "/api/auth/sign-up")).toBe(true);
  expect((await cookies(page)).te_consentement_inscription?.httpOnly).toBe(true);
});

test("accord donné à l'inscription : enregistré automatiquement à la première connexion", async ({ page }) => {
  await page.goto("/inscription");
  for (const [n, v] of Object.entries({ prenom: "Ali", nom: "Bello", email: "nouveau@exemple.cm", motDePasse: "motdepasse1", confirmation: "motdepasse1" })) await page.locator(`input[name="${n}"]`).fill(v);
  await page.locator('input[name="politique"]').check();
  await page.getByRole("button", { name: "Créer mon compte" }).click();
  await expect(page).toHaveURL(/\/inscription\/verification/);

  await page.goto("/connexion");
  await seConnecter(page, "public", "nouveau@exemple.cm");
  await expect(page).toHaveURL("/");
  expect(await enregistrements()).toHaveLength(1);
  expect(await cookies(page)).not.toHaveProperty("te_consentement_inscription");
});

test("sans accord connu : page de consentement, puis acceptation", async ({ page }) => {
  await page.goto("/connexion?suite=%2Fcompte");
  await seConnecter(page, "public", "nouveau@exemple.cm");
  await expect(page).toHaveURL("/consentement?suite=%2Fcompte");
  await expect(page.getByText("version 2026-12")).toBeVisible();
  await page.getByRole("button", { name: "J'accepte" }).click();
  await expect(page).toHaveURL("/compte");
  expect(await enregistrements()).toHaveLength(1);

  // Connexion suivante : plus de page de consentement.
  await page.context().clearCookies();
  await page.goto("/connexion");
  await seConnecter(page, "public", "nouveau@exemple.cm");
  await expect(page).toHaveURL("/");
});

test("refus : déconnexion, rien n'est enregistré", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "public", "nouveau@exemple.cm");
  await expect(page).toHaveURL("/consentement");
  await page.getByRole("button", { name: "Refuser et me déconnecter" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "Se connecter" }).first()).toBeVisible();
  expect(await enregistrements()).toHaveLength(0);
});

test("compte qui a déjà consenti : aucune étape supplémentaire", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "public", "awa@exemple.cm");
  await expect(page).toHaveURL("/");
  expect(await enregistrements()).toHaveLength(0);
});

test("page de consentement réservée aux utilisateurs connectés", async ({ page }) => {
  await page.goto("/consentement");
  await expect(page).toHaveURL("/connexion?suite=%2Fconsentement");
});
