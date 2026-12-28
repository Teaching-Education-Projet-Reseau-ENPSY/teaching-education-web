import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { apiClient } from "@/api/client";
import { ErreurAppelApi } from "@/api/erreurs";
import { cheminFermeture, cheminSortie, motifFermeture, motifSur, pageFermeture } from "@/session/fermeture";
import { adresseSortie } from "@/session/sso";

afterEach(() => { vi.unstubAllGlobals(); });

const erreur = (status: number, code: string) => new ErreurAppelApi(status, code, "");

describe("motifFermeture : erreurs de l'API qui ferment la session", () => {
  it("403 COMPTE_SUPPRIME (module comptes) et COMPTE_SUSPENDU (CU51)", () => {
    expect(motifFermeture(erreur(403, "COMPTE_SUPPRIME"))).toBe("compte-supprime");
    expect(motifFermeture(erreur(403, "COMPTE_SUSPENDU"))).toBe("compte-suspendu");
  });
  it("tout autre refus laisse la session ouverte", () => {
    expect(motifFermeture(erreur(403, "COMPTE_CAMPUS"))).toBeNull();
    expect(motifFermeture(erreur(403, "ACCES_REFUSE"))).toBeNull();
    expect(motifFermeture(erreur(401, "COMPTE_SUPPRIME"))).toBeNull();
    expect(motifFermeture(new Error("COMPTE_SUPPRIME"))).toBeNull();
  });
  it("seuls les motifs connus passent dans l'adresse", () => {
    expect(motifSur("compte-supprime")).toBe("compte-supprime");
    expect(motifSur("../admin")).toBeNull();
    expect(motifSur(null)).toBeNull();
  });
  it("route de fermeture et page d'explication", () => {
    expect(cheminSortie("compte-supprime")).toBe("/api/auth/sortie?motif=compte-supprime");
    expect(cheminFermeture("compte-supprime")).toBe("/fermeture?motif=compte-supprime");
    expect(pageFermeture("compte-suspendu")).toBe("/compte-suspendu");
  });
});

describe("adresseSortie : retour par la sortie de YowAuth", () => {
  const env = { YOWAUTH_URL: "https://auth-dev.yowyob.com", YOWAUTH_REDIRECT_URI: "https://te.yowyob.com/auth/callback", KERNEL_CLIENT_ID: "web", KERNEL_API_KEY: "cle" };
  it("ferme aussi la session du portail, puis revient sur la page voulue de notre site", () => {
    const u = new URL(adresseSortie("/compte-supprime", env));
    expect(u.origin + u.pathname).toBe("https://auth-dev.yowyob.com/logout");
    expect(u.searchParams.get("post_logout_redirect_uri")).toBe("https://te.yowyob.com/compte-supprime");
  });
  it("sans configuration SSO : la page de notre site directement", () => {
    expect(adresseSortie("/compte-supprime", {})).toBe("/compte-supprime");
  });
});

describe("apiClient (navigateur)", () => {
  function fauxNavigateur(status: number, corps: unknown) {
    const assign = vi.fn();
    vi.stubGlobal("window", { location: { assign } });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(corps), { status, headers: { "content-type": "application/json" } })));
    return assign;
  }
  it("compte supprimé : part fermer la session, et lève l'erreur pour arrêter l'écran", async () => {
    const assign = fauxNavigateur(403, { status: 403, code: "COMPTE_SUPPRIME", message: "Ce compte a été supprimé." });
    await expect(apiClient("/api/moi", { schema: z.unknown() })).rejects.toMatchObject({ code: "COMPTE_SUPPRIME" });
    expect(assign).toHaveBeenCalledWith("/api/auth/sortie?motif=compte-supprime");
  });
  it("autre erreur : levée telle quelle, sans quitter la page", async () => {
    const assign = fauxNavigateur(404, { status: 404, code: "RESSOURCE_INTROUVABLE" });
    await expect(apiClient("/api/campus/classes/x", { schema: z.unknown() })).rejects.toMatchObject({ code: "RESSOURCE_INTROUVABLE" });
    expect(assign).not.toHaveBeenCalled();
  });
});
