import { expect, test } from "@playwright/test";
import { avecFauxServices, cookies, etatCompte, journal, seConnecter } from "./outils";

/**
 * Fermeture de session imposée par l'API : compte supprimé (403 COMPTE_SUPPRIME, CU02 3a, matrice
 * K05c) ou suspendu (403 COMPTE_SUSPENDU, CU51). Le Kernel ne ferme pas les sessions : c'est le
 * web qui efface les cookies, révoque les jetons et passe par la sortie de YowAuth.
 */
avecFauxServices();

const sessionFermee = async (page: import("@playwright/test").Page) => {
  expect(Object.keys(await cookies(page)).filter(n => n.startsWith("te_"))).toEqual([]);
  const j = (await journal()).journal;
  expect(j.some(e => e.chemin === "/api/auth/logout"), "jetons révoqués au Kernel").toBe(true);
  return j;
};

test("compte supprimé pendant la session : la page suivante ferme la session et l'explique", async ({ page }) => {
  await page.goto("/connexion?suite=%2Fcompte");
  await seConnecter(page, "nouveau@exemple.cm");
  await expect(page).toHaveURL("/consentement?suite=%2Fcompte");

  await etatCompte("u-nouveau", "COMPTE_SUPPRIME");
  await page.reload();
  await expect(page).toHaveURL("/compte-supprime");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce compte a été supprimé");
  await expect(page.getByRole("main")).toContainText("pour revenir, créez un nouveau compte Yowyob");
  const j = await sessionFermee(page);
  expect(j.find(e => e.service === "portail" && e.chemin === "/logout")?.retour).toBe("http://localhost:3107/compte-supprime");
});

test("compte supprimé pendant une action (formulaire « J'accepte ») : la session est fermée aussi", async ({ page }) => {
  // Une Server Action redirige par navigation douce : elle passe par la page /fermeture, qui lance
  // une vraie navigation vers /api/auth/sortie.
  await page.goto("/connexion");
  await seConnecter(page, "nouveau@exemple.cm");
  await expect(page).toHaveURL("/consentement");
  await etatCompte("u-nouveau", "COMPTE_SUPPRIME");
  await page.getByRole("button", { name: "J'accepte" }).click();
  await expect(page).toHaveURL("/compte-supprime");
  await sessionFermee(page);
});

test("compte supprimé qui se reconnecte : aucune session ouverte, jetons révoqués", async ({ page }) => {
  await etatCompte("u-public", "COMPTE_SUPPRIME");
  await page.goto("/connexion");
  await seConnecter(page, "awa@exemple.cm");
  await expect(page).toHaveURL("/compte-supprime");
  await sessionFermee(page);
});

test("compte campus suspendu : l'entrée du campus ferme la session", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");

  await etatCompte("u-campus", "COMPTE_SUSPENDU");
  await page.goto("/campus");
  await expect(page).toHaveURL("/compte-suspendu");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Ce compte est suspendu");
  await sessionFermee(page);
});

test("appel du navigateur par le relais /api/te : le 403 COMPTE_SUPPRIME arrive tel quel au client", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  await etatCompte("u-campus", "COMPTE_SUPPRIME");
  const r = await page.evaluate(async () => { const x = await fetch("/api/te/api/moi"); return { status: x.status, corps: await x.json() }; });
  expect(r).toMatchObject({ status: 403, corps: { code: "COMPTE_SUPPRIME" } });
});

test("lien forgé vers la fermeture : un compte actif reste connecté", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "awa@exemple.cm");
  await expect(page).toHaveURL("/");
  await page.goto("/api/auth/sortie?motif=compte-supprime");
  await expect(page).toHaveURL("/");
  expect(await cookies(page)).toHaveProperty(["te_acces.0"]);
  expect((await journal()).journal.some(e => e.chemin === "/api/auth/logout")).toBe(false);
});

test("motif qui ne correspond pas au refus de l'API : rien n'est fermé", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  await etatCompte("u-campus", "COMPTE_SUSPENDU");
  await page.goto("/api/auth/sortie?motif=compte-supprime");
  await expect(page).not.toHaveURL("/compte-supprime");
  expect((await journal()).journal.some(e => e.chemin === "/api/auth/logout")).toBe(false);
});
