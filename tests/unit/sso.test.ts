import { describe, expect, it } from "vitest";
import { SsoError, startLogin } from "@/kernel/server/yowauth-sso";
import { jetonsSso } from "@/session/jetons";
import { ConfigurationSsoManquante, configSso, ecrireAttente, erreurSso, erreurSsoSure, inviteSure, lireAttente, origineWeb } from "@/session/sso";
import { dansSecondes, jeton } from "./outils";

const ENV = {
  YOWAUTH_URL: "https://auth-dev.yowyob.com",
  YOWAUTH_REDIRECT_URI: "https://te.yowyob.com/auth/callback",
  KERNEL_CLIENT_ID: "teaching-education-web",
  KERNEL_API_KEY: "cle",
  KERNEL_BASE_URL: "https://kernel.test"
};

describe("configSso", () => {
  it("lit le portail, l'adresse de retour et l'identité du web dans l'environnement", () => {
    expect(configSso(ENV)).toEqual({
      portalUrl: "https://auth-dev.yowyob.com", kernelUrl: "https://kernel.test", clientId: "teaching-education-web",
      clientSecret: "cle", redirectUri: "https://te.yowyob.com/auth/callback"
    });
  });
  it("variable manquante : erreur qui nomme les variables, sans afficher la clé", () => {
    expect(() => configSso({ ...ENV, YOWAUTH_URL: undefined, KERNEL_API_KEY: "" })).toThrow(ConfigurationSsoManquante);
    expect(() => configSso({ ...ENV, YOWAUTH_URL: undefined })).toThrow(/YOWAUTH_URL/);
  });
  it("origine publique du web : celle de l'adresse de retour", () => {
    expect(origineWeb(configSso(ENV))).toBe("https://te.yowyob.com");
  });
});

describe("départ vers YowAuth (module Yowyob)", () => {
  it("code d'autorisation + PKCE S256, adresse de retour déclarée, state imprévisible", () => {
    const { url, pending } = startLogin(configSso(ENV), { prompt: "create" });
    const u = new URL(url);
    expect(u.origin + u.pathname).toBe("https://auth-dev.yowyob.com/authorize");
    expect(Object.fromEntries(u.searchParams)).toMatchObject({
      response_type: "code", client_id: "teaching-education-web", redirect_uri: "https://te.yowyob.com/auth/callback",
      code_challenge_method: "S256", prompt: "create", state: pending.state
    });
    expect(u.searchParams.get("code_challenge")).not.toBe(pending.verifier);
    expect(startLogin(configSso(ENV)).pending.state).not.toBe(pending.state);
  });
  it("n'accepte que les valeurs de prompt prévues", () => {
    expect(inviteSure("create")).toBe("create");
    expect(inviteSure("select_account")).toBe("select_account");
    expect(inviteSure("none")).toBeUndefined();
    expect(inviteSure("create&x=1")).toBeUndefined();
    expect(inviteSure(null)).toBeUndefined();
  });
});

describe("connexion en attente (cookie te_sso)", () => {
  it("aller-retour, avec la page où revenir", () => {
    const a = { state: "s", verifier: "v", suite: "/campus/notes" };
    expect(lireAttente(ecrireAttente(a))).toEqual(a);
  });
  it("une page de retour externe glissée dans le cookie est écartée", () => {
    expect(lireAttente(JSON.stringify({ state: "s", verifier: "v", suite: "//pirate.cm" }))).toEqual({ state: "s", verifier: "v", suite: null });
  });
  it.each([undefined, "", "pas du json", "null", JSON.stringify({ state: "s" }), JSON.stringify({ state: "", verifier: "v" })])(
    "cookie absent ou abîmé %j : aucune connexion en attente", (v) => expect(lireAttente(v)).toBeNull());
});

describe("erreurSso : message affiché après un retour qui n'aboutit pas", () => {
  it.each([
    [new SsoError("login_expired", ""), "expiree"],
    [new SsoError("invalid_state", ""), "invalide"],
    [new SsoError("invalid_grant", "", 400), "invalide"],
    [new SsoError("invalid_client", "", 401), "configuration"],
    [new SsoError("access_denied", ""), "refusee"],
    [new SsoError("token_error", "", 502), "indisponible"],
    [new ConfigurationSsoManquante("x"), "configuration"],
    [new TypeError("fetch failed"), "indisponible"]
  ] as const)("%o → %s", (e, attendu) => expect(erreurSso(e)).toBe(attendu));
  it("seuls les codes connus passent dans l'adresse de /connexion", () => {
    expect(erreurSsoSure("expiree")).toBe("expiree");
    expect(erreurSsoSure("<script>")).toBeNull();
  });
});

describe("jetonsSso : jetons rendus par YowAuth", () => {
  const base = { tenantId: "t", organizationId: null, agencyId: null, userId: "u" };
  it("reprend les durées annoncées", () => {
    expect(jetonsSso({ ...base, accessToken: "a", expiresIn: 900, refreshToken: "r", refreshExpiresIn: 1209600 }))
      .toEqual({ acces: "a", renouvellement: "r", accesExpireDans: 900, renouvellementExpireDans: 1209600 });
  });
  it("durée absente : celle du jeton (exp), et 14 jours pour le renouvellement", () => {
    const j = jeton({ exp: dansSecondes(600) });
    const r = jetonsSso({ ...base, accessToken: j, expiresIn: 0, refreshToken: null, refreshExpiresIn: null });
    expect(r.renouvellement).toBeNull();
    expect(r.accesExpireDans).toBeGreaterThan(590);
    expect(r.renouvellementExpireDans).toBe(14 * 24 * 3600);
  });
});
