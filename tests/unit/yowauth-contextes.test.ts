import { afterEach, describe, expect, it, vi } from "vitest";
import { listWorkContexts, SsoError, switchWorkContext, type YowAuthSsoConfig } from "@/kernel/server/yowauth-sso";

// Écarts avec le SDK publié (revue M1 de la PR #16) : X-Tenant-Id, clientId, réponse validée.
const CONFIG: YowAuthSsoConfig = {
  portalUrl: "https://auth.test", kernelUrl: "https://kernel.test", clientId: "teaching-education-web",
  clientSecret: "cle", redirectUri: "https://te.test/auth/callback", tenantId: "11111111-1111-1111-1111-111111111111"
};
const CHOIX = { tenantId: "t", organizationId: "org-ensp", agencyId: "siege" };

function repondre(status: number, data: unknown) {
  const appel = vi.fn(async (url: URL | string, init?: RequestInit) => {
    void url; void init;
    return new Response(JSON.stringify({ success: status < 400, data }), { status, headers: { "content-type": "application/json" } });
  });
  vi.stubGlobal("fetch", appel);
  return appel;
}
afterEach(() => { vi.unstubAllGlobals(); });

describe("listWorkContexts", () => {
  it("envoie ?clientId= et X-Tenant-Id avec les en-têtes de l'application", async () => {
    const appel = repondre(200, { contexts: [] });
    await listWorkContexts(CONFIG, "jeton");
    const [url, init] = appel.mock.calls[0];
    expect(new URL(String(url)).searchParams.get("clientId")).toBe("teaching-education-web");
    expect(init?.headers).toMatchObject({ Authorization: "Bearer jeton", "X-Client-Id": "teaching-education-web", "X-Api-Key": "cle", "X-Tenant-Id": CONFIG.tenantId });
  });
  it("sans tenant configuré : pas d'en-tête X-Tenant-Id", async () => {
    const appel = repondre(200, { contexts: [] });
    await listWorkContexts({ ...CONFIG, tenantId: undefined }, "jeton");
    expect(appel.mock.calls[0][1]?.headers).not.toHaveProperty("X-Tenant-Id");
  });
});

describe("switchWorkContext", () => {
  const session = { accessToken: "a", expiresInSeconds: 3600, refreshToken: "r", refreshExpiresInSeconds: 86400 };
  it("envoie le clientId dans le corps et rend la nouvelle session", async () => {
    const appel = repondre(200, { nextStep: "DONE", selectedTenantId: "t", selectedOrganizationId: "org-ensp", selectedAgencyId: "siege", session });
    expect(await switchWorkContext(CONFIG, "jeton", CHOIX)).toEqual({
      mfaRequired: false, accessToken: "a", expiresIn: 3600, refreshToken: "r", refreshExpiresIn: 86400, tenantId: "t", organizationId: "org-ensp", agencyId: "siege"
    });
    expect(JSON.parse(String(appel.mock.calls[0][1]?.body))).toEqual({ ...CHOIX, clientId: "teaching-education-web" });
  });
  it("second facteur demandé", async () => {
    repondre(200, { nextStep: "CONFIRM_MFA", mfaToken: "m" });
    expect(await switchWorkContext(CONFIG, "jeton", CHOIX)).toEqual({ mfaRequired: true, mfaToken: "m" });
  });
  it.each([
    ["sans jeton d'accès", { selectedTenantId: "t", session: { ...session, accessToken: undefined } }],
    ["sans tenant", { session }],
    ["sans session", { selectedTenantId: "t" }],
    ["MFA sans jeton MFA", { nextStep: "CONFIRM_MFA" }],
    ["corps vide", undefined]
  ])("réponse incomplète (%s) : erreur, jamais « undefined » dans les cookies", async (_cas, data) => {
    repondre(200, data);
    await expect(switchWorkContext(CONFIG, "jeton", CHOIX)).rejects.toThrow(SsoError);
  });
});
