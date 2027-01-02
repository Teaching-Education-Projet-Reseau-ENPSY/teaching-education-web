import { expect, test, type Page } from "@playwright/test";
import { avecFauxServices, journal, message, seConnecter } from "./outils";

/**
 * Espace vendeur (CU36) : créer un cours, ses sections et ses unités, déposer les contenus, soumettre
 * à la revue. La fausse API applique les règles de VersionCours et signale tout corps hors contrat.
 */
avecFauxServices();

const REFUSE = "abababab-0000-4000-8000-000000000003";
const PUBLIE = "abababab-0000-4000-8000-000000000002";
const EN_REVUE = "abababab-0000-4000-8000-000000000001";

async function vendeur(page: Page, compte = "vendeur@exemple.cm") {
  await page.goto("/connexion");
  await seConnecter(page, compte);
  await expect(page).toHaveURL("/");
}

test("sans session : renvoi vers la connexion, puis retour à l'espace vendeur", async ({ page }) => {
  await page.goto("/vendeur");
  await expect(page).toHaveURL(/\/connexion\?suite=%2Fvendeur%2Fcours/);
  await seConnecter(page, "awa@exemple.cm");
  await expect(page).toHaveURL("/vendeur/cours");
  await expect(page.getByText("Aucun cours pour l'instant")).toBeVisible();
});

