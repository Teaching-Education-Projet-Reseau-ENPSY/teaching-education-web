import { expect, test } from "@playwright/test";
import { avecFauxServices, journal, message, seConnecter } from "./outils";

/**
 * Programmes de l'institution (ProgrammeService, InscriptionService) : construits en brouillon,
 * publiés (figés), puis les étudiants y sont inscrits. Parcours du jalon : programme publié,
 * étudiant inscrit, classe rattachée, étudiant affecté à la classe.
 */
avecFauxServices();

async function administrateur(page: import("@playwright/test").Page) {
  await page.goto("/connexion");
  await seConnecter(page, "admin@exemple.cm");
  await expect(page).toHaveURL("/institution");
}

test("programmes : depuis la navigation, brouillons compris, avec leur état", async ({ page }) => {
  await administrateur(page);
  await page.getByRole("navigation", { name: "Navigation du campus" }).first().getByRole("link", { name: "Programmes" }).click();
  await expect(page).toHaveURL("/institution/programmes");
  await expect(page.getByRole("listitem").filter({ hasText: "Licence Réseaux" })).toContainText("Publié");
  await expect(page.getByRole("listitem").filter({ hasText: "Master Sécurité" })).toContainText("Brouillon");
});

test("construire un programme : création, UE, matière, puis publication qui le fige", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/programmes");
  await page.getByLabel("Intitulé").fill("Licence Informatique");
  await page.getByLabel("Année").fill("2026-2027");
  await page.getByRole("button", { name: "Créer le programme" }).click();
  await expect(page).toHaveURL(/\/institution\/programmes\/44444444-/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Licence Informatique");
  await expect(page.getByText("Aucune UE pour l'instant")).toBeVisible();

  await page.getByLabel("Code").fill("INF101");
  await page.getByLabel("Intitulé de l'UE").fill("Programmation");
  await page.getByLabel("Crédits").fill("6");
  await page.getByRole("button", { name: "Ajouter l'UE" }).click();
  await expect(message(page)).toContainText("L'UE INF101 est ajoutée.");
  const ue = page.getByRole("article", { name: "INF101 Programmation" });
  await expect(ue).toContainText("6 crédits");
  await expect(page.getByText("6 crédits au total")).toBeVisible();

  const formMatiere = page.getByRole("form", { name: "Ajouter une matière à INF101" });
  await formMatiere.getByLabel("Matière").fill("Algorithmique");
  await formMatiere.getByLabel("Coefficient").fill("1,5");
  await formMatiere.getByLabel("Formateur (facultatif)").fill("u-formateur");
  await formMatiere.getByRole("button", { name: "Ajouter la matière" }).click();
  await expect(ue).toContainText("Algorithmique, coefficient 1,5, formateur u-formateur");

  await page.getByRole("button", { name: "Publier le programme" }).click();
  await expect(page.getByText("Publier ce programme ? Ses UE et matières ne pourront plus être modifiées.")).toBeVisible();
  await page.getByRole("button", { name: "Confirmer la publication" }).click();
  await expect(page.getByText("Programme publié : sa structure est figée.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ajouter l'UE" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ajouter la matière" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Inscrire" })).toBeVisible();
});

test("refus dits en clair : saisie invalide, formateur sans le rôle", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/programmes/33333333-cccc-4ccc-8ccc-000000000002"); // Master Sécurité, brouillon
  await page.getByLabel("Code").fill("SEC101");
  await page.getByLabel("Intitulé de l'UE").fill("Cryptographie");
  await page.getByLabel("Crédits").fill("0");
  await page.getByRole("button", { name: "Ajouter l'UE" }).click();
  await expect(message(page)).toContainText("Les crédits sont un nombre entier, au moins 1.");
  await expect(page.getByLabel("Code")).toHaveValue("SEC101"); // saisie gardée
  await page.getByLabel("Crédits").fill("5");
  await page.getByRole("button", { name: "Ajouter l'UE" }).click();
  const formMatiere = page.getByRole("form", { name: "Ajouter une matière à SEC101" });
  await formMatiere.getByLabel("Matière").fill("Chiffrement");
  await formMatiere.getByLabel("Coefficient").fill("2");
  await formMatiere.getByLabel("Formateur (facultatif)").fill("u-campus"); // étudiant, pas formateur
  await formMatiere.getByRole("button", { name: "Ajouter la matière" }).click();
  await expect(formMatiere.getByRole("alert")).toContainText("Le formateur doit être membre de l'institution avec le rôle de formateur.");
});

