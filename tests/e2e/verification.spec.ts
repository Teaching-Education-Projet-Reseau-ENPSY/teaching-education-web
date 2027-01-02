import { expect, test } from "@playwright/test";
import { avecFauxServices, message, seConnecter } from "./outils";

/** Vérification publique d'une attestation ou d'un certificat (CU40), sans compte ni jeton. */
avecFauxServices();

const VALIDE = "AAAA-BBBB-CCCC-DDDD-EEEE";

test("depuis l'accueil : saisir le code, lire le résultat, télécharger l'original", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Marché public" }).getByRole("link", { name: "Vérifier un document" }).click();
  await expect(page).toHaveURL("/verifier");
  await page.getByLabel("Code de vérification").fill("aaaabbbb ccccddddeeee");
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(page).toHaveURL(`/verifier/${VALIDE}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Document authentique et valide");
  const resultat = page.getByRole("region", { name: "Résultat de la vérification" });
  await expect(resultat).toContainText("Certificat de réussite");
  await expect(resultat).toContainText("Esther Ngo");
  await expect(resultat).toContainText("Nom déclaré par l'institution qui délivre.");
  await expect(resultat).toContainText("14,25 / 20 (seuil de réussite : 12 / 20)");
  await expect(resultat).toContainText("Document intact");
  await expect(page.getByRole("article", { name: "Aperçu du document délivré" })).toContainText("Esther Ngo");
  await expect(page.getByRole("img", { name: "QR code qui ouvre la page de vérification de ce document" })).toBeVisible();

  const telechargement = page.waitForEvent("download");
  await page.getByRole("link", { name: "Télécharger l'original (PDF)" }).click();
  expect((await telechargement).suggestedFilename()).toBe(`document-${VALIDE}.pdf`);
});

test("comparer un fichier : identique, puis modifié ; seule l'empreinte part", async ({ page }) => {
  await page.goto(`/verifier/${VALIDE}`);
  const original = await (await page.request.get(`/verifier/${VALIDE}/pdf`)).body();
  await page.getByLabel("Fichier PDF reçu").setInputFiles({ name: "recu.pdf", mimeType: "application/pdf", buffer: original });
  await expect(page.getByText("Votre fichier est identique au document délivré.")).toBeVisible();
  await page.getByLabel("Fichier PDF reçu").setInputFiles({ name: "recu.pdf", mimeType: "application/pdf", buffer: Buffer.concat([original, Buffer.from("x")]) });
  await expect(message(page)).toContainText("Votre fichier est différent du document délivré");
});

test("révoqué : statut et date, sans donnée personnelle ni PDF", async ({ page }) => {
  await page.goto("/verifier/RRRR-RRRR-RRRR-RRRR-RRRR");
  const resultat = page.getByRole("region", { name: "Résultat de la vérification" });
  await expect(resultat).toContainText("Document révoqué");
  await expect(resultat).toContainText("15 décembre 2026");
  await expect(page.getByText("Paul Essomba")).toHaveCount(0);
  await expect(page.getByRole("article")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Télécharger l'original (PDF)" })).toHaveCount(0);
  await page.goto("/verifier/RRRR-RRRR-RRRR-RRRR-RRRR/pdf"); // adresse tapée à la main
  await expect(page).toHaveURL("/verifier/RRRR-RRRR-RRRR-RRRR-RRRR");
});

test("émetteur suspendu depuis, et document altéré", async ({ page }) => {
  await page.goto("/verifier/SSSS-SSSS-SSSS-SSSS-SSSS");
  await expect(page.getByText("Valide, émetteur suspendu depuis")).toBeVisible();
  await expect(page.getByText("À la date de délivrance : Institution vérifiée.")).toBeVisible();
  await page.goto("/verifier/ZZZZ-ZZZZ-ZZZZ-ZZZZ-ZZZZ");
  await expect(page.getByText("Contenu altéré")).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
});

test("code incomplet, puis code inconnu", async ({ page }) => {
  await page.goto("/verifier");
  await page.getByLabel("Code de vérification").fill("AAAA-BBBB");
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(message(page)).toContainText("Ce code n'est pas complet");
  await expect(page.getByLabel("Code de vérification")).toHaveValue("AAAA-BBBB");
  await page.getByLabel("Code de vérification").fill("QQQQQQQQQQQQQQQQQQQQ");
  await page.getByRole("button", { name: "Vérifier" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Aucun document ne porte ce code");
});

test("connecté, la vérification reste publique ; interface en anglais", async ({ page, context }) => {
  await page.goto("/connexion");
  await seConnecter(page, "awa@exemple.cm");
  await context.addCookies([{ name: "te-langue", value: "en", url: "http://localhost:3107" }]);
  await page.goto(`/verifier/${VALIDE}`);
  await expect(page.getByText("Authentic and valid document")).toBeVisible();
  // afterEach : la fausse API signale tout jeton reçu sur /api/public/.
});
