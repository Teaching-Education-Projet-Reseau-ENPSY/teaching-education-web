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
