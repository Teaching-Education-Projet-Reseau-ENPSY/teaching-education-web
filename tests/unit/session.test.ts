import { afterEach, describe, expect, it, vi } from "vitest";
import { cheminApiAutorise } from "@/api/config";
import { contenuJeton, expirationJeton } from "@/session/jetons";
import { doitRenouveler, estChargementPage, estEspacePrive } from "@/session/renouvellement";
import { dansSecondes, jeton } from "./outils";

afterEach(() => vi.unstubAllEnvs());

describe("lecture du jeton (affichage seulement)", () => {
  it("lit le contenu et le temps restant", () => {
    const j = jeton({ sub: "u1", email: "a@x.cm", exp: dansSecondes(120) });
    expect(contenuJeton(j)).toMatchObject({ sub: "u1", email: "a@x.cm" });
    expect(expirationJeton(j)).toBeGreaterThan(110);
  });
  it("jeton illisible : null, sans exception", () => {
    expect(contenuJeton("pas-un-jeton")).toBeNull();
    expect(expirationJeton("a.b.c")).toBeNull();
  });
});

describe("doitRenouveler (proxy)", () => {
  const bientot = jeton({ exp: dansSecondes(30) });
  const expire = jeton({ exp: dansSecondes(-5) });
  const frais = jeton({ exp: dansSecondes(3600) });
  it("sans jeton de renouvellement : jamais", () => expect(doitRenouveler(undefined, undefined, true)).toBe(false));
  it("jeton d'accès absent : toujours", () => expect(doitRenouveler(undefined, "rt", false)).toBe(true));
  it("chargement de page : anticipe (moins de 60 s restantes)", () => {
    expect(doitRenouveler(bientot, "rt", true)).toBe(true);
    expect(doitRenouveler(frais, "rt", true)).toBe(false);
  });
  it("requête parallèle : seulement si vraiment expiré (évite les renouvellements concurrents)", () => {
    expect(doitRenouveler(bientot, "rt", false)).toBe(false);
    expect(doitRenouveler(expire, "rt", false)).toBe(true);
  });
  it("chargement de page = Sec-Fetch-Dest: document", () => {
    expect(estChargementPage(new Headers({ "sec-fetch-dest": "document" }))).toBe(true);
    expect(estChargementPage(new Headers({ "sec-fetch-dest": "empty" }))).toBe(false);
    expect(estChargementPage(new Headers())).toBe(false);
  });
});

describe("espaces privés", () => {
  it.each(["/campus", "/campus/notes", "/institution/membres", "/choix-campus", "/compte", "/consentement"])("%s exige une session", (c) => expect(estEspacePrive(c)).toBe(true));
  it.each(["/", "/catalogue", "/connexion", "/auth/callback", "/api/auth/sso/start", "/campusx", "/socle-campus"])("%s reste public", (c) => expect(estEspacePrive(c)).toBe(false));
});

describe("relais /api/te vers notre API", () => {
  it("routes /api/... seulement, sans remontée de chemin", () => {
    expect(cheminApiAutorise("api/moi")).toBe(true);
    expect(cheminApiAutorise("actuator/env")).toBe(false);
    expect(cheminApiAutorise("api/../actuator/env")).toBe(false);
  });
});
