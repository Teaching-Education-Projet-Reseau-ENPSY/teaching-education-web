import { expect, test } from "@playwright/test";
import { avecFauxServices, cookies, dureeJeton, journal, PORTAIL, seConnecter } from "./outils";

/** CU53 par YowAuth (SSO Yowyob) : départ, retour, session, renouvellement, déconnexion. */
avecFauxServices();

const echanges = async () => (await journal()).journal.filter(e => e.chemin === "/oauth2/token").length;

test("connexion par YowAuth : PKCE S256, session en cookies httpOnly, puis déconnexion par le portail", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "awa@exemple.cm");
  await expect(page).toHaveURL("/");

  const depart = (await journal()).journal.find(e => e.service === "portail" && e.chemin === "/authorize");
  expect(depart?.parametres).toMatchObject({ response_type: "code", client_id: "teaching-education-web-test", redirect_uri: "http://localhost:3107/auth/callback", code_challenge_method: "S256" });
  const c = await cookies(page);
  for (const nom of ["te_acces.0", "te_renouvellement", "te_tenant"]) expect(c[nom]?.httpOnly, nom).toBe(true);
  expect(c.te_tenant.value).toBe("t");
  expect(c).not.toHaveProperty("te_sso");
  expect(await page.evaluate(() => document.cookie)).not.toContain("te_");

  await page.getByRole("button", { name: /Mon compte/ }).click();
  await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: "Se connecter" }).first()).toBeVisible();
  expect(Object.keys(await cookies(page)).filter(n => n.startsWith("te_"))).toEqual([]);
  const j = (await journal()).journal;
  expect(j.some(e => e.chemin === "/api/auth/logout")).toBe(true);
  expect(j.find(e => e.service === "portail" && e.chemin === "/logout")?.retour).toBe("http://localhost:3107/");
});

test("créer un compte : le portail reçoit prompt=create, l'ancienne adresse /inscription y mène aussi", async ({ page }) => {
  await page.goto("/connexion");
  await page.getByRole("link", { name: "Créer un compte" }).click();
  await expect(page).toHaveURL(new RegExp(`^${PORTAIL}/authorize`));
  await expect(page.locator("#prompt")).toHaveText("prompt=create");
  await page.goto("/inscription");
  await expect(page.locator("#prompt")).toHaveText("prompt=create");
  await page.goto("/mot-de-passe-oublie");
  await expect(page).toHaveURL("/connexion");
});

test("retour falsifié (state différent) : refusé avant tout échange de code, aucune session", async ({ page }) => {
  await page.goto("/connexion");
  await page.getByRole("link", { name: "Se connecter avec Yowyob" }).click();
  await expect(page).toHaveURL(new RegExp(`^${PORTAIL}/authorize`));
  await page.goto("/auth/callback?code=vole&state=pirate");
  await expect(page).toHaveURL("/connexion?erreur=invalide");
  await expect(page.getByRole("alert").filter({ hasText: /plus valable/ })).toBeVisible();
  expect(await cookies(page)).not.toHaveProperty(["te_acces.0"]);
  expect(await echanges()).toBe(0);
});

test("retour sans connexion en attente (autre navigateur, délai dépassé) : message, aucune session", async ({ page }) => {
  await page.goto("/auth/callback?code=x&state=y");
  await expect(page).toHaveURL("/connexion?erreur=expiree");
  await expect(page.getByRole("alert").filter({ hasText: /trop de temps/ })).toBeVisible();
  expect(await cookies(page)).not.toHaveProperty(["te_acces.0"]);
});

test("refus sur le portail : message, aucune session", async ({ page }) => {
  await page.goto("/connexion");
  await page.getByRole("link", { name: "Se connecter avec Yowyob" }).click();
  await page.getByRole("link", { name: "Refuser" }).click();
  await expect(page).toHaveURL("/connexion?erreur=refusee");
  expect(await cookies(page)).not.toHaveProperty(["te_acces.0"]);
});

test("rechargement de la page de retour : pas de second échange, la session reste ouverte", async ({ page }) => {
  let retour = "";
  page.on("request", r => { if (r.url().includes("/auth/callback")) retour = r.url(); });
  await page.goto("/connexion");
  await seConnecter(page, "awa@exemple.cm");
  await expect(page).toHaveURL("/");
  await page.goto(retour);
  await expect(page).toHaveURL("/");
  expect(await echanges()).toBe(1);
  expect(await cookies(page)).toHaveProperty(["te_acces.0"]);
});

test("espace privé sans session : connexion, puis retour à la page demandée", async ({ page }) => {
  await page.goto("/campus");
  await expect(page).toHaveURL("/connexion?suite=%2Fcampus");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  const nav = page.getByRole("navigation", { name: "Navigation du campus" }).first();
  await expect(nav.getByRole("link")).toHaveText(["Accueil", "Mes classes", "Devoirs", "Mes notes"]);
  expect((await cookies(page)).te_institution?.httpOnly).toBe(true);
});

test("même e-mail, deux comptes campus : le compte choisi sur le portail décide du campus", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "homonyme@exemple.cm (ENSP)");
  await expect(page).toHaveURL("/institution");
  await page.context().clearCookies();
  await page.goto("/connexion");
  await seConnecter(page, "homonyme@exemple.cm (ISL)");
  await expect(page).toHaveURL("/campus");
});

