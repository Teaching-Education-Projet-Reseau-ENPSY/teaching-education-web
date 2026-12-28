import { expect, test } from "@playwright/test";
import { avecFauxServices, journal, message, pannes, seConnecter } from "./outils";

/**
 * Administrateur de l'institution (contrat campus.yaml, ClasseVirtuelleService) : il crée les
 * classes, y affecte formateurs et étudiants, les archive. Les refus de l'API sont dits en clair.
 */
avecFauxServices();

async function administrateur(page: import("@playwright/test").Page) {
  await page.goto("/connexion");
  await seConnecter(page, "admin@exemple.cm");
  await expect(page).toHaveURL("/institution");
}

test("classes de l'institution : toutes, depuis la navigation de l'administrateur", async ({ page }) => {
  await administrateur(page);
  await page.getByRole("navigation", { name: "Navigation du campus" }).first().getByRole("link", { name: "Classes" }).click();
  await expect(page).toHaveURL("/institution/classes");
  await expect(page.getByRole("link", { name: "Réseaux IP" })).toHaveAttribute("href", "/institution/classes/c-reseaux");
  await expect(page.getByRole("link", { name: "Compilation" })).toBeVisible(); // même sans membre
  await expect(page.getByText("Électronique")).toHaveCount(0); // autre institution
  // Seuls les programmes publiés sont proposés.
  await expect(page.getByLabel("Programme (facultatif)").locator("option")).toHaveText(["Aucun programme", "Licence Réseaux (2026-2027)"]);
});

test("créer une classe rattachée à un programme : la nouvelle classe s'ouvre", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/classes");
  await page.getByLabel("Nom de la classe").fill("L3 Réseaux, groupe B");
  await page.getByLabel("Année académique").fill("2026-2027");
  await page.getByLabel("Programme (facultatif)").selectOption({ label: "Licence Réseaux (2026-2027)" });
  await page.getByRole("button", { name: "Créer la classe" }).click();
  await expect(page).toHaveURL(/\/institution\/classes\/c-/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("L3 Réseaux, groupe B");
  await expect(page.getByText("Programme : Licence Réseaux")).toBeVisible();
  await expect(page.getByText("Aucun membre pour l'instant")).toBeVisible();
  const envoi = (await journal()).journal.filter(e => e.service === "api" && e.chemin === "/api/campus/classes" && e.institution);
  expect(envoi.length).toBeGreaterThan(0);
});

test("formulaire incomplet : rien n'est envoyé, la saisie reste", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/classes");
  await page.getByLabel("Nom de la classe").fill("Sans année");
  await page.getByRole("button", { name: "Créer la classe" }).click();
  await expect(message(page)).toContainText("Indiquez l'année académique");
  await expect(page.getByLabel("Nom de la classe")).toHaveValue("Sans année");
  await expect(page).toHaveURL("/institution/classes");
});

test("affecter un formateur et un étudiant, puis retirer l'étudiant", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/classes/c-retire");
  await page.getByLabel("Identifiant de l'utilisateur").fill("u-formateur");
  await page.getByLabel("Rôle dans la classe").selectOption("FORMATEUR");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(message(page)).toContainText("u-formateur est ajouté à la classe.");
  await expect(page.getByLabel("Identifiant de l'utilisateur")).toHaveValue("");
  await expect(page.getByRole("listitem", { name: "u-formateur, Formateur" })).toBeVisible();

  await page.getByLabel("Identifiant de l'utilisateur").fill("u-campus");
  await page.getByLabel("Rôle dans la classe").selectOption("ETUDIANT");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  const etudiant = page.getByRole("listitem", { name: "u-campus, Étudiant" });
  await expect(etudiant).toBeVisible();

  await etudiant.getByRole("button", { name: "Retirer" }).click();
  await expect(etudiant).toContainText("Retirer u-campus de la classe ?");
  await etudiant.getByRole("button", { name: "Confirmer le retrait" }).click();
  await expect(page.getByRole("listitem", { name: "u-campus, Étudiant" })).toHaveCount(0);
  await expect(page.getByRole("listitem", { name: "u-formateur, Formateur" })).toBeVisible();
});

test("refus de l'API dits en clair : hors institution, mauvais rôle, déjà membre", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/classes/c-reseaux");
  const ajouter = async (id: string, role: string) => {
    await page.getByLabel("Identifiant de l'utilisateur").fill(id);
    await page.getByLabel("Rôle dans la classe").selectOption(role);
    await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  };
  await ajouter("u-hom-ensp", "ETUDIANT");
  await expect(message(page)).toContainText("Cet utilisateur n'appartient pas à l'institution.");
  await expect(page.getByLabel("Identifiant de l'utilisateur")).toHaveValue("u-hom-ensp"); // saisie gardée
  await ajouter("u-campus", "FORMATEUR");
  await expect(message(page)).toContainText("Cet utilisateur n'a pas ce rôle dans l'institution");
  await ajouter("u-campus", "ETUDIANT");
  await expect(message(page)).toContainText("Cet utilisateur a déjà ce rôle dans la classe.");
});

test("archiver une classe : confirmation, puis consultation seule", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/classes/c-reseaux");
  await page.getByRole("button", { name: "Archiver la classe" }).click();
  await page.getByRole("button", { name: "Annuler" }).click();
  await page.getByRole("button", { name: "Archiver la classe" }).click();
  await expect(page.getByText("Archiver cette classe ? Elle passera en consultation seule")).toBeVisible();
  await page.getByRole("button", { name: "Confirmer l'archivage" }).click();
  await expect(page.getByText("Classe archivée : consultation seule, plus aucun membre")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ajouter", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Retirer" })).toHaveCount(0);
  await page.goto("/institution/classes");
  await expect(page.getByRole("region", { name: "Classes archivées" }).getByRole("link", { name: "Réseaux IP" })).toBeVisible();
});

test("autre institution : introuvable ; sans le rôle d'administrateur : refus", async ({ page }) => {
  await administrateur(page);
  expect((await page.goto("/institution/classes/c-ensp"))?.status()).toBe(404);

  await page.context().clearCookies();
  await page.goto("/connexion");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  await page.goto("/institution/classes/c-reseaux");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Seul un administrateur de l'institution peut faire cette opération.");
  await expect(page.getByRole("button", { name: "Ajouter", exact: true })).toHaveCount(0);
  await page.goto("/institution/classes");
  await expect(page.getByRole("button", { name: "Créer la classe" })).toHaveCount(0);
});

test("API du campus indisponible : les listes disent qu'elles n'ont pas pu être chargées, sans page d'erreur", async ({ page }) => {
  await administrateur(page);
  await pannes(["/api/campus/classes", "/api/campus/programmes"]);
  await page.goto("/institution/classes");
  await expect(page.getByText("La liste n'a pas pu être chargée")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.goto("/institution/programmes");
  await expect(page.getByText("La liste n'a pas pu être chargée")).toBeVisible();
  await expect(page.getByRole("button", { name: /Créer/ }).first()).toBeVisible();
});
