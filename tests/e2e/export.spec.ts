import { readFileSync } from "node:fs";
import { expect, type Page, test } from "@playwright/test";
import { avecFauxServices, journal, seConnecter } from "./outils";

/**
 * « Exporter mes données » (CU02, étapes 3-4 ; contrat comptes.yaml) depuis la page profil :
 * demande, préparation en tâche de fond, téléchargement par le serveur web avec le lien signé.
 */
avecFauxServices();

const KERNEL = "http://localhost:9101";
const modifierExport = (sub: string, modif: Record<string, unknown>) =>
  fetch(`${KERNEL}/_test/export`, { method: "POST", body: JSON.stringify({ sub, modif }) });

async function ouvrirProfil(page: Page, compte = "awa@exemple.cm") {
  await page.goto("/connexion?suite=%2Fcompte");
  await seConnecter(page, compte);
  await expect(page).toHaveURL("/compte");
  return page.getByRole("region", { name: "Mes données" });
}

test("demande, préparation puis téléchargement de l'archive", async ({ page }) => {
  const panneau = await ouvrirProfil(page);
  await expect(panneau.getByText("Aucune demande d'export pour le moment.")).toBeVisible();

  await panneau.getByRole("button", { name: "Exporter mes données" }).click();
  await expect(panneau.getByRole("status")).toContainText("Votre demande est enregistrée");
  await expect(panneau.getByText("En préparation", { exact: true })).toBeVisible();

  // Le profil se recharge seul tant que l'archive est en préparation.
  const lien = panneau.getByRole("link", { name: /Télécharger l'archive demandée le/ });
  await expect(lien).toBeVisible({ timeout: 10_000 });
  await expect(panneau.getByText("Prête", { exact: true })).toBeVisible();
  await expect(panneau).toContainText(/Disponible jusqu.au .* · 2,1 Ko/);

  const [telechargement] = await Promise.all([page.waitForEvent("download"), lien.click()]);
  expect(telechargement.suggestedFilename()).toBe("mes-donnees-teaching-education.zip");
  expect(readFileSync(await telechargement.path()).subarray(0, 2).toString()).toBe("PK");

  const appels = (await journal()).journal.filter(e => e.service === "api" && e.chemin.includes("/exports"));
  expect(appels.find(e => e.chemin.endsWith("/lien"))?.jeton).toBe(true);
  expect(appels.find(e => e.chemin.includes("/archive?"))?.jeton).toBe(false);
});

test("une seconde demande pendant la préparation est refusée", async ({ page }) => {
  const panneau = await ouvrirProfil(page);
  await panneau.getByRole("button", { name: "Exporter mes données" }).click();
  await expect(panneau.getByText("En préparation", { exact: true })).toBeVisible();
  await modifierExport("u-public", { figee: true });

  await panneau.getByRole("button", { name: "Exporter mes données" }).click();
  await expect(panneau.getByRole("alert")).toHaveText("Un export est déjà en préparation : patientez quelques instants.");
});

test("archive expirée entre l'affichage et le clic : retour au profil avec un message", async ({ page }) => {
  const panneau = await ouvrirProfil(page);
  await panneau.getByRole("button", { name: "Exporter mes données" }).click();
  const lien = panneau.getByRole("link", { name: /Télécharger/ });
  await expect(lien).toBeVisible({ timeout: 10_000 });
  await modifierExport("u-public", { etat: "EXPIRE" });

  await lien.click();
  await expect(page).toHaveURL(/\/compte\?export=expire#mes-donnees$/);
  await expect(page.getByRole("region", { name: "Mes données" }).getByRole("alert"))
    .toHaveText("Cette archive n'est plus disponible : demandez un nouvel export.");
  await expect(page.getByRole("region", { name: "Mes données" }).getByText("Expirée", { exact: true })).toBeVisible();
});

test("lien d'archive vers une autre origine que TE_API_URL : rien n'est téléchargé", async ({ page }) => {
  const panneau = await ouvrirProfil(page);
  await panneau.getByRole("button", { name: "Exporter mes données" }).click();
  const lien = panneau.getByRole("link", { name: /Télécharger/ });
  await expect(lien).toBeVisible({ timeout: 10_000 });
  // L'API a construit l'adresse avec un en-tête Host trafiqué : même service, autre origine.
  await modifierExport("u-public", { origineLien: "http://127.0.0.1:9102" });

  await lien.click();
  await expect(page).toHaveURL(/\/compte\?export=indisponible#mes-donnees$/);
  expect((await journal()).journal.some(e => e.service === "api" && e.chemin.includes("/archive?"))).toBe(false);
});

test("préparation en échec : pas de lien, on peut redemander", async ({ page }) => {
  const panneau = await ouvrirProfil(page);
  await panneau.getByRole("button", { name: "Exporter mes données" }).click();
  await expect(panneau.getByText("En préparation", { exact: true })).toBeVisible();
  await modifierExport("u-public", { etat: "ECHEC" });
  await page.reload();

  await expect(panneau.getByText("Échec", { exact: true })).toBeVisible();
  await expect(panneau.getByText("La préparation a échoué : demandez un nouvel export.")).toBeVisible();
  await expect(panneau.getByRole("link", { name: /Télécharger/ })).toHaveCount(0);
  await panneau.getByRole("button", { name: "Exporter mes données" }).click();
  await expect(panneau.getByRole("status")).toContainText("Votre demande est enregistrée");
});

test("un identifiant d'archive invalide n'est pas relayé à l'API", async ({ page }) => {
  await ouvrirProfil(page);
  await page.goto("/compte/exports/..%2F..%2Fmoi/archive");
  await expect(page).toHaveURL(/\/compte\?export=introuvable#mes-donnees$/);
  await expect(page.getByRole("region", { name: "Mes données" }).getByRole("alert")).toHaveText("Cette archive est introuvable.");
  expect((await journal()).journal.some(e => e.service === "api" && e.chemin.includes("/lien"))).toBe(false);
});

test("compte campus : pas d'export ici, ses données relèvent de l'institution", async ({ page }) => {
  await page.goto("/connexion?suite=%2Fcompte");
  await seConnecter(page, "campus@exemple.cm");
  await page.goto("/compte");
  await expect(page.getByRole("region", { name: "Identité" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Mes données" })).toHaveCount(0);
});