test("inscriptions : inscrire, refus, suspendre, réactiver, annuler (définitif)", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/programmes/33333333-cccc-4ccc-8ccc-000000000001"); // Licence Réseaux, publiée
  await expect(page.getByRole("listitem", { name: "u-hom-isl" })).toContainText("Active");

  const inscrire = async (id: string) => {
    await page.getByLabel("Identifiant de l'étudiant").fill(id);
    await page.getByRole("button", { name: "Inscrire" }).click();
  };
  await inscrire("u-formateur");
  await expect(message(page)).toContainText("Cet utilisateur n'a pas le rôle d'étudiant dans l'institution.");
  await inscrire("u-hom-isl");
  await expect(message(page)).toContainText("Cet étudiant est déjà inscrit à ce programme.");
  await inscrire("u-campus");
  await expect(message(page)).toContainText("u-campus est inscrit au programme.");

  const ligne = page.getByRole("listitem", { name: "u-campus" });
  await expect(ligne).toContainText("Active");
  await ligne.getByRole("button", { name: "Suspendre" }).click();
  await expect(ligne).toContainText("Suspendue");
  await ligne.getByRole("button", { name: "Réactiver" }).click();
  await expect(ligne).toContainText("Active");
  await ligne.getByRole("button", { name: "Annuler l'inscription" }).click();
  await ligne.getByRole("button", { name: "Confirmer l'annulation" }).click();
  await expect(ligne).toContainText("Annulée");
  await expect(ligne.getByRole("button")).toHaveCount(0); // plus aucune action
});

test("parcours du jalon : classe rattachée au programme, seul un étudiant inscrit y entre", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/classes");
  await page.getByLabel("Nom de la classe").fill("L1 Réseaux A");
  await page.getByLabel("Année académique").fill("2026-2027");
  await page.getByLabel("Programme (facultatif)").selectOption({ label: "Licence Réseaux (2026-2027)" });
  await page.getByRole("button", { name: "Créer la classe" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("L1 Réseaux A");
  const classe = page.url();

  await page.getByLabel("Identifiant de l'utilisateur").fill("u-campus");
  await page.getByLabel("Rôle dans la classe").selectOption("ETUDIANT");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(message(page)).toContainText("Cet étudiant n'est pas inscrit au programme de la classe");

  await page.goto("/institution/programmes/33333333-cccc-4ccc-8ccc-000000000001");
  await page.getByLabel("Identifiant de l'étudiant").fill("u-campus");
  await page.getByRole("button", { name: "Inscrire" }).click();
  await expect(message(page)).toContainText("u-campus est inscrit au programme.");

  await page.goto(classe);
  await page.getByLabel("Identifiant de l'utilisateur").fill("u-campus");
  await page.getByLabel("Rôle dans la classe").selectOption("ETUDIANT");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await expect(page.getByRole("listitem", { name: "u-campus, Étudiant" })).toBeVisible();
});

test("autre institution : introuvable ; sans le rôle d'administrateur : refus", async ({ page }) => {
  await administrateur(page);
  expect((await page.goto("/institution/programmes/00000000-0000-4000-8000-000000000000"))?.status()).toBe(404);
  await page.context().clearCookies();
  await page.goto("/connexion");
  await seConnecter(page, "formateur@exemple.cm");
  await page.goto("/institution/programmes");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Seul un administrateur de l'institution peut faire cette opération.");
  await expect(page.getByRole("button", { name: "Créer le programme" })).toHaveCount(0);
});

test("nouvelle version d'un programme publié : copie en brouillon de ses UE et matières", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/programmes/33333333-cccc-4ccc-8ccc-000000000001");
  const formulaire = page.getByRole("form", { name: "Préparer la version 2" });
  await expect(formulaire.getByLabel("Intitulé")).toHaveValue("Licence Réseaux");
  await formulaire.getByLabel("Année").fill("2027-2028");
  await formulaire.getByRole("button", { name: "Créer la nouvelle version" }).click();

  await expect(page).toHaveURL(/\/institution\/programmes\/44444444-/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Licence Réseaux");
  await expect(page.getByText("Année 2027-2028, version 2")).toBeVisible();
  await expect(page.getByText("Brouillon", { exact: true })).toBeVisible();
  const ue = page.getByRole("article", { name: "RES101 Fondamentaux des réseaux" });
  await expect(ue).toContainText("Adressage IP");
  await expect(ue.getByRole("button", { name: "Ajouter la matière" })).toBeVisible();

  // Seule l'année changée est envoyée ; l'intitulé identique est repris par l'API.
  const appel = (await journal()).journal.find(e => e.service === "api" && e.chemin.endsWith("/nouvelle-version"));
  expect(appel?.corps).toEqual({ annee: "2027-2028" });

  await page.goto("/institution/programmes");
  await expect(page.getByRole("listitem").filter({ hasText: "version 2" })).toContainText("Brouillon");
  await expect(page.getByRole("listitem").filter({ hasText: "Année 2026-2027, version 1" }).filter({ hasText: "Licence Réseaux" })).toContainText("Publié");
});

test("nouvelle version : refusée si elle existe déjà, absente d'un brouillon", async ({ page }) => {
  await administrateur(page);
  await page.goto("/institution/programmes/33333333-cccc-4ccc-8ccc-000000000001");
  await page.getByRole("button", { name: "Créer la nouvelle version" }).click();
  await expect(page).toHaveURL(/\/institution\/programmes\/44444444-/);

  await page.goto("/institution/programmes/33333333-cccc-4ccc-8ccc-000000000001");
  await page.getByRole("button", { name: "Créer la nouvelle version" }).click();
  await expect(message(page)).toHaveText("Cette version du programme existe déjà : ouvrez-la depuis la liste des programmes.");

  await page.goto("/institution/programmes/33333333-cccc-4ccc-8ccc-000000000002");
  await expect(page.getByRole("button", { name: "Créer la nouvelle version" })).toHaveCount(0);
});
