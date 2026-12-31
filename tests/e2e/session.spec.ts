import { expect, type BrowserContext, type Page, test } from "@playwright/test";
import { avecFauxServices, cookies, journal, renouvellement, seConnecter } from "./outils";

/**
 * Session : rotation des jetons de renouvellement (un seul renouvellement à la fois) et jeton
 * d'accès du Kernel de plus de 4 Ko, découpé en cookies te_acces.0, te_acces.1…
 */
avecFauxServices();

const SITE = "http://localhost:3107";
const TAILLE_MORCEAU = 3500;
const renouvellements = async () => (await journal()).journal.filter(e => e.chemin === "/api/auth/refresh").length;

async function connecter(page: Page) {
  await page.goto("/connexion");
  await seConnecter(page, "awa@exemple.cm");
  await expect(page).toHaveURL("/");
}

/** Jeton d'accès recollé depuis les cookies du navigateur. */
async function jetonAcces(page: Page) {
  const c = await cookies(page);
  const morceaux = Object.keys(c).filter(n => /^te_acces\.\d+$/.test(n)).sort((a, b) => Number(a.split(".")[1]) - Number(b.split(".")[1]));
  return { morceaux, jeton: morceaux.map(n => c[n].value).join("") };
}

/** Remplace le jeton d'accès du navigateur par le même, expiré depuis une minute (le faux Kernel ne signe pas). */
async function expirerAcces(page: Page, context: BrowserContext) {
  const { morceaux, jeton } = await jetonAcces(page);
  const [entete, contenu] = jeton.split(".");
  const c = JSON.parse(Buffer.from(contenu, "base64url").toString());
  const expire = `${entete}.${Buffer.from(JSON.stringify({ ...c, exp: Math.floor(Date.now() / 1000) - 60 })).toString("base64url")}.sig`;
  await context.clearCookies({ name: /^te_acces\./ });
  const nouveaux = [];
  for (let i = 0; i * TAILLE_MORCEAU < expire.length; i++) nouveaux.push({ name: `te_acces.${i}`, value: expire.slice(i * TAILLE_MORCEAU, (i + 1) * TAILLE_MORCEAU), url: SITE, httpOnly: true, sameSite: "Lax" as const });
  await context.addCookies(nouveaux);
  return morceaux.length;
}

const expireDans = (jeton: string) => JSON.parse(Buffer.from(jeton.split(".")[1], "base64url").toString()).exp - Date.now() / 1000;

test("deux requêtes en même temps avec un jeton expiré : un seul renouvellement, pas de déconnexion", async ({ page, context }) => {
  await connecter(page);
  const ancien = (await cookies(page)).te_renouvellement.value;
  await expirerAcces(page, context);
  await renouvellement({ delai: 500 }); // les deux requêtes se croisent pendant le renouvellement

  const statuts = await page.evaluate(() => Promise.all([0, 1].map(() => fetch("/api/te/api/moi").then(r => r.status))));
  expect(statuts).toEqual([200, 200]);
  expect(await renouvellements()).toBe(1);

  // Le nouveau jeton de renouvellement est enregistré ; l'ancien, révoqué par le Kernel, n'est plus présenté.
  const c = await cookies(page);
  expect(c.te_renouvellement.value).not.toBe(ancien);
  expect(expireDans((await jetonAcces(page)).jeton)).toBeGreaterThan(3000);
  await page.goto("/compte");
  await expect(page).toHaveURL("/compte");
  expect(await renouvellements()).toBe(1);
});

