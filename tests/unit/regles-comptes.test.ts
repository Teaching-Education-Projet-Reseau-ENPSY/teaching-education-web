import { describe, expect, it } from "vitest";
import { accueilCampus, confirmationSuppressionValide, destinationApresConnexion, suiteSure } from "@/features/comptes/regles";

describe("confirmationSuppressionValide (CU02, 3a)", () => {
  it("le mot demandé, aux espaces et à la casse près", () => {
    expect(confirmationSuppressionValide("SUPPRIMER", "SUPPRIMER")).toBe(true);
    expect(confirmationSuppressionValide("  supprimer ", "SUPPRIMER")).toBe(true);
  });
  it.each(["", "oui", "SUPPRIME", "SUPPRIMER MON COMPTE", null, undefined, 1])("refuse %j", (v) => {
    expect(confirmationSuppressionValide(v, "SUPPRIMER")).toBe(false);
  });
});

describe("suiteSure : redirection après connexion", () => {
  it("accepte une adresse interne", () => {
    expect(suiteSure("/campus/notes?semestre=1")).toBe("/campus/notes?semestre=1");
  });
  it.each([
    "//site-pirate.cm", "/\\site-pirate.cm", "\\\\x.com", "\\x.com", "https://site-pirate.cm", "campus", "",
    // Tabulation et retour à la ligne : le navigateur les retire, « /\t/x.com » devient « //x.com ».
    "/\t/x.com", "/\n/x.com", "/\r/x.com", "/\t\t/x.com",
    // Forme encodée telle qu'elle arrive dans l'URL (avant décodage par Next).
    decodeURIComponent("/%09/x.com"), decodeURIComponent("/%0a/x.com"),
    undefined, null, 42
  ])("refuse %j (redirection ouverte)", (valeur) => {
    expect(suiteSure(valeur)).toBeNull();
  });
  it("« %09 » encore encodé reste un chemin de notre site (le navigateur ne retire que la vraie tabulation)", () => {
    expect(suiteSure("/%09/x.com")).toBe("/%09/x.com");
  });
  it("garde la requête et l'ancre d'une adresse interne", () => {
    expect(suiteSure("/campus/notes?s=1#ue2")).toBe("/campus/notes?s=1#ue2");
  });
});

describe("accueilCampus : page d'arrivée selon le rôle", () => {
  it("étudiant d'abord, puis formateur, puis administrateur", () => {
    expect(accueilCampus(["ADMINISTRATEUR", "ETUDIANT"])).toBe("/campus");
    expect(accueilCampus(["FORMATEUR", "ADMINISTRATEUR"])).toBe("/campus/formateur");
    expect(accueilCampus(["ADMINISTRATEUR"])).toBe("/institution");
  });
});

describe("destinationApresConnexion (retour de YowAuth)", () => {
  const isl = { institutionId: "isl", roles: ["ETUDIANT" as const] };
  const ensp = { institutionId: "ensp", roles: ["ADMINISTRATEUR" as const] };

  it("compte campus d'une seule institution : son accueil, institution retenue", () => {
    expect(destinationApresConnexion([isl], false, null)).toEqual({ chemin: "/campus", institutionId: "isl" });
    expect(destinationApresConnexion([ensp], false, "/institution/membres")).toEqual({ chemin: "/institution/membres", institutionId: "ensp" });
  });
  it("plusieurs institutions : choix du campus, en gardant la page demandée", () => {
    expect(destinationApresConnexion([isl, ensp], false, "/campus/notes")).toEqual({ chemin: "/choix-campus?suite=%2Fcampus%2Fnotes" });
  });
  it("une appartenance sans rôle ne compte pas", () => {
    expect(destinationApresConnexion([{ institutionId: "x", roles: [] }], false, null)).toEqual({ chemin: "/" });
  });
  it("compte public sans consentement : page de consentement d'abord", () => {
    expect(destinationApresConnexion([], true, "/compte")).toEqual({ chemin: "/consentement?suite=%2Fcompte" });
    expect(destinationApresConnexion([], true, null)).toEqual({ chemin: "/consentement" });
  });
  it("compte public qui a consenti, ou API injoignable : page demandée ou accueil", () => {
    expect(destinationApresConnexion([], false, "/compte")).toEqual({ chemin: "/compte" });
    expect(destinationApresConnexion(null, false, null)).toEqual({ chemin: "/" });
  });
  it("le consentement ne s'applique pas à un compte campus", () => {
    expect(destinationApresConnexion([isl], true, null)).toEqual({ chemin: "/campus", institutionId: "isl" });
  });
});
