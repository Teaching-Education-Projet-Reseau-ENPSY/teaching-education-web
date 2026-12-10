import { expect, type Page, test } from "@playwright/test";
import { avecFauxServices, journal, message, seConnecter } from "./outils";

/** Page « Mon profil » : identité (lecture seule), vérification de l'e-mail, mot de passe. */
avecFauxServices();

async function ouvrirProfil(page: Page, principal = "awa@exemple.cm") {
  await page.goto("/connexion?suite=%2Fcompte");
  await seConnecter(page, principal === "campus@exemple.cm" ? "campus" : "public", principal);
  await expect(page).toHaveURL("/compte");
}

test("sans session : renvoi vers la connexion, puis retour au profil", async ({ page }) => {
  await page.goto("/compte");
  await expect(page).toHaveURL("/connexion?suite=%2Fcompte");
  await seConnecter(page, "public", "awa@exemple.cm");
  await expect(page).toHaveURL("/compte");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mon profil");
});

test("identité lue dans le Kernel, côté serveur, avec le jeton de l'utilisateur", async ({ page }) => {
  await ouvrirProfil(page);
  const identite = page.getByRole("region", { name: "Identité" });
  await expect(identite).toContainText("Awa");
  await expect(identite).toContainText("Mbarga");
  await expect(identite).toContainText("awa@exemple.cm");
  expect((await journal()).journal.some(e => e.service === "kernel" && e.chemin === "/api/users/me")).toBe(true);
});

test("adresse non vérifiée : envoi du lien de vérification", async ({ page }) => {
  await ouvrirProfil(page);
  await expect(page.getByText("Adresse non vérifiée")).toBeVisible();
  await page.getByRole("button", { name: "Envoyer le lien de vérification" }).click();
  await expect(message(page)).toHaveText(/Lien envoyé/);
  expect((await journal()).journal.some(e => e.chemin === "/api/auth/email-verification/request")).toBe(true);
});

test("compte campus : adresse vérifiée et identifiant affiché", async ({ page }) => {
  await ouvrirProfil(page, "campus@exemple.cm");
  await expect(page.getByText("Adresse vérifiée")).toBeVisible();
  await expect(page.getByRole("region", { name: "Identité" })).toContainText("ISL24-0187");
});

test.describe("changer le mot de passe", () => {
  async function changer(page: Page, actuel: string, nouveau: string, confirmation = nouveau) {
    const securite = page.getByRole("region", { name: "Sécurité" });
    await securite.locator('input[name="motDePasseActuel"]').fill(actuel);
    await securite.locator('input[name="motDePasse"]').fill(nouveau);
    await securite.locator('input[name="confirmation"]').fill(confirmation);
    await securite.getByRole("button", { name: "Changer le mot de passe" }).click();
  }
  test.beforeEach(async ({ page }) => { await ouvrirProfil(page); });

  test("contrôles avant envoi", async ({ page }) => {
    await changer(page, "secret", "court");
    await expect(message(page)).toHaveText(/au moins 8 caractères/);
    await changer(page, "secret", "nouveau123", "autre12345");
    await expect(message(page)).toHaveText(/ne sont pas identiques/);
    await changer(page, "secret123", "secret123");
    await expect(message(page)).toHaveText(/différent de l'actuel/);
  });
  test("mot de passe actuel incorrect", async ({ page }) => {
    await changer(page, "faux", "nouveau123");
    await expect(message(page)).toHaveText(/actuel est incorrect/);
  });
  test("nouveau mot de passe refusé par le Kernel", async ({ page }) => {
    await changer(page, "secret", "refuse-1234");
    await expect(message(page)).toHaveText(/a été refusé/);
  });
  test("succès : formulaire vidé", async ({ page }) => {
    await changer(page, "secret", "nouveau123");
    await expect(message(page)).toHaveText("Mot de passe changé.");
    await expect(page.locator('input[name="motDePasseActuel"]')).toHaveValue("");
  });
});

test("menu de compte : lien « Mon profil »", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "public", "awa@exemple.cm");
  await expect(page).toHaveURL("/");
  await page.getByRole("button", { name: /Mon compte/ }).click();
  await page.getByRole("menuitem", { name: "Mon profil" }).click();
  await expect(page).toHaveURL("/compte");
});