test("requête partie avec un jeton déjà renouvelé par un autre onglet : la page reprend le plus récent", async ({ page, context, request }) => {
  await connecter(page);
  const ancien = (await cookies(page)).te_renouvellement.value;
  await page.goto("about:blank"); // plus de préchargement de la page ouverte pendant le test
  // L'autre onglet a renouvelé : le Kernel a révoqué l'ancien jeton, le navigateur a le nouveau.
  const recent = `${ancien.split("!")[0]}!autre-onglet`;
  await renouvellement({ revoquer: [ancien] });
  await context.addCookies([{ name: "te_renouvellement", value: recent, url: SITE, httpOnly: true, sameSite: "Lax" }]);
  await expirerAcces(page, context);

  // Chargement de page parti avec les anciens cookies, avant la mise à jour du navigateur.
  const vieux = (await context.cookies()).map(c => `${c.name}=${c.name === "te_renouvellement" ? ancien : c.value}`).join("; ");
  const r = await request.get("/compte", { headers: { cookie: vieux, "sec-fetch-dest": "document" }, maxRedirects: 0 });
  // Refusé, mais la session n'est pas fermée : la page est rechargée, sans toucher aux cookies.
  expect(r.status()).toBe(307);
  expect(new URL(r.headers().location, SITE).pathname).toBe("/compte");
  expect(r.headersArray().filter(h => h.name.toLowerCase() === "set-cookie")).toEqual([]);
  expect(await renouvellements()).toBe(1);

  // Le rechargement part avec les cookies à jour du navigateur : la session continue.
  await page.goto("/compte");
  await expect(page).toHaveURL("/compte");
  expect(await renouvellements()).toBe(2);
  const c = await cookies(page);
  expect(c.te_renouvellement.value).not.toBe(recent);
  expect(c.te_renouvellement.value).not.toBe(ancien);
});

test("jeton de renouvellement refusé pour de bon : la session est fermée sans rappeler le Kernel", async ({ page, context }) => {
  await connecter(page);
  await renouvellement({ revoquer: [(await cookies(page)).te_renouvellement.value] });
  await page.goto("about:blank");
  await expirerAcces(page, context);

  await page.goto("/compte");
  await expect(page).toHaveURL(/\/connexion\?suite=%2Fcompte$/);
  expect(Object.keys(await cookies(page)).filter(n => n.startsWith("te_"))).toEqual([]);
  // Le rechargement qui suit le refus ne rappelle pas le Kernel avec le même jeton.
  expect(await renouvellements()).toBe(1);
});

test("jeton d'accès de 12 Ko : découpé en cookies httpOnly, recollé à la lecture, morceaux en trop effacés", async ({ page, context }) => {
  await renouvellement({ rembourrage: 9000 });
  await connecter(page);
  const { morceaux, jeton } = await jetonAcces(page);
  expect(jeton.length).toBeGreaterThan(12_000);
  expect(morceaux).toEqual(["te_acces.0", "te_acces.1", "te_acces.2", "te_acces.3"]);
  const c = await cookies(page);
  for (const nom of morceaux) {
    expect(c[nom].httpOnly, nom).toBe(true);
    expect(c[nom].sameSite, nom).toBe("Lax");
    expect(c[nom].value.length, nom).toBeLessThanOrEqual(TAILLE_MORCEAU);
  }

  // La session tient : identité lue dans le jeton recollé, jeton entier envoyé à notre API, aucun renouvellement.
  await page.goto("/compte");
  await expect(page).toHaveURL("/compte");
  expect(await page.evaluate(async () => (await fetch("/api/te/api/moi")).status)).toBe(200);
  expect((await journal()).journal.filter(e => e.service === "api").at(-1)?.tailleJeton).toBe(jeton.length);
  expect(await renouvellements()).toBe(0);

  // Le jeton suivant est court : un seul morceau, les anciens morceaux 1 à 3 sont effacés.
  await expirerAcces(page, context);
  await renouvellement({ rembourrage: 0 });
  await page.goto("/compte");
  await expect(page).toHaveURL("/compte");
  expect(await renouvellements()).toBe(1);
  expect((await jetonAcces(page)).morceaux).toEqual(["te_acces.0"]);

  // Déconnexion : plus aucun morceau.
  await page.getByRole("button", { name: /Mon compte/ }).click();
  await page.getByRole("menuitem", { name: "Se déconnecter" }).click();
  await expect(page).toHaveURL("/");
  expect(Object.keys(await cookies(page)).filter(n => n.startsWith("te_"))).toEqual([]);
});