test("parcours complet : cours, section, unité texte, unité PDF, soumission", async ({ page }) => {
  await vendeur(page, "awa@exemple.cm");
  await page.getByRole("navigation", { name: "Marché public" }).getByRole("link", { name: "Vendre une formation" }).click();
  await page.getByRole("link", { name: "Créer un cours" }).click();
  await expect(page).toHaveURL("/vendeur/cours/nouveau");
  await page.getByLabel("Titre du cours").fill("Excel avancé");
  await page.getByRole("radio", { name: /^Payant/ }).check();
  await page.getByRole("button", { name: "Créer le cours" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Excel avancé");
  const adresseCours = page.url();
  await expect(page.getByText("Payant, version 1")).toBeVisible();
  const soumission = page.getByRole("region", { name: "Soumettre à la revue" });
  await expect(soumission.getByRole("listitem")).toHaveText(["la catégorie, dans le descriptif", "le niveau, dans le descriptif", "au moins une section"]);

  await page.getByLabel("Catégorie").fill("Bureautique");
  await page.getByLabel("Niveau").selectOption("AVANCE");
  await page.getByRole("button", { name: "Enregistrer" }).first().click();
  await expect(message(page)).toContainText("Modifications enregistrées.");

  await page.getByLabel("Titre de la nouvelle section").fill("Tableaux croisés");
  await page.getByRole("button", { name: "Ajouter une section" }).click();
  const section = page.getByRole("article", { name: "Tableaux croisés" });
  await expect(section).toContainText("Aucune unité dans cette section.");

  // Unité texte : la page de l'unité s'ouvre pour y déposer le contenu.
  await section.getByText("Ajouter une unité", { exact: true }).click();
  await section.getByRole("form").getByLabel("Titre de l'unité").fill("Introduction");
  await section.getByRole("form").getByLabel("Type de contenu").selectOption("TEXTE");
  await section.getByRole("form").getByLabel("Aperçu libre, sans compte (sauf quiz)").check();
  await section.getByRole("button", { name: "Ajouter et déposer le contenu" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Introduction");
  await page.getByLabel("Texte", { exact: true }).fill("Un tableau croisé résume une liste.");
  await page.getByRole("button", { name: "Enregistrer le contenu" }).click();
  await expect(page.getByText("Contenu enregistré.")).toBeVisible();
  await page.getByRole("link", { name: "Retour au cours" }).click();

  // Unité document : fichier envoyé par le serveur Next, rattaché, puis déposé.
  await section.getByText("Ajouter une unité", { exact: true }).click();
  await section.getByRole("form").getByLabel("Titre de l'unité").fill("Exercices");
  await section.getByRole("form").getByLabel("Type de contenu").selectOption("DOCUMENT");
  await section.getByRole("button", { name: "Ajouter et déposer le contenu" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Exercices");
  await page.getByLabel("Fichier à déposer").setInputFiles({ name: "exercices.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 exercices") });
  await page.getByRole("button", { name: "Déposer le fichier" }).click();
  await expect(page.getByText("Fichier déposé.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ouvrir le fichier" })).toHaveAttribute("rel", /noopener/);

  await page.goto(adresseCours);
  await expect(section.getByText("Contenu déposé")).toHaveCount(2);
  await soumission.getByRole("button", { name: "Soumettre à la revue" }).click();
  await soumission.getByRole("button", { name: "Confirmer la soumission" }).click();
  await expect(page.getByText("Un administrateur de la plateforme examine cette version.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ajouter une section" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Historique de la revue" })).toContainText("Soumise à la revue");
});

test("fichier de 25 Mo : transmis en entier, au-delà de la limite du proxy", async ({ page }) => {
  await vendeur(page);
  await page.goto(`/vendeur/cours/${REFUSE}`);
  const section = page.getByRole("article", { name: "Prise en main" });
  await section.getByText("Ajouter une unité", { exact: true }).click();
  await section.getByRole("form").getByLabel("Titre de l'unité").fill("Démonstration");
  await section.getByRole("button", { name: "Ajouter et déposer le contenu" }).click();
  const taille = 25 * 1024 * 1024;
  await page.getByLabel("Fichier à déposer").setInputFiles({ name: "demo.mp4", mimeType: "video/mp4", buffer: Buffer.alloc(taille, 7) });
  await page.getByRole("button", { name: "Déposer le fichier" }).click();
  await expect(page.getByText("Fichier déposé.")).toBeVisible({ timeout: 20_000 });
  const envoi = (await journal()).journal.find(e => e.service === "kernel" && e.chemin === "/api/files" && e.parametres);
  expect(envoi?.parametres).toEqual({ nom: "demo.mp4", taille: String(taille) });
});

test("fichier refusé avant l'envoi ; route de téléversement fermée sans session ou depuis un autre site", async ({ page, request }) => {
  await vendeur(page);
  await page.goto(`/vendeur/cours/${REFUSE}`);
  const section = page.getByRole("article", { name: "Prise en main" });
  await section.getByText("Ajouter une unité", { exact: true }).click();
  await section.getByRole("form").getByLabel("Titre de l'unité").fill("Support");
  await section.getByRole("form").getByLabel("Type de contenu").selectOption("DOCUMENT");
  await section.getByRole("button", { name: "Ajouter et déposer le contenu" }).click();
  await page.getByRole("button", { name: "Déposer le fichier" }).click();
  await expect(message(page)).toContainText("Choisissez un fichier.");
  await page.getByLabel("Fichier à déposer").setInputFiles({ name: "a.zip", mimeType: "application/zip", buffer: Buffer.from("x") });
  await page.getByRole("button", { name: "Déposer le fichier" }).click();
  await expect(message(page)).toContainText("Ce format n'est pas accepté pour ce type d'unité.");
  expect((await journal()).journal.some(e => e.chemin === "/api/files")).toBe(false);

  const multipart = { file: { name: "a.pdf", mimeType: "application/pdf", buffer: Buffer.from("x") } };
  expect((await request.post("/api/fichiers", { multipart })).status()).toBe(401);
  expect((await page.request.post("/api/fichiers", { multipart, headers: { "sec-fetch-site": "cross-site" } })).status()).toBe(403);
});

test("plan : réordonner, renommer, supprimer ; une unité passe à la section voisine", async ({ page }) => {
  await vendeur(page);
  await page.goto(`/vendeur/cours/${REFUSE}`);
  await expect(page.getByText("Motif : Le son de la vidéo est inaudible.").first()).toBeVisible();
  await page.getByLabel("Titre de la nouvelle section").fill("Exporter");
  await page.getByRole("button", { name: "Ajouter une section" }).click();
  const titres = page.getByRole("region", { name: /^Plan du cours/ }).getByRole("heading", { level: 3 }); // « Section 1 : titre »
  await expect(titres).toHaveText(["Section 1 : Prise en main", "Section 2 : Exporter"]);
  await page.getByRole("button", { name: "Monter « Exporter »" }).click();
  await expect(titres).toHaveText(["Section 1 : Exporter", "Section 2 : Prise en main"]);
  await page.getByRole("button", { name: "Monter « Installer l'outil »" }).click();
  await expect(page.getByRole("article", { name: "Exporter" }).getByLabel("Titre de l'unité").first()).toHaveValue("Installer l'outil");

  const vide = page.getByRole("article", { name: "Prise en main" });
  await expect(vide.getByRole("button", { name: "Enregistrer" })).toHaveCount(0);
  await vide.getByLabel("Titre de la section").fill("Démarrer");
  await vide.getByRole("button", { name: "Enregistrer" }).click();
  const renommee = page.getByRole("article", { name: "Démarrer" });
  await renommee.getByRole("button", { name: "Supprimer la section Démarrer" }).click();
  await renommee.getByRole("button", { name: "Confirmer la suppression" }).click();
  await expect(titres).toHaveText(["Section 1 : Exporter"]);
});

test("unité modifiée dans le plan : enregistrée, puis gardée au rechargement", async ({ page }) => {
  await vendeur(page);
  await page.goto(`/vendeur/cours/${REFUSE}`);
  const section = page.getByRole("article", { name: "Prise en main" });
  const titre = section.getByLabel("Titre de l'unité").first();
  await expect(section.getByLabel("Type de contenu").first()).toBeDisabled(); // contenu déposé : type figé
  await expect(section.getByRole("checkbox", { name: "Téléchargeable" }).first()).toBeDisabled(); // unité texte
  await titre.fill(" ");
  await section.getByRole("button", { name: "Enregistrer" }).click();
  await expect(section.getByRole("alert")).toContainText("Indiquez un titre");
  await titre.fill("Installer et ouvrir l'outil");
  await section.getByRole("checkbox", { name: "Aperçu gratuit" }).first().check();
  await section.getByRole("button", { name: "Enregistrer" }).click();
  await expect(section.getByRole("status")).toHaveText("Modifications enregistrées.");
  await expect(section.getByRole("button", { name: "Enregistrer" })).toHaveCount(0);
  await page.reload();
  await expect(titre).toHaveValue("Installer et ouvrir l'outil");
  await expect(section.getByRole("checkbox", { name: "Aperçu gratuit" }).first()).toBeChecked();
});

test("unité : type figé tant qu'il y a un contenu, retrait du contenu, suppression", async ({ page }) => {
  await vendeur(page);
  await page.goto(`/vendeur/cours/${REFUSE}`);
  await page.getByRole("link", { name: "Contenu de « Installer l'outil » : déposé" }).click();
  await expect(page.getByLabel("Type de contenu").locator("option")).toHaveCount(1);
  await page.getByRole("button", { name: "Retirer le contenu" }).click();
  await page.getByRole("button", { name: "Confirmer le retrait" }).click();
  await expect(page.getByText("Aucun contenu pour l'instant.")).toBeVisible();
  await page.getByLabel("Type de contenu").selectOption("LIEN");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await page.getByLabel("Adresse du lien").fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Enregistrer le contenu" }).click();
  await expect(message(page)).toContainText("Indiquez une adresse complète");
  await expect(page.getByLabel("Adresse du lien")).toHaveValue("javascript:alert(1)");
  await page.getByRole("button", { name: "Supprimer l'unité" }).click();
  await page.getByRole("button", { name: "Confirmer la suppression" }).click();
  await expect(page).toHaveURL(`/vendeur/cours/${REFUSE}`);
  await expect(page.getByText("Aucune unité dans cette section.")).toBeVisible();
});

test("version publiée figée ; la version suivante s'ouvre en brouillon", async ({ page }) => {
  await vendeur(page);
  await page.goto("/vendeur/cours");
  await page.getByRole("combobox", { name: "État" }).selectOption("PUBLIE");
  await page.getByRole("button", { name: "Appliquer" }).click();
  await expect(page).toHaveURL("/vendeur/cours?etat=PUBLIE");
  await page.getByRole("link", { name: "Traitement de texte" }).click();
  await expect(page).toHaveURL(`/vendeur/cours/${PUBLIE}`);
  await expect(page.getByRole("button", { name: "Enregistrer" })).toHaveCount(0);
  await page.getByRole("button", { name: "Créer la version suivante" }).click();
  await page.getByRole("button", { name: "Confirmer la création" }).click();
  await expect(page.getByText("Gratuit, version 2")).toBeVisible();
  await expect(page.getByRole("button", { name: "Changer l'accès" })).toHaveCount(0); // figé après la version 1
});

test("cours d'un autre auteur : introuvable ; interface en anglais", async ({ page, context }) => {
  await vendeur(page, "awa@exemple.cm");
  expect((await page.goto(`/vendeur/cours/${EN_REVUE}`))?.status()).toBe(404);
  await context.addCookies([{ name: "te-langue", value: "en", url: "http://localhost:3107" }]);
  await page.goto("/vendeur/cours");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("My courses");
});
