import { expect, test } from "@playwright/test";
import { avecFauxServices, journal, seConnecter } from "./outils";

/**
 * CU18 : l'étudiant consulte ses classes et leurs ressources publiées (contrat campus.yaml).
 * Parcours du jalon : « ressource consultée par un étudiant ; un étudiant d'une autre institution
 * est refusé ».
 */
avecFauxServices();

const INSTITUTION_ISL = "11111111-aaaa-4aaa-8aaa-000000000001";

async function etudiant(page: import("@playwright/test").Page) {
  await page.goto("/connexion");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
}

test("accueil du campus : les classes actives de l'étudiant", async ({ page }) => {
  await etudiant(page);
  const panneau = page.getByRole("region", { name: "Mes classes" });
  await expect(panneau.getByRole("link", { name: "Réseaux IP" })).toBeVisible();
  await expect(panneau.getByText("Algorithmique")).toHaveCount(0); // archivée : pas sur l'accueil
});

test("mes classes : actives en cartes, archivées en consultation seule", async ({ page }) => {
  await etudiant(page);
  await page.getByRole("navigation", { name: "Navigation du campus" }).first().getByRole("link", { name: "Mes classes" }).click();
  await expect(page).toHaveURL("/campus/classes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mes classes");
  await expect(page.getByRole("link", { name: "Réseaux IP" })).toBeVisible();
  const archivees = page.getByRole("region", { name: "Classes archivées" });
  await expect(archivees).toContainText("Algorithmique");
  await expect(archivees).toContainText("consultation seule");
  // Classe où l'étudiant n'est pas membre, ou d'une autre institution : jamais listée.
  await expect(page.getByText("Compilation")).toHaveCount(0);
  await expect(page.getByText("Électronique")).toHaveCount(0);
});

test("ressources d'une classe : publiées seulement, les plus récentes d'abord, institution transmise", async ({ page }) => {
  await etudiant(page);
  await page.goto("/campus/classes");
  await page.getByRole("link", { name: "Réseaux IP" }).click();
  await expect(page).toHaveURL("/campus/classes/c-reseaux");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Réseaux IP");
  const ressources = page.getByRole("article");
  await expect(ressources).toHaveCount(2);
  await expect(ressources.nth(0)).toContainText("TD 3 : sous-réseaux");
  await expect(ressources.nth(0)).toContainText("version 2");
  await expect(ressources.nth(0)).toContainText("À faire avant le 20 décembre 2026");
  await expect(ressources.nth(1)).toContainText("Adressage IPv4");
  await expect(page.getByText("Brouillon du formateur")).toHaveCount(0);
  const appels = (await journal()).journal.filter(e => e.service === "api" && String(e.chemin).startsWith("/api/campus/classes/c-reseaux"));
  expect(appels.length).toBeGreaterThan(0);
  for (const a of appels) expect(a).toMatchObject({ jeton: true, institution: INSTITUTION_ISL });
});

test("étudiant retiré de la classe : refus expliqué (CU18, 2a)", async ({ page }) => {
  await etudiant(page);
  await page.goto("/campus/classes/c-retire");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vous ne faites plus partie de cette classe");
  await expect(page.getByRole("article")).toHaveCount(0);
});

test("classe d'une autre institution : introuvable, comme une classe qui n'existe pas (RNF-06)", async ({ page }) => {
  await etudiant(page);
  const reponse = await page.goto("/campus/classes/c-ensp");
  expect(reponse?.status()).toBe(404);
  await expect(page.getByText("Électronique")).toHaveCount(0);
});

test("aucune classe : état vide qui explique la suite", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "multi@exemple.cm");
  await page.getByRole("button", { name: "Entrer" }).first().click();
  await expect(page).toHaveURL(/\/campus/); // le choix du campus est enregistré
  await page.goto("/campus/classes");
  await expect(page.getByText("Aucune classe pour l'instant")).toBeVisible();
});

test("interface en anglais : dates et libellés traduits", async ({ page, context }) => {
  await etudiant(page); // connexion en français, puis passage en anglais
  await context.addCookies([{ name: "te-langue", value: "en", url: "http://localhost:3107" }]);
  await page.goto("/campus/classes/c-reseaux");
  await expect(page.getByRole("article").first()).toContainText("Due before 20 December 2026");
  await expect(page.getByRole("article").first()).toContainText("Tutorial");
});
