import { describe, expect, it } from "vitest";
import { SsoError, startLogin } from "@/kernel/server/yowauth-sso";
import { jetonsSso } from "@/session/jetons";
import type { WorkContext } from "@/kernel/server/yowauth-sso";
import { ConfigurationSsoManquante, choixDuContexte, configSso, contexteDeLInstitution, ecrireAttente, organisationReliee, erreurSso, erreurSsoSure, inviteSure, lireAttente, origineWeb } from "@/session/sso";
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
    expect(lireAttente(ecrireAttente({ state: "s", verifier: "v", suite: null, institution: "22222222-bbbb-4bbb-8bbb-000000000002" }))?.institution).toBe("22222222-bbbb-4bbb-8bbb-000000000002");
    expect(lireAttente(JSON.stringify({ state: "s", verifier: "v", institution: "../x" }))).toEqual({ state: "s", verifier: "v", suite: null });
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

const contexte = (o: Partial<WorkContext>): WorkContext => ({
  tenantId: "t", organizationId: "org-isl", organizationName: "ISL", organizationCode: "ISL", organizationWide: false,
  agencies: [{ agencyId: "annexe", code: "ANX", name: "Annexe", headquarter: false }, { agencyId: "siege", code: "SIE", name: "Siège", headquarter: true }],
  eligible: true, reason: null, current: false, ...o
});

describe("contexteDeLInstitution", () => {
  const contextes = [contexte({}), contexte({ organizationId: "org-ensp", organizationCode: "ENSP" })];
  it("retrouve l'organisation par son identifiant Kernel", () => {
    expect(contexteDeLInstitution(contextes, { organisationKernelId: "org-ensp" })?.organizationId).toBe("org-ensp");
  });
  it("jamais par le code : institution non reliée, aucun contexte", () => {
    expect(organisationReliee({ organisationKernelId: null })).toBeNull();
    expect(organisationReliee({ organisationKernelId: "  " })).toBeNull();
    expect(organisationReliee({})).toBeNull();
    expect(contexteDeLInstitution(contextes, { organisationKernelId: null })).toBeNull();
  });
  it("organisation inconnue ou non abonnée : aucun contexte", () => {
    expect(contexteDeLInstitution(contextes, { organisationKernelId: "org-autre" })).toBeNull();
    expect(contexteDeLInstitution([contexte({ eligible: false, reason: "NOT_SUBSCRIBED" })], { organisationKernelId: "org-isl" })).toBeNull();
  });
});

describe("choixDuContexte", () => {
  it("organisation à agences : le siège, sinon la première agence", () => {
    expect(choixDuContexte(contexte({}))).toEqual({ tenantId: "t", organizationId: "org-isl", agencyId: "siege" });
    expect(choixDuContexte(contexte({ agencies: [{ agencyId: "a1", code: "A1", name: "A1", headquarter: false }] })).agencyId).toBe("a1");
  });
  it("organisation entière : pas d'agence", () => {
    expect(choixDuContexte(contexte({ organizationWide: true })).agencyId).toBeNull();
  });
});
