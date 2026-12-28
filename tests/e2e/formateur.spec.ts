import { expect, test } from "@playwright/test";
import { avecFauxServices, journal, message, seConnecter } from "./outils";

/**
 * Formateur affecté à une classe (contrat campus.yaml) : il prépare ses ressources en brouillon,
 * les publie pour ses étudiants, les supprime. Parcours du jalon : « ressource publiée par un
 * formateur, puis consultée par un étudiant ».
 */
avecFauxServices();

async function formateur(page: import("@playwright/test").Page) {
  await page.goto("/connexion");
  await seConnecter(page, "formateur@exemple.cm");
  await expect(page).toHaveURL("/campus/formateur");
}

test("classes enseignées : depuis la navigation du formateur, actives et archivées", async ({ page }) => {
  await formateur(page);
  await page.getByRole("navigation", { name: "Navigation du campus" }).first().getByRole("link", { name: "Classes enseignées" }).click();
  await expect(page).toHaveURL("/campus/formateur/classes");
  await expect(page.getByRole("link", { name: "Réseaux IP" })).toHaveAttribute("href", "/campus/formateur/classes/c-reseaux");
  await expect(page.getByRole("region", { name: "Classes archivées" }).getByRole("link", { name: "Algorithmique" })).toBeVisible();
  await expect(page.getByText("Compilation")).toHaveCount(0); // pas affecté
});

test("le formateur voit aussi ses brouillons, et l'effectif de la classe", async ({ page }) => {
  await formateur(page);
  await page.goto("/campus/formateur/classes/c-reseaux");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Réseaux IP");
  await expect(page.getByText("2 étudiants, 1 formateur")).toBeVisible();
  const brouillon = page.getByRole("article", { name: "Brouillon du formateur" });
  await expect(brouillon).toContainText("Brouillon");
  await expect(brouillon.getByRole("button", { name: "Publier" })).toBeVisible();
  await expect(page.getByRole("article", { name: "Adressage IPv4" }).getByRole("button", { name: "Publier" })).toHaveCount(0);
});

test("ajouter une ressource : brouillon, puis publiée, puis visible par l'étudiant", async ({ page, browser }) => {
  await formateur(page);
  await page.goto("/campus/formateur/classes/c-reseaux");
  await page.getByLabel("Titre").fill("TD 4 : routage statique");
  await page.getByLabel("Type").selectOption("TD");
  await page.getByLabel("Date limite (facultatif)").fill("2027-01-15");
  await page.getByRole("button", { name: "Ajouter en brouillon" }).click();
  await expect(message(page)).toContainText("« TD 4 : routage statique » est ajoutée en brouillon");
  await expect(page.getByLabel("Titre")).toHaveValue(""); // formulaire vidé

  const nouvelle = page.getByRole("article", { name: "TD 4 : routage statique" });
  await expect(nouvelle).toContainText("Brouillon");
  await expect(nouvelle).toContainText("À faire avant le 15 janvier 2027");
  const envoi = (await journal()).journal.filter(e => e.service === "api" && e.chemin === "/api/campus/classes/c-reseaux/ressources");
  expect(envoi).toHaveLength(1);
  expect(envoi[0].institution).toBe("11111111-aaaa-4aaa-8aaa-000000000001"); // X-Institution-Id du campus choisi

  // Pas encore visible par l'étudiant.
  const etudiant = await (await browser.newContext()).newPage();
  await etudiant.goto("/connexion");
  await seConnecter(etudiant, "campus@exemple.cm");
  await etudiant.goto("/campus/classes/c-reseaux");
  await expect(etudiant.getByRole("article", { name: "TD 4 : routage statique" })).toHaveCount(0);

  await nouvelle.getByRole("button", { name: "Publier" }).click();
  await expect(nouvelle).toContainText("Publiée");
  await expect(nouvelle.getByRole("button", { name: "Publier" })).toHaveCount(0);

  await etudiant.reload();
  await expect(etudiant.getByRole("article", { name: "TD 4 : routage statique" })).toContainText("À faire avant le 15 janvier 2027");
});

test("formulaire incomplet : rien n'est envoyé, la saisie reste", async ({ page }) => {
  await formateur(page);
  await page.goto("/campus/formateur/classes/c-reseaux");
  await page.getByLabel("Titre").fill("Sans type");
  await page.getByRole("button", { name: "Ajouter en brouillon" }).click();
  await expect(message(page)).toContainText("Choisissez le type de la ressource.");
  await expect(page.getByLabel("Titre")).toHaveValue("Sans type");
  // Les lectures portent ?page=… : le chemin exact n'est que celui de l'envoi (POST).
  expect((await journal()).journal.filter(e => e.service === "api" && e.chemin === "/api/campus/classes/c-reseaux/ressources")).toHaveLength(0);
});

test("supprimer une ressource : confirmation d'abord, annulation possible", async ({ page }) => {
  await formateur(page);
  await page.goto("/campus/formateur/classes/c-reseaux");
  const ressource = page.getByRole("article", { name: "Adressage IPv4" });
  await ressource.getByRole("button", { name: "Supprimer" }).click();
  await ressource.getByRole("button", { name: "Annuler" }).click();
  await expect(ressource).toBeVisible();

  await ressource.getByRole("button", { name: "Supprimer" }).click();
  await expect(ressource).toContainText("Supprimer « Adressage IPv4 » ? Les étudiants ne la verront plus.");
  await ressource.getByRole("button", { name: "Confirmer la suppression" }).click();
  await expect(page.getByRole("article", { name: "Adressage IPv4" })).toHaveCount(0);
});

test("classe archivée : consultation seule, ni ajout ni publication", async ({ page }) => {
  await formateur(page);
  await page.goto("/campus/formateur/classes/c-archive");
  await expect(page.getByText("Classe archivée : consultation seule")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ajouter en brouillon" })).toHaveCount(0);
});

test("classe où il n'est pas affecté : refus expliqué ; autre institution : introuvable", async ({ page }) => {
  await formateur(page);
  await page.goto("/campus/formateur/classes/c-retire");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vous n'êtes pas affecté à cette classe");
  const reponse = await page.goto("/campus/formateur/classes/c-ensp");
  expect(reponse?.status()).toBe(404);
});

test("un étudiant n'a pas d'espace formateur", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  await expect(page.getByRole("link", { name: "Classes enseignées" })).toHaveCount(0);
});

test("membre de la classe sans le rôle de formateur : refus expliqué, aucun formulaire", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  await page.goto("/campus/formateur/classes/c-reseaux");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Vous n'êtes pas formateur dans cette classe");
  await expect(page.getByRole("button", { name: /Ajouter/ })).toHaveCount(0);
});
