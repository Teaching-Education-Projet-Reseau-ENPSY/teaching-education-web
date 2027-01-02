import { describe, expect, it } from "vitest";
import { codeLisible, empreinteValide, enHexadecimal, normaliserCode, verdict } from "@/features/certification/regles";

describe("code public d'un document (CodeDocument, API)", () => {
  it("ignore tirets, espaces et casse", () => {
    expect(normaliserCode(" aaaa-bbbb cccc-DDDD-e2e7 ")).toBe("AAAABBBBCCCCDDDDE2E7");
  });
  it("refuse une longueur ou un caractère hors base 32", () => {
    expect(normaliserCode("AAAA-BBBB")).toBeNull();
    expect(normaliserCode("AAAABBBBCCCCDDDDEEE0")).toBeNull();
    expect(normaliserCode("../../etc/passwd")).toBeNull();
  });
  it("se relit par groupes de quatre", () => expect(codeLisible("AAAABBBBCCCCDDDDEEEE")).toBe("AAAA-BBBB-CCCC-DDDD-EEEE"));
});

describe("empreinte", () => {
  it("64 caractères hexadécimaux", async () => {
    const h = enHexadecimal(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("abc")));
    expect(h).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(empreinteValide(h)).toBe(true);
    expect(empreinteValide("abc")).toBe(false);
  });
});

describe("verdict (CU40)", () => {
  it("révoqué passe avant tout, puis l'altération, puis l'état de l'émetteur", () => {
    expect(verdict({ etat: "REVOQUE", integrite: null, etatEmetteur: "SUSPENDUE" })).toBe("revoque");
    expect(verdict({ etat: "VALIDE", integrite: "ALTEREE", etatEmetteur: "REVOQUEE" })).toBe("altere");
    expect(verdict({ etat: "VALIDE", integrite: "INTACTE", etatEmetteur: "REVOQUEE" })).toBe("emetteurRevoque");
    expect(verdict({ etat: "VALIDE", integrite: "INTACTE", etatEmetteur: "SUSPENDUE" })).toBe("emetteurSuspendu");
    expect(verdict({ etat: "VALIDE", integrite: "INTACTE", etatEmetteur: "VERIFIEE" })).toBe("valide");
  });
});
