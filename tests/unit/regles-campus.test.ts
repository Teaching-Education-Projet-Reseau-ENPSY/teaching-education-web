import { describe, expect, it } from "vitest";
import { compterMembres, lireNouveauMembre, lireNouveauProgramme, lireNouvelleClasse, lireNouvelleMatiere, lireNouvelleRessource, lireNouvelleUe, lireNouvelleVersion, refusConnu, transitionsPermises } from "@/features/campus/regles";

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

describe("lireNouvelleClasse (CreerClasseRequete)", () => {
  const PROGRAMME = "33333333-cccc-4ccc-8ccc-000000000001";
  it("nom et année nettoyés ; sans programme, le champ n'est pas envoyé", () => {
    expect(lireNouvelleClasse(formulaire({ nom: " L3 Réseaux ", anneeAcademique: "2026-2027 ", programmeId: "" })))
      .toEqual({ classe: { nom: "L3 Réseaux", anneeAcademique: "2026-2027" } });
  });
  it("programme rattaché", () => {
    expect(lireNouvelleClasse(formulaire({ nom: "L3", anneeAcademique: "2026-2027", programmeId: PROGRAMME })))
      .toEqual({ classe: { nom: "L3", anneeAcademique: "2026-2027", programmeId: PROGRAMME } });
  });
  it("champs requis, longueurs du contrat, programme non UUID", () => {
    expect(lireNouvelleClasse(formulaire({}))).toEqual({ erreurs: ["nom", "anneeAcademique"] });
    expect(lireNouvelleClasse(formulaire({ nom: "x".repeat(256), anneeAcademique: "y".repeat(51), programmeId: "p-1" })))
      .toEqual({ erreurs: ["nom", "anneeAcademique", "programmeId"] });
  });
});

describe("lireNouveauMembre (AjouterMembreRequete)", () => {
  it("identifiant nettoyé et rôle", () => {
    expect(lireNouveauMembre(formulaire({ utilisateurId: " u-1234 ", role: "ETUDIANT" }))).toEqual({ membre: { utilisateurId: "u-1234", role: "ETUDIANT" } });
  });
  it("identifiant vide ou trop long, rôle inconnu", () => {
    expect(lireNouveauMembre(formulaire({ utilisateurId: "", role: "ADMINISTRATEUR" }))).toEqual({ erreurs: ["utilisateurId", "role"] });
    expect(lireNouveauMembre(formulaire({ utilisateurId: "u".repeat(65), role: "TUTEUR" }))).toEqual({ erreurs: ["utilisateurId"] });
  });
});

describe("refusConnu", () => {
  it("garde les refus métier de l'API, pas les autres codes", () => {
    expect(refusConnu("MEMBRE_EXISTANT")).toBe("MEMBRE_EXISTANT");
    expect(refusConnu("ACCES_REFUSE")).toBeNull();
  });
});

describe("programmes : formulaires (ProgrammeController)", () => {
  it("programme : intitulé et année requis", () => {
    expect(lireNouveauProgramme(formulaire({ intitule: " Licence ", annee: "2026-2027" }))).toEqual({ programme: { intitule: "Licence", annee: "2026-2027" } });
    expect(lireNouveauProgramme(formulaire({}))).toEqual({ erreurs: ["intitule", "annee"] });
  });
  it("UE : crédits entiers, au moins 1", () => {
    expect(lireNouvelleUe(formulaire({ code: "RES201", intitule: "Routage", credits: "4" }))).toEqual({ ue: { code: "RES201", intitule: "Routage", credits: 4 } });
    for (const credits of ["0", "2.5", "", "abc"]) {
      expect(lireNouvelleUe(formulaire({ code: "X", intitule: "Y", credits }))).toEqual({ erreurs: ["credits"] });
    }
    expect(lireNouvelleUe(formulaire({ code: "x".repeat(51), intitule: "", credits: "3" }))).toEqual({ erreurs: ["code", "intitule"] });
  });
  it("matière : coefficient avec virgule française, au moins 0,01 ; formateur facultatif", () => {
    expect(lireNouvelleMatiere(formulaire({ intitule: "OSPF", coefficient: "1,5", formateurId: "" }))).toEqual({ matiere: { intitule: "OSPF", coefficient: 1.5 } });
    expect(lireNouvelleMatiere(formulaire({ intitule: "BGP", coefficient: "2", formateurId: " u-formateur " })))
      .toEqual({ matiere: { intitule: "BGP", coefficient: 2, formateurId: "u-formateur" } });
    for (const coefficient of ["0", "0.001", "-1", "", "deux"]) {
      expect(lireNouvelleMatiere(formulaire({ intitule: "X", coefficient }))).toEqual({ erreurs: ["coefficient"] });
    }
  });
  it("inscription : une inscription annulée est définitive", () => {
    expect(transitionsPermises("ACTIVE")).toEqual(["SUSPENDUE", "ANNULEE"]);
    expect(transitionsPermises("SUSPENDUE")).toEqual(["ACTIVE", "ANNULEE"]);
    expect(transitionsPermises("ANNULEE")).toEqual([]);
  });
});

describe("lireNouvelleVersion (campus.yaml, NouvelleVersionRequete)", () => {
  const origine = { intitule: "Licence Réseaux", annee: "2026-2027" };
  it("n'envoie que ce qui change", () => {
    expect(lireNouvelleVersion(formulaire({ intitule: " Licence Réseaux ", annee: "2027-2028" }), origine)).toEqual({ corps: { annee: "2027-2028" } });
    expect(lireNouvelleVersion(formulaire({ intitule: "", annee: "" }), origine)).toEqual({ corps: {} });
    expect(lireNouvelleVersion(formulaire({ intitule: "Licence Réseaux et Télécoms", annee: "2026-2027" }), origine))
      .toEqual({ corps: { intitule: "Licence Réseaux et Télécoms" } });
  });
  it("refuse les champs trop longs", () => {
    expect(lireNouvelleVersion(formulaire({ intitule: "x".repeat(256), annee: "y".repeat(51) }), origine)).toEqual({ erreurs: ["intitule", "annee"] });
  });
});

describe("refus d'une inscription en double", () => {
  it("INSCRIPTION_EXISTANTE et ETUDIANT_DEJA_INSCRIT sont tous deux connus", () => {
    expect(refusConnu("INSCRIPTION_EXISTANTE")).toBe("INSCRIPTION_EXISTANTE");
    expect(refusConnu("ETUDIANT_DEJA_INSCRIT")).toBe("ETUDIANT_DEJA_INSCRIT");
    expect(refusConnu("VERSION_PROGRAMME_EXISTANTE")).toBe("VERSION_PROGRAMME_EXISTANTE");
  });
});

