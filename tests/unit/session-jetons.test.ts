import { afterEach, describe, expect, it, vi } from "vitest";
import { cookiesSession, ecritureAcces, lireAcces, MORCEAUX_MAX, TAILLE_MORCEAU, type LecteurCookies } from "@/session/cookies";
import type { Jetons } from "@/session/jetons";
import { DUREE_RESULTAT_MS, oublierRenouvellements, RenouvellementRefuse, renouvelerUneFois } from "@/session/renouvellement-unique";

const magasin = (valeurs: Record<string, string>): LecteurCookies => ({
  get: nom => (nom in valeurs ? { value: valeurs[nom] } : undefined),
  getAll: () => Object.entries(valeurs).map(([name, value]) => ({ name, value }))
});

describe("jeton d'accès découpé en cookies", () => {
  it("découpe en morceaux de 3 500 caractères et recolle à l'identique", () => {
    const jeton = "a".repeat(TAILLE_MORCEAU * 3 + 120);
    const { aPoser, aEffacer } = ecritureAcces(jeton, magasin({}));
    expect(aPoser.map(m => m.nom)).toEqual(["te_acces.0", "te_acces.1", "te_acces.2", "te_acces.3"]);
    expect(aPoser.every(m => m.valeur.length <= TAILLE_MORCEAU)).toBe(true);
    expect(aEffacer).toEqual([]);
    expect(lireAcces(magasin(Object.fromEntries(aPoser.map(m => [m.nom, m.valeur]))))).toBe(jeton);
  });

  it("jeton plus court : les morceaux en trop et l'ancien cookie te_acces sont effacés", () => {
    const existants = magasin({ te_acces: "ancien", "te_acces.0": "x", "te_acces.1": "y", "te_acces.2": "z", te_renouvellement: "rt" });
    const { aPoser, aEffacer } = ecritureAcces("court", existants);
    expect(aPoser).toEqual([{ nom: "te_acces.0", valeur: "court" }]);
    expect(aEffacer.sort()).toEqual(["te_acces", "te_acces.1", "te_acces.2"]);
  });

  it("morceau manquant au milieu : pas de jeton tronqué, la session sera renouvelée", () => {
    const plein = "a".repeat(TAILLE_MORCEAU);
    expect(lireAcces(magasin({ "te_acces.0": plein, "te_acces.2": "fin" }))).toBe(plein);
    expect(lireAcces(magasin({ "te_acces.0": "court", "te_acces.1": "suite" }))).toBeUndefined();
  });

  it("lit encore l'ancien cookie te_acces, et refuse un jeton démesuré", () => {
    expect(lireAcces(magasin({ te_acces: "ancien" }))).toBe("ancien");
    expect(lireAcces(magasin({}))).toBeUndefined();
    expect(() => ecritureAcces("a".repeat(TAILLE_MORCEAU * MORCEAUX_MAX + 1), magasin({}))).toThrow(/trop long/);
  });

  it("déconnexion : tous les morceaux présents sont effacés avec la session", () => {
    const c = cookiesSession(magasin({ "te_acces.0": "a", "te_acces.4": "b", "te-langue": "fr", te_accesoire: "x" }));
    expect(c).toEqual(expect.arrayContaining(["te_acces", "te_renouvellement", "te_institution", "te_tenant", "te_acces.0", "te_acces.4"]));
    expect(c).not.toContain("te-langue");
    expect(c).not.toContain("te_accesoire");
  });
});

describe("un seul renouvellement à la fois", () => {
  afterEach(() => {
    oublierRenouvellements();
    vi.useRealTimers();
  });
  const jetons = (n: number): Jetons => ({ acces: `acces-${n}`, renouvellement: `rt-${n}`, accesExpireDans: 900, renouvellementExpireDans: 86400 });
  const refus = (e: unknown) => e instanceof Error && e.message === "refus";

  it("requêtes simultanées : un seul appel au Kernel, mêmes jetons pour toutes", async () => {
    let fin!: (j: Jetons) => void;
    const appel = vi.fn(() => new Promise<Jetons>(r => (fin = r)));
    const a = renouvelerUneFois("rt-0", appel, refus);
    const b = renouvelerUneFois("rt-0", appel, refus);
    fin(jetons(1));
    expect(await a).toEqual(jetons(1));
    expect(await b).toEqual(jetons(1));
    expect(appel).toHaveBeenCalledTimes(1);
  });

  it("requête partie avec l'ancien cookie juste après : reprend le résultat, sans rappeler le Kernel", async () => {
    const appel = vi.fn(async () => jetons(1));
    await renouvelerUneFois("rt-0", appel, refus);
    expect(await renouvelerUneFois("rt-0", appel, refus)).toEqual(jetons(1));
    expect(appel).toHaveBeenCalledTimes(1);
  });

  it("résultat oublié après la fenêtre : le Kernel est rappelé", async () => {
    vi.useFakeTimers();
    const appel = vi.fn(async () => jetons(1));
    await renouvelerUneFois("rt-0", appel, refus);
    vi.advanceTimersByTime(DUREE_RESULTAT_MS + 1);
    await renouvelerUneFois("rt-0", appel, refus);
    expect(appel).toHaveBeenCalledTimes(2);
  });

  it("refus retenu : la deuxième présentation du jeton est reconnue sans appel", async () => {
    const appel = vi.fn(async () => { throw new Error("refus"); });
    await expect(renouvelerUneFois("rt-0", appel, refus)).rejects.toMatchObject({ deja: false });
    const e = await renouvelerUneFois("rt-0", appel, refus).catch((x: unknown) => x);
    expect(e).toBeInstanceOf(RenouvellementRefuse);
    expect(e).toMatchObject({ deja: true });
    expect(appel).toHaveBeenCalledTimes(1);
  });

  it("Kernel injoignable : erreur relancée telle quelle et non retenue", async () => {
    const appel = vi.fn().mockRejectedValueOnce(new Error("panne")).mockResolvedValueOnce(jetons(2));
    await expect(renouvelerUneFois("rt-0", appel, refus)).rejects.toThrow("panne");
    expect(await renouvelerUneFois("rt-0", appel, refus)).toEqual(jetons(2));
  });

  it("jetons différents : renouvellements indépendants", async () => {
    const appel = vi.fn(async () => jetons(1));
    await renouvelerUneFois("rt-a", appel, refus);
    await renouvelerUneFois("rt-b", appel, refus);
    expect(appel).toHaveBeenCalledTimes(2);
  });
});
