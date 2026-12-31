import { expect, test } from "@playwright/test";
import { avecFauxServices, contextes, journal, PORTAIL, seConnecter } from "./outils";

// Changer de campus change aussi l'organisation Kernel de la session (switch-context, guide SSO).
// multi@exemple.cm : formateur à l'ISL (organisation de connexion), administrateur à l'ENSP.
avecFauxServices();

const ENSP = "22222222-bbbb-4bbb-8bbb-000000000002";
const changements = async () => (await journal()).journal.filter(e => e.service === "kernel" && e.chemin === "switch-context");

test("le choix du campus affiche le nom, le code et le badge de chaque institution", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "multi@exemple.cm");
  await expect(page).toHaveURL("/choix-campus");
  await expect(page.getByText("Institut Supérieur de Logistique")).toBeVisible();
  await expect(page.getByText("École Nationale Supérieure Polytechnique")).toBeVisible();
  await expect(page.getByText("ENSP", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Institution vérifiée")).toHaveCount(2);
});

test("autre campus : nouveaux jetons dans l'organisation de ce campus, agence du siège", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "multi@exemple.cm");
  await page.getByRole("button", { name: "Entrer" }).nth(1).click();
  await expect(page).toHaveURL("/institution");
  expect((await changements()).map(e => e.parametres)).toEqual([{ organizationId: "org-ensp", agencyId: "org-ensp-siege" }]);
  // L'ancienne session (organisation de la connexion) est révoquée.
  expect((await journal()).journal.filter(e => e.chemin === "logout").map(e => e.parametres?.refreshToken)).toEqual(["rt-u-multi"]);
  // Les appels suivants à notre API portent le nouveau jeton et l'institution choisie.
  expect(await page.evaluate(async () => (await fetch("/api/te/api/moi")).status)).toBe(200);
  expect((await journal()).journal.filter(e => e.service === "api").at(-1)).toMatchObject({ institution: ENSP, organisation: "org-ensp" });
});

test("campus de l'organisation courante : aucun changement de contexte", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "multi@exemple.cm");
  await page.getByRole("button", { name: "Entrer" }).first().click();
  await expect(page).toHaveURL(/\/campus/);
  expect(await changements()).toEqual([]);
});

test("second facteur exigé : retour sur YowAuth pour choisir l'organisation", async ({ page }) => {
  await contextes({ mfa: ["org-ensp"] });
  await page.goto("/connexion");
  await seConnecter(page, "multi@exemple.cm");
  await expect(page).toHaveURL("/choix-campus");
  const departs = async () => (await journal()).journal.filter(e => e.service === "portail" && e.prompt === "select_account").length;
  const avant = await departs();
  await page.getByRole("button", { name: "Entrer" }).nth(1).click();
  await expect(page).toHaveURL(new RegExp(`^${PORTAIL}/authorize`));
  expect(await departs()).toBe(avant + 1);
  expect((await changements()).map(e => e.parametres?.organizationId)).toEqual(["org-ensp"]);
});

test("organisation non abonnée : le campus reste accessible, sans changement de contexte", async ({ page }) => {
  await contextes({ nonEligibles: ["org-ensp"] });
  await page.goto("/connexion");
  await seConnecter(page, "multi@exemple.cm");
  await page.getByRole("button", { name: "Entrer" }).nth(1).click();
  await expect(page).toHaveURL("/institution");
  expect(await changements()).toEqual([]);
});

test("un seul campus : la session passe dans son organisation dès le retour de YowAuth", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "etudiant-ensp@exemple.cm");
  await expect(page).toHaveURL("/campus");
  expect((await changements()).map(e => e.parametres?.organizationId)).toEqual(["org-ensp"]);
  expect(await page.evaluate(async () => (await fetch("/api/te/api/moi")).status)).toBe(200);
  expect((await journal()).journal.filter(e => e.service === "api").at(-1)).toMatchObject({ institution: ENSP, organisation: "org-ensp" });
});

test("second facteur : au retour de YowAuth, le campus choisi est gardé, sans nouveau choix", async ({ page }) => {
  await contextes({ mfa: ["org-ensp"] });
  await page.goto("/connexion");
  await seConnecter(page, "multi@exemple.cm");
  await page.getByRole("button", { name: "Entrer" }).nth(1).click();
  await expect(page).toHaveURL(new RegExp(`^${PORTAIL}/authorize`));
  await page.getByRole("link", { name: "Continuer : multi@exemple.cm", exact: true }).click();
  await expect(page).toHaveURL("/institution");
  expect(await page.evaluate(async () => (await fetch("/api/te/api/moi")).status)).toBe(200);
  expect((await journal()).journal.filter(e => e.service === "api").at(-1)).toMatchObject({ institution: ENSP });
  // Pas de seconde redirection vers YowAuth (pas de boucle).
  expect((await journal()).journal.filter(e => e.service === "portail")).toHaveLength(2);
});

test("un seul campus et second facteur exigé : YowAuth le demande, puis arrivée sur le campus", async ({ page }) => {
  await contextes({ mfa: ["org-ensp"] });
  await page.goto("/connexion");
  await seConnecter(page, "etudiant-ensp@exemple.cm");
  await expect(page).toHaveURL(new RegExp(`^${PORTAIL}/authorize\\?.*prompt=select_account`));
  await page.getByRole("link", { name: "Continuer : etudiant-ensp@exemple.cm", exact: true }).click();
  await expect(page).toHaveURL("/campus");
  expect((await journal()).journal.filter(e => e.service === "portail")).toHaveLength(2);
});

test("campus pas encore relié à Yowyob : aucun appel au Kernel, la session reste, un bandeau le dit", async ({ page }) => {
  await contextes({ nonRelies: [ENSP] });
  await page.goto("/connexion");
  await seConnecter(page, "multi@exemple.cm");
  await page.getByRole("button", { name: "Entrer" }).nth(1).click();
  await expect(page).toHaveURL("/institution");
  await expect(page.getByRole("status").filter({ hasText: "Ce campus n'est pas encore relié à Yowyob" })).toBeVisible();
  const kernel = (await journal()).journal.filter(e => e.service === "kernel").map(e => e.chemin);
  expect(kernel.filter(c => c.includes("contexts") || c.includes("switch-context"))).toEqual([]);
});

test("campus relié : nom et sigle de l'institution dans la coque, sans bandeau", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  await expect(page.getByText("Institut Supérieur de Logistique").first()).toBeVisible();
  await expect(page.getByText("Espace privé de l'ISL", { exact: false })).toBeVisible();
  await expect(page.getByText("Ce campus n'est pas encore relié à Yowyob")).toHaveCount(0);
});
