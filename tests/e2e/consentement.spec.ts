import { expect, test } from "@playwright/test";
import { avecFauxServices, journal, seConnecter } from "./outils";

/**
 * Consentement à la politique de confidentialité (CU01 étape 5, RF-CPT-03), selon le contrat
 * comptes.yaml : GET /api/comptes/moi, puis POST /api/comptes/moi/consentements si requis. Le
 * compte est créé sur YowAuth : l'accord se donne sur /consentement à la première connexion.
 */
avecFauxServices();

const enregistrements = async () => (await journal()).journal.filter(e => e.service === "api" && e.chemin === "/api/comptes/moi/consentements");

test("première connexion sans accord : page de consentement, puis retour à la page demandée", async ({ page }) => {
  await page.goto("/connexion?suite=%2Fcompte");
  await seConnecter(page, "nouveau@exemple.cm");
  await expect(page).toHaveURL("/consentement?suite=%2Fcompte");
  await expect(page.getByText("version 2026-12")).toBeVisible();
  await page.getByRole("button", { name: "J'accepte" }).click();
  await expect(page).toHaveURL("/compte");
  expect(await enregistrements()).toHaveLength(1);

  // Connexion suivante : plus de page de consentement.
  await page.context().clearCookies();
  await page.goto("/connexion");
  await seConnecter(page, "nouveau@exemple.cm");
  await expect(page).toHaveURL("/");
});

test("refus : déconnexion (portail compris), rien n'est enregistré", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "nouveau@exemple.cm");
  await expect(page).toHaveURL("/consentement");
  await page.getByRole("button", { name: "Refuser et me déconnecter" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "Se connecter" }).first()).toBeVisible();
  expect(await enregistrements()).toHaveLength(0);
  expect((await journal()).journal.some(e => e.service === "portail" && e.chemin === "/logout")).toBe(true);
});

test("compte qui a déjà consenti : aucune étape supplémentaire", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "awa@exemple.cm");
  await expect(page).toHaveURL("/");
  expect(await enregistrements()).toHaveLength(0);
});

test("compte campus : pas de consentement de compte public demandé", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  expect((await journal()).journal.some(e => e.service === "api" && e.chemin === "/api/comptes/moi")).toBe(false);
});

test("page de consentement réservée aux utilisateurs connectés", async ({ page }) => {
  await page.goto("/consentement");
  await expect(page).toHaveURL("/connexion?suite=%2Fconsentement");
});