test("compte dans deux institutions : choix du campus, puis navigation de l'administrateur", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "multi@exemple.cm");
  await expect(page).toHaveURL("/choix-campus");
  await expect(page.getByRole("button", { name: "Entrer" })).toHaveCount(2);
  await page.getByRole("button", { name: "Entrer" }).nth(1).click();
  await expect(page).toHaveURL("/institution");
  await expect(page.getByRole("navigation", { name: "Navigation du campus" }).first().getByRole("link"))
    .toHaveText(["Tableau de bord", "Structure", "Programmes", "Classes", "Membres", "Documents délivrés"]);
});

test("relais /api/te : jeton et institution ajoutés par le serveur ; chemins hors API refusés", async ({ page }) => {
  await page.goto("/connexion");
  await seConnecter(page, "campus@exemple.cm");
  await expect(page).toHaveURL("/campus");
  expect(await page.evaluate(async () => (await fetch("/api/te/api/moi")).status)).toBe(200);
  const appel = (await journal()).journal.filter(e => e.service === "api").at(-1);
  expect(appel).toMatchObject({ jeton: true, institution: "11111111-aaaa-4aaa-8aaa-000000000001" });
  expect(await page.evaluate(async () => (await fetch("/api/te/actuator/env")).status)).toBe(403);
});

test("le navigateur n'atteint jamais le Kernel : pas de relais /api/kernel", async ({ request }) => {
  // Revue M1 : ces requêtes arrivaient au Kernel avec la clé de l'application.
  for (const [methode, chemin] of [
    ["GET", "/api/kernel/api/files/123/signed-url"],
    ["POST", "/api/kernel/api/notifications/deliveries"],
    ["POST", "/api/kernel/api/auth/login"]
  ] as const) {
    const r = await request.fetch(chemin, { method: methode, data: methode === "POST" ? {} : undefined });
    expect(r.status(), chemin).toBe(404);
  }
  const atteints = (await journal()).journal.filter(e => e.service === "kernel" && /\/api\/(files|notifications)/.test(e.chemin));
  expect(atteints).toEqual([]);
});

test("le tenant envoyé au Kernel vient de YowAuth, jamais du navigateur", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-tenant-id": "tenant-pirate", "x-api-key": "cle-pirate" });
  await page.goto("/connexion?suite=%2Fcompte");
  await seConnecter(page, "awa@exemple.cm");
  await expect(page).toHaveURL("/compte");
  const appels = (await journal()).journal.filter(e => e.service === "kernel" && e.chemin !== "/oauth2/token");
  expect(appels.length).toBeGreaterThan(0); // profil
  for (const appel of appels) expect(appel).toMatchObject({ tenant: "t", cleApi: "cle-de-test" });
});

test("jeton proche de l'expiration : renouvelé une seule fois, au chargement de page", async ({ page }) => {
  // Jeton de 10 s (moins que la marge de 60 s) : l'arrivée sur « / » après le retour de YowAuth
  // est un chargement de page, qui le renouvelle. Les requêtes parallèles (préchargements, RSC)
  // ne doivent pas déclencher de renouvellement concurrent.
  await dureeJeton(10);
  await page.goto("/connexion");
  await seConnecter(page, "awa@exemple.cm");
  await expect(page).toHaveURL("/");
  await page.waitForLoadState("load");
  const renouvellements = async () => (await journal()).journal.filter(e => e.chemin === "/api/auth/refresh").length;
  expect(await renouvellements()).toBe(1);
  const renouvele = (await cookies(page))["te_acces.0"]?.value;
  // Le jeton renouvelé dure 1 heure : les pages suivantes ne renouvellent plus.
  await page.goto("/socle");
  expect(await renouvellements()).toBe(1);
  expect((await cookies(page))["te_acces.0"]?.value).toBe(renouvele);
});

test("interface en anglais (cookie de langue)", async ({ page, context }) => {
  await context.addCookies([{ name: "te-langue", value: "en", url: "http://localhost:3107" }]);
  await page.goto("/connexion");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sign in");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
});

test("redirection après connexion : une adresse externe déguisée est ignorée", async ({ page }) => {
  // Attaque reproduite en revue : « /%09/site » devient « //site » une fois la tabulation retirée.
  // Le site pirate est intercepté : si la redirection y mène, la page « PIRATE » s'affiche.
  await page.route(url => url.hostname === "evil.example", route => route.fulfill({ status: 200, contentType: "text/html", body: "<h1>PIRATE</h1>" }));
  for (const suite of ["/%09/evil.example/x", "/%0a/evil.example/x", "%2F%2Fevil.example%2Fx", "/%5Cevil.example/x"]) {
    await page.context().clearCookies();
    await page.goto(`/connexion?suite=${suite}`);
    await seConnecter(page, "awa@exemple.cm");
    await expect(page, suite).not.toHaveURL(/\/connexion/);
    expect(new URL(page.url()).host, suite).toBe("localhost:3107");
    await expect(page.getByText("PIRATE")).toHaveCount(0);
  }
});
