import { expect, test } from "@playwright/test";
import { avecFauxServices, cookies, dureeJeton, journal, message, seConnecter } from "./outils";

/** CU53 : connexion, session, renouvellement, déconnexion, espaces privés. */
avecFauxServices();

test("identifiants incorrects : message neutre, aucune session", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "public", "awa@exemple.cm", "faux");
  await expect(message(page)).toHaveText(/ne correspondent à aucun compte/);
  expect(await cookies(page)).not.toHaveProperty("te_acces");
});

test("trop de tentatives : connexion bloquée (CU53, 4b)", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "public", "bloque@exemple.cm");
  await expect(message(page)).toHaveText(/bloquée quelques minutes/);
});

test("compte public : session en cookies httpOnly, invisible au JavaScript, puis déconnexion", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "public", "awa@exemple.cm");
  await expect(page).toHaveURL("/");
  const c = await cookies(page);
  expect(c.te_acces?.httpOnly).toBe(true);
  expect(c.te_renouvellement?.httpOnly).toBe(true);
  expect(await page.evaluate(() => document.cookie)).not.toContain("te_");

  await page.getByRole("button", { name: /Mon compte/ }).click();
  await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
  await expect(page.getByRole("link", { name: "Se connecter" }).first()).toBeVisible();
  expect(Object.keys(await cookies(page)).filter(n => n.startsWith("te_"))).toEqual([]);
  expect((await journal()).journal.some(e => e.chemin === "/api/auth/logout")).toBe(true);
});

test("compte public sur l'onglet campus : refusé, il n'appartient à aucun campus", async ({ page }) => {
  await page.goto("/connexion?espace=campus");
  await seConnecter(page, "campus", "awa@exemple.cm");
  await expect(message(page)).toHaveText(/n'appartient à aucun campus/);
});

test("espace privé sans session : connexion, puis retour à la page demandée", async ({ page }) => {
  await page.goto("/campus");
  await expect(page).toHaveURL("/connexion?suite=%2Fcampus");
  await seConnecter(page, "campus", "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  const nav = page.getByRole("navigation", { name: "Navigation du campus" }).first();
  await expect(nav.getByRole("link")).toHaveText(["Accueil", "Mes classes", "Devoirs", "Mes notes"]);
  expect((await cookies(page)).te_institution?.httpOnly).toBe(true);
});

test("relais /api/te : jeton et institution ajoutés par le serveur ; chemins hors API refusés", async ({ page }) => {
  await page.goto("/connexion?espace=campus");
  await seConnecter(page, "campus", "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  expect(await page.evaluate(async () => (await fetch("/api/te/api/moi")).status)).toBe(200);
  const appel = (await journal()).journal.filter(e => e.service === "api").at(-1);
  expect(appel).toMatchObject({ jeton: true, institution: "11111111-aaaa-4aaa-8aaa-000000000001" });
  expect(await page.evaluate(async () => (await fetch("/api/te/actuator/env")).status)).toBe(403);
});

test("BFF Kernel : la connexion directe depuis le navigateur est refusée", async ({ request }) => {
  const r = await request.post("/api/kernel/api/auth/login", { data: { principal: "awa@exemple.cm", password: "secret" } });
  expect(r.status()).toBe(403);
  expect((await r.json()).errorCode).toBe("PATH_NOT_ALLOWED");
});

test("compte dans deux institutions : choix du campus, puis navigation de l'administrateur", async ({ page }) => {
  await page.goto("/connexion?espace=campus");
  await seConnecter(page, "campus", "multi@exemple.cm");
  await expect(page).toHaveURL("/choix-campus");
  await expect(page.getByRole("button", { name: "Entrer" })).toHaveCount(2);
  await page.getByRole("button", { name: "Entrer" }).nth(1).click();
  await expect(page).toHaveURL("/institution");
  await expect(page.getByRole("navigation", { name: "Navigation du campus" }).first().getByRole("link"))
    .toHaveText(["Tableau de bord", "Structure", "Programmes", "Classes", "Membres", "Documents délivrés"]);
});

test("jeton proche de l'expiration : renouvelé une seule fois, au chargement de page", async ({ page }) => {
  await dureeJeton(10);
  await page.goto("/connexion");
  await seConnecter(page, "public", "awa@exemple.cm");
  await expect(page).toHaveURL("/");
  await page.waitForLoadState("load");
  const avant = (await cookies(page)).te_acces?.value;
  const renouvellements = async () => (await journal()).journal.filter(e => e.chemin === "/api/auth/refresh").length;
  expect(await renouvellements()).toBe(0); // préchargements et redirection : pas de renouvellement concurrent
  await page.goto("/socle");
  expect(await renouvellements()).toBe(1);
  expect((await cookies(page)).te_acces?.value).not.toBe(avant);
});

test("interface en anglais (cookie de langue)", async ({ page, context }) => {
  await context.addCookies([{ name: "te-langue", value: "en", url: "http://localhost:3107" }]);
  await page.goto("/connexion");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});
