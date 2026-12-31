import { expect, type Page, test } from "@playwright/test";
import { avecFauxServices, journal, seConnecter } from "./outils";

/** Page « Mon profil » : identité (lecture seule) ; la sécurité se gère sur YowAuth. */
avecFauxServices();

async function ouvrirProfil(page: Page, compte = "awa@exemple.cm") {
  await page.goto("/connexion?suite=%2Fcompte");
  await seConnecter(page, compte);
  await expect(page).toHaveURL("/compte");
}

test("sans session : renvoi vers la connexion, puis retour au profil", async ({ page }) => {
  await page.goto("/compte");
  await expect(page).toHaveURL("/connexion?suite=%2Fcompte");
  await seConnecter(page, "awa@exemple.cm");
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

test("adresse non vérifiée : signalée, la vérification se fait sur YowAuth", async ({ page }) => {
  await ouvrirProfil(page);
  await expect(page.getByText("Adresse non vérifiée")).toBeVisible();
  await expect(page.getByRole("button", { name: /vérification/ })).toHaveCount(0);
});

test("sécurité : aucun formulaire de mot de passe, renvoi vers YowAuth", async ({ page }) => {
  await ouvrirProfil(page);
  const securite = page.getByRole("region", { name: "Sécurité" });
  await expect(securite).toContainText("YowAuth");
  await expect(page.locator('input[type="password"]')).toHaveCount(0);
});

test("sécurité : lien vers la page « Mon compte » de Yowyob, dans un nouvel onglet", async ({ page }) => {
  await ouvrirProfil(page);
  const lien = page.getByRole("region", { name: "Sécurité" }).getByRole("link", { name: /Sécurité de mon compte Yowyob/ });
  await expect(lien).toHaveAttribute("href", "http://localhost:9103/compte"); // YOWAUTH_URL des tests + /compte
  await expect(lien).toHaveAttribute("target", "_blank");
  await expect(lien).toHaveAttribute("rel", "noopener noreferrer");
  await expect(lien).toHaveAccessibleName("Sécurité de mon compte Yowyob (s'ouvre dans un nouvel onglet)");
});

test("en anglais : « My Yowyob account security »", async ({ page, context }) => {
  await ouvrirProfil(page);
  await context.addCookies([{ name: "te-langue", value: "en", url: "http://localhost:3107" }]);
  await page.reload();
  await expect(page.getByRole("link", { name: "My Yowyob account security (opens in a new tab)" }).first()).toHaveAttribute("href", "http://localhost:9103/compte");
});

test("compte campus : adresse vérifiée et identifiant affiché", async ({ page }) => {
  await ouvrirProfil(page, "campus@exemple.cm");
  await expect(page.getByText("Adresse vérifiée")).toBeVisible();
  await expect(page.getByRole("region", { name: "Identité" })).toContainText("ISL24-0187");
});

test("menu de compte : lien « Mon profil »", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "awa@exemple.cm");
  await expect(page).toHaveURL("/");
  await page.getByRole("button", { name: /Mon compte/ }).click();
  await page.getByRole("menuitem", { name: "Mon profil" }).click();
  await expect(page).toHaveURL("/compte");
});
