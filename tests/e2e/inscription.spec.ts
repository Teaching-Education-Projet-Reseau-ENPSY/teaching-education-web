import { expect, type Page, test } from "@playwright/test";
import { avecFauxServices, message } from "./outils";

/** CU01 : inscription, vérification de l'e-mail ; mot de passe oublié et réinitialisation. */
avecFauxServices();

const valide = { prenom: "Esther", nom: "Ngo", email: "esther@exemple.cm", motDePasse: "motdepasse1", confirmation: "motdepasse1" };

async function sInscrire(page: Page, champs: Record<string, string>, politique = true) {
  await page.goto("/inscription");
  for (const [nom, valeur] of Object.entries(champs)) await page.locator(`input[name="${nom}"]`).fill(valeur);
  if (politique) await page.locator('input[name="politique"]').check();
  await page.getByRole("button", { name: "Créer mon compte" }).click();
}

test.describe("inscription", () => {
  test("sans accord sur la politique : aucun compte créé (CU01, 3a)", async ({ page }) => {
    await sInscrire(page, valide, false);
    await expect(message(page)).toHaveText(/politique de confidentialité/);
  });

  for (const [cas, champs, attendu] of [
    ["mot de passe trop court", { ...valide, motDePasse: "court", confirmation: "court" }, /au moins 8 caractères/],
    ["confirmation différente", { ...valide, confirmation: "autre12345" }, /ne sont pas identiques/],
    ["e-mail invalide", { ...valide, email: "pas-un-email" }, /n'est pas valide/]
  ] as const) {
    test(`${cas} : refusé, champs conservés`, async ({ page }) => {
      await sInscrire(page, champs);
      await expect(message(page)).toHaveText(attendu);
      await expect(page.locator('input[name="prenom"]')).toHaveValue("Esther");
    });
  }

  test("adresse déjà utilisée : propose de se connecter ou de réinitialiser (CU01, 4a)", async ({ page }) => {
    await sInscrire(page, { ...valide, email: "awa@exemple.cm" });
    await expect(message(page)).toContainText("Un compte existe déjà");
    await expect(page.getByRole("alert").getByRole("link", { name: "Mot de passe oublié ?" })).toBeVisible();
  });

  test("succès : page « vérifiez votre boîte », puis renvoi du lien", async ({ page }) => {
    await sInscrire(page, valide);
    await expect(page).toHaveURL("/inscription/verification?email=esther%40exemple.cm");
    await expect(page.getByText("Nous avons envoyé un lien de vérification à esther@exemple.cm")).toBeVisible();
    await page.getByRole("button", { name: "Renvoyer le lien" }).click();
    await expect(message(page)).toHaveText(/nouveau lien a été envoyé/);
  });
});

test.describe("vérification de l'e-mail", () => {
  test("lien valide : compte activé", async ({ page }) => {
    await page.goto("/verification-email?token=jeton-valide");
    await page.getByRole("button", { name: "Activer mon compte" }).click();
    await expect(page.getByRole("heading", { name: "Compte activé" })).toBeVisible();
  });
  test("lien expiré : propose d'en recevoir un nouveau (CU01, 6a)", async ({ page }) => {
    await page.goto("/verification-email?token=perime");
    await page.getByRole("button", { name: "Activer mon compte" }).click();
    await expect(page.getByRole("heading", { name: "Lien expiré ou déjà utilisé" })).toBeVisible();
    await expect(page.locator('input[name="email"]')).toBeVisible();
  });
  test("lien incomplet", async ({ page }) => {
    await page.goto("/verification-email");
    await expect(page.getByText("Ce lien est incomplet")).toBeVisible();
  });
});

test.describe("mot de passe oublié", () => {
  async function demander(page: Page, principal: string) {
    await page.goto("/mot-de-passe-oublie");
    await page.locator('input[name="principal"]').fill(principal);
    await page.getByRole("button", { name: "Envoyer le lien" }).click();
  }
  test("même réponse qu'un compte existe ou non", async ({ page }) => {
    await demander(page, "inconnu@exemple.cm");
    await expect(message(page)).toHaveText(/Si un compte correspond/);
    await demander(page, "awa@exemple.cm");
    await expect(message(page)).toHaveText(/Si un compte correspond/);
  });
  test("plusieurs comptes pour une adresse : choix du compte", async ({ page }) => {
    await demander(page, "multi@exemple.cm");
    await expect(page.getByRole("button", { name: "Réinitialiser ce compte" })).toHaveCount(2);
    await expect(page.getByText("ISL24-0187 · multi@exemple.cm")).toBeVisible();
    await page.getByRole("button", { name: "Réinitialiser ce compte" }).nth(1).click();
    await expect(message(page)).toHaveText(/Si un compte correspond/);
  });
});

test.describe("nouveau mot de passe", () => {
  async function changer(page: Page, jeton: string, a: string, b: string) {
    await page.goto(`/reinitialisation?token=${jeton}`);
    await page.locator('input[name="motDePasse"]').fill(a);
    await page.locator('input[name="confirmation"]').fill(b);
    await page.getByRole("button", { name: "Enregistrer" }).click();
  }
  test("confirmation différente : refusé", async ({ page }) => {
    await changer(page, "jeton-valide", "nouveau123", "different1");
    await expect(message(page)).toHaveText(/ne sont pas identiques/);
  });
  test("lien expiré : propose un nouveau lien", async ({ page }) => {
    await changer(page, "perime", "nouveau123", "nouveau123");
    await expect(message(page)).toContainText("Ce lien n'est plus valide");
  });
  test("succès", async ({ page }) => {
    await changer(page, "jeton-valide", "nouveau123", "nouveau123");
    await expect(page.getByRole("heading", { name: "Mot de passe modifié" })).toBeVisible();
  });
});
