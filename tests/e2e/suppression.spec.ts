import { expect, type Page, test } from "@playwright/test";
import { avecFauxServices, cookies, journal, seConnecter } from "./outils";

/**
 * « Supprimer mon compte » (CU02, 3a et 3a1 ; contrat comptes.yaml) depuis la page profil.
 * Effectuée : la session est fermée (fermeture.spec.ts). Différée : la demande reste affichée.
 */
avecFauxServices();

const demandes = async () => (await journal()).journal.filter(e => e.service === "api" && e.chemin === "/api/comptes/moi/suppression");

async function ouvrirProfil(page: Page, compte: string) {
  await page.goto("/connexion?suite=%2Fcompte");
  await seConnecter(page, compte);
  await expect(page).toHaveURL("/compte");
}

async function supprimer(page: Page, saisie: string) {
  const panneau = page.getByRole("region", { name: "Supprimer mon compte" });
  await panneau.getByLabel(/Pour confirmer, saisissez SUPPRIMER/).fill(saisie);
  await panneau.getByRole("button", { name: "Supprimer définitivement mon compte" }).click();
}

test("sans la confirmation exacte, rien n'est envoyé (CU02, 3b)", async ({ page }) => {
  await ouvrirProfil(page, "awa@exemple.cm");
  await supprimer(page, "oui");
  await expect(page.getByRole("alert").filter({ hasText: /exactement le mot demandé/ })).toBeVisible();
  expect(await demandes()).toHaveLength(0);
  expect(await cookies(page)).toHaveProperty("te_acces");
});

test("suppression effectuée : session fermée, page d'explication", async ({ page }) => {
  await ouvrirProfil(page, "awa@exemple.cm");
  await supprimer(page, " supprimer ");
  await expect(page).toHaveURL("/compte-supprime");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce compte a été supprimé");
  expect(await demandes()).toHaveLength(1);
  expect(Object.keys(await cookies(page)).filter(n => n.startsWith("te_"))).toEqual([]);
  expect((await journal()).journal.some(e => e.chemin === "/api/auth/logout")).toBe(true);
});

test("versement en cours : suppression différée, affichée sur le profil, session conservée", async ({ page }) => {
  await ouvrirProfil(page, "vendeur@exemple.cm");
  await supprimer(page, "SUPPRIMER");
  await expect(page).toHaveURL("/compte");
  const panneau = page.getByRole("region", { name: "Supprimer mon compte" });
  await expect(panneau.getByText("Suppression en attente")).toBeVisible();
  await expect(panneau).toContainText("versement en cours");
  await expect(panneau.getByRole("button")).toHaveCount(0);
  expect(await cookies(page)).toHaveProperty("te_acces");
});

test("compte campus : pas de suppression ici, ses données relèvent de l'institution", async ({ page }) => {
  await ouvrirProfil(page, "campus@exemple.cm");
  await expect(page.getByRole("region", { name: "Identité" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Supprimer mon compte" })).toHaveCount(0);
});

test("avant de confirmer, l'utilisateur lit que son compte Yowyob ne pourra plus servir ici", async ({ page }) => {
  await ouvrirProfil(page, "awa@exemple.cm");
  const champ = page.getByRole("region", { name: "Supprimer mon compte" }).getByLabel(/Pour confirmer, saisissez SUPPRIMER/);
  await expect(champ).toHaveAccessibleDescription(
    "Votre compte Yowyob ne pourra plus être utilisé sur Teaching/Education : pour revenir, vous devrez créer un nouveau compte Yowyob.");
});

test("la suppression concerne Teaching/Education ; le compte Yowyob se ferme sur sa propre page", async ({ page }) => {
  await ouvrirProfil(page, "awa@exemple.cm");
  const panneau = page.getByRole("region", { name: "Supprimer mon compte" });
  await expect(panneau).toContainText("Cette suppression concerne vos données sur Teaching/Education. Votre compte Yowyob, lui, reste ouvert : pour le fermer, rendez-vous sur la page Sécurité de mon compte Yowyob");
  await expect(panneau.getByRole("link", { name: /Sécurité de mon compte Yowyob/ })).toHaveAttribute("href", "http://localhost:9103/compte");
});

test("page d'aide publique : la suppression est définitive, il faut un nouveau compte Yowyob pour revenir", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Aide" }).click();
  await expect(page).toHaveURL("/aide");
  const section = page.getByRole("region", { name: "Supprimer mon compte" });
  await expect(section).toContainText("La suppression de votre compte est définitive. Votre compte Yowyob ne pourra plus être utilisé sur Teaching/Education ; pour revenir, vous devrez créer un nouveau compte Yowyob.");
  await expect(page.getByRole("region", { name: "Exporter mes données" })).toBeVisible();
});
