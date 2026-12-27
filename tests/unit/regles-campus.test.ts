import { describe, expect, it } from "vitest";
import { compterMembres, lireNouvelleRessource } from "@/features/campus/regles";

const formulaire = (champs: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(champs)) f.set(k, v);
  return f;
};

describe("lireNouvelleRessource (campus.yaml, CreerRessourceRequete)", () => {
  it("titre nettoyé, type, sans échéance : aucun champ vide envoyé", () => {
    expect(lireNouvelleRessource(formulaire({ titre: "  TD 4 ", type: "TD", echeance: "" })))
      .toEqual({ ressource: { titre: "TD 4", type: "TD" } });
  });
  it("échéance au format date", () => {
    expect(lireNouvelleRessource(formulaire({ titre: "Quiz", type: "QUIZ", echeance: "2027-01-15" })))
      .toEqual({ ressource: { titre: "Quiz", type: "QUIZ", echeance: "2027-01-15" } });
  });
  it("titre vide ou trop long, type inconnu : rien n'est envoyé", () => {
    expect(lireNouvelleRessource(formulaire({ titre: " ", type: "EXAMEN" }))).toEqual({ erreurs: ["titre", "type"] });
    expect(lireNouvelleRessource(formulaire({ titre: "x".repeat(256), type: "TD" }))).toEqual({ erreurs: ["titre"] });
    expect(lireNouvelleRessource(formulaire({ titre: "TD" }))).toEqual({ erreurs: ["type"] });
  });
  it.each(["2027-02-30", "15/01/2027", "2027-1-5", "demain"])("échéance invalide %s", (echeance) => {
    expect(lireNouvelleRessource(formulaire({ titre: "TD", type: "TD", echeance }))).toEqual({ erreurs: ["echeance"] });
  });
});

describe("compterMembres", () => {
  it("compte formateurs et étudiants, ignore les tuteurs", () => {
    expect(compterMembres([{ role: "FORMATEUR" }, { role: "ETUDIANT" }, { role: "ETUDIANT" }, { role: "TUTEUR" }]))
      .toEqual({ formateurs: 1, etudiants: 2 });
  });
});
