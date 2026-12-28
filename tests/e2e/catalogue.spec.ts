import { expect, test } from "@playwright/test";
import { avecFauxServices, journal, seConnecter } from "./outils";

/**
 * Marché minimal : catalogue public (CU26), fiche d'une formation (CU27), aperçu libre
 * (RF-VTE-01), prix du module vente. Sans connexion ; aucune requête publique ne porte de jeton
 * (la fausse API le signale comme écart).
 */
avecFauxServices();

const OHADA = "88888888-0000-4000-8000-000000000001";

test("accueil : formations récentes et catégories, qui mènent au catalogue filtré", async ({ page }) => {
  await page.goto("/");
  const recentes = page.getByRole("region", { name: "Formations récentes" });
  await expect(recentes.getByRole("article")).toHaveCount(6);
  await expect(recentes.getByRole("article").first()).toContainText("Comptabilité OHADA pour les PME");
  await page.getByRole("region", { name: "Par catégorie" }).getByRole("link", { name: /Gestion/ }).click();
  await expect(page).toHaveURL("/catalogue?categorie=Gestion");
  await expect(page.getByRole("status")).toContainText("1 formation");
});

test("recherche par mots-clés, sans accents ni casse, sans jeton envoyé", async ({ page }) => {
  await page.goto("/catalogue");
  await page.getByRole("searchbox", { name: "Rechercher une formation" }).fill("comptabilite");
  await page.getByRole("button", { name: "Rechercher" }).click();
  await expect(page).toHaveURL("/catalogue?q=comptabilite");
  await expect(page.getByRole("status")).toContainText("1 formation, pour « comptabilite »");
  await expect(page.getByRole("article")).toHaveCount(1);
  const publiques = (await journal()).journal.filter(e => e.service === "api" && e.chemin.startsWith("/api/public/"));
  expect(publiques.length).toBeGreaterThan(0);
  expect(publiques.every(e => !e.jeton)).toBe(true);
});

test("filtres dans l'adresse ; la recherche les garde ; effacer les retire", async ({ page }) => {
  await page.goto("/catalogue");
  const filtres = page.getByRole("form", { name: "Filtres" });
  await filtres.getByLabel("Niveau").selectOption("DEBUTANT");
  await filtres.getByLabel("Prix").selectOption("PUBLIC_PAYANT");
  await filtres.getByRole("button", { name: "Appliquer" }).click();
  await expect(page).toHaveURL("/catalogue?niveau=DEBUTANT&diffusion=PUBLIC_PAYANT");
  await expect(page.getByRole("status")).toContainText("1 formation, 2 filtres actifs");

  await page.getByRole("searchbox", { name: "Rechercher une formation" }).fill("ohada");
  await page.getByRole("button", { name: "Rechercher" }).click();
  await expect(page).toHaveURL("/catalogue?q=ohada&niveau=DEBUTANT&diffusion=PUBLIC_PAYANT");

  await page.getByRole("link", { name: "Effacer les filtres" }).click();
  await expect(page).toHaveURL("/catalogue?q=ohada");
});

test("pagination : page suivante puis précédente, filtre conservé", async ({ page }) => {
  await page.goto("/catalogue?categorie=Informatique");
  await expect(page.getByRole("status")).toContainText("13 formations");
  await expect(page.getByRole("article")).toHaveCount(12);
  const pages = page.getByRole("navigation", { name: "Pages de résultats" });
  await expect(pages).toContainText("Page 1 sur 2");
  await pages.getByRole("link", { name: "Page suivante" }).click();
  await expect(page).toHaveURL("/catalogue?categorie=Informatique&page=2");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.getByRole("navigation", { name: "Pages de résultats" }).getByRole("link", { name: "Page précédente" }).click();
  await expect(page).toHaveURL("/catalogue?categorie=Informatique");
});

test("aucun résultat : état vide ; paramètres hors contrat ignorés, jamais envoyés", async ({ page }) => {
  await page.goto("/catalogue?q=zzzz");
  await expect(page.getByText("Aucune formation ne correspond")).toBeVisible();
  await page.getByRole("link", { name: "Élargir la recherche" }).click();
  await expect(page).toHaveURL("/catalogue");
  await page.goto("/catalogue?niveau=EXPERT&diffusion=PRIVE_CAMPUS&page=-3");
  await expect(page.getByRole("status")).toContainText("15 formations"); // filtres invalides ignorés
});

test("fiche : descriptif, plan, prix du module vente, aperçus libres", async ({ page }) => {
  await page.goto("/catalogue?q=ohada");
  await page.getByRole("link", { name: "Comptabilité OHADA pour les PME" }).click();
  await expect(page).toHaveURL(`/formations/${OHADA}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Comptabilité OHADA pour les PME");
  await expect(page.getByText("Gestion · Débutant · Français")).toBeVisible();
  await expect(page.getByText("2 sections, 4 unités")).toBeVisible();
  await expect(page.getByRole("region", { name: "Pour aller plus loin" })).toContainText("Quiz final, Quiz, 10 éléments");
  await expect(page.getByRole("region", { name: "Pour aller plus loin" })).toContainText("Ressources officielles, Lien, facultative");
  await expect(page.getByRole("complementary", { name: "Prix" })).toContainText(/Cours complet\s*15\s000\sFCFA/);
  await expect(page.getByRole("link", { name: /^Voir l'aperçu/ })).toHaveCount(2);
});

test("aperçu libre : texte, lien externe sûr ; unité payante et cours inconnu introuvables", async ({ page }) => {
  await page.goto(`/formations/${OHADA}`);
  await page.getByRole("link", { name: "Voir l'aperçu : Qu'est-ce que le SYSCOHADA ?" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Qu'est-ce que le SYSCOHADA ?");
  await expect(page.getByText("Le Système comptable OHADA s'applique")).toBeVisible();

  await page.goto(`/formations/${OHADA}/apercu/99999999-0000-4000-8000-000000000003`);
  const lien = page.getByRole("link", { name: "Ouvrir le lien" });
  await expect(lien).toHaveAttribute("href", "https://www.ohada.org/");
  await expect(lien).toHaveAttribute("rel", /noopener/);

  expect((await page.goto(`/formations/${OHADA}/apercu/99999999-0000-4000-8000-000000000002`))?.status()).toBe(404);
  expect((await page.goto("/formations/00000000-0000-4000-8000-000000000000"))?.status()).toBe(404);
});

test("formation gratuite, et formation payante pas encore en vente", async ({ page }) => {
  await page.goto("/formations/88888888-0000-4000-8000-000000000002");
  await expect(page.getByRole("complementary", { name: "Prix" })).toContainText("Gratuit");
  await page.goto("/formations/88888888-0000-4000-8000-000000000003");
  await expect(page.getByRole("complementary", { name: "Prix" })).toContainText("Prix bientôt disponible");
});

test("connecté, le catalogue reste public : aucun jeton n'est envoyé", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "awa@exemple.cm");
  await page.goto("/catalogue?q=python");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.goto(`/formations/${OHADA}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // afterEach : la fausse API signale tout jeton reçu sur /api/public/.
});

test("interface en anglais", async ({ page, context }) => {
  await context.addCookies([{ name: "te-langue", value: "en", url: "http://localhost:3107" }]);
  await page.goto("/catalogue?q=python");
  await expect(page.getByRole("status")).toContainText("1 course, for “python”");
  await expect(page.getByRole("article")).toContainText("Free");
  await expect(page.getByRole("article")).toContainText("Informatique · Intermediate · French");
});
