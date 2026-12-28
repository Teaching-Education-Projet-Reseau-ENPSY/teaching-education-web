import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { appelKernelServeur, ErreurKernel } from "@/kernel/server/kernelServeur";

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

function fauxKernel(status: number, corps: unknown) {
  const f = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(async () => new Response(JSON.stringify(corps), { status, headers: { "content-type": "application/json" } }));
  vi.stubGlobal("fetch", f);
  return f;
}

describe("appelKernelServeur", () => {
  it("ajoute l'identité de l'application et le jeton, côté serveur uniquement", async () => {
    vi.stubEnv("KERNEL_BASE_URL", "https://kernel.test/");
    vi.stubEnv("KERNEL_CLIENT_ID", "te-web");
    vi.stubEnv("KERNEL_API_KEY", "cle-secrete");
    vi.stubEnv("KERNEL_TENANT_ID", "tenant");
    const f = fauxKernel(200, { success: true, data: { ok: 1 } });
    await appelKernelServeur("/api/auth/refresh", { corps: { refreshToken: "rt" }, jeton: "at", schema: z.object({ ok: z.number() }) });
    const [url, init] = f.mock.calls[0];
    const h = new Headers(init.headers);
    expect(url).toBe("https://kernel.test/api/auth/refresh");
    expect(h.get("X-Client-Id")).toBe("te-web");
    expect(h.get("X-Api-Key")).toBe("cle-secrete");
    expect(h.get("X-Tenant-Id")).toBe("tenant");
    expect(h.get("Authorization")).toBe("Bearer at");
    expect(JSON.parse(String(init.body))).toEqual({ refreshToken: "rt" });
  });
  it("tenant de la session (venu de YowAuth) prioritaire sur KERNEL_TENANT_ID", async () => {
    vi.stubEnv("KERNEL_TENANT_ID", "tenant-env");
    const f = fauxKernel(200, { success: true, data: {} });
    await appelKernelServeur("/api/users/me", { methode: "GET", jeton: "at", tenant: "tenant-session", schema: z.unknown() });
    expect(new Headers(f.mock.calls[0][1].headers).get("X-Tenant-Id")).toBe("tenant-session");
    await appelKernelServeur("/api/users/me", { methode: "GET", jeton: "at", schema: z.unknown() });
    expect(new Headers(f.mock.calls[1][1].headers).get("X-Tenant-Id")).toBe("tenant-env");
  });
  it("déballe l'enveloppe { success, data } et valide la réponse", async () => {
    fauxKernel(200, { success: true, data: { accessToken: "a" } });
    await expect(appelKernelServeur("/x", { schema: z.object({ accessToken: z.string() }) })).resolves.toEqual({ accessToken: "a" });
  });
  it("erreur HTTP ou success:false : ErreurKernel avec statut et code", async () => {
    fauxKernel(401, { success: false, errorCode: "INVALID_CREDENTIALS", message: "Bad credentials" });
    await expect(appelKernelServeur("/x", { schema: z.unknown() })).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });
    fauxKernel(200, { success: false, errorCode: "REFUS" });
    await expect(appelKernelServeur("/x", { schema: z.unknown() })).rejects.toBeInstanceOf(ErreurKernel);
  });
  it("réponse inattendue : 502", async () => {
    fauxKernel(200, { success: true, data: { autre: 1 } });
    await expect(appelKernelServeur("/x", { schema: z.object({ accessToken: z.string() }) })).rejects.toMatchObject({ status: 502 });
  });
  it("Kernel injoignable : 503", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    await expect(appelKernelServeur("/x", { schema: z.unknown() })).rejects.toMatchObject({ status: 503, code: "KERNEL_INJOIGNABLE" });
  });
});
