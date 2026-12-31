import { describe, expect, it } from "vitest";
import { accueilCampus, confirmationSuppressionValide, destinationApresConnexion, identifiantExportValide, lienTelechargementSur, lireRefusExport, refusExport, suiteSure, tailleLisible } from "@/features/comptes/regles";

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
  it("campus choisi avant le second facteur : repris s'il appartient toujours au compte", () => {
    expect(destinationApresConnexion([isl, ensp], false, "/institution", "ensp")).toEqual({ chemin: "/institution", institutionId: "ensp" });
    expect(destinationApresConnexion([isl, ensp], false, null, "inconnu")).toEqual({ chemin: "/choix-campus" });
  });
});

describe("export des données (CU02, étapes 3-4)", () => {
  it("traduit les codes du contrat en refus affichables", () => {
    expect(refusExport("EXPORT_NON_PRET", 409)).toBe("nonPret");
    expect(refusExport("EXPORT_ECHEC", 409)).toBe("echec");
    expect(refusExport("EXPORT_EXPIRE", 410)).toBe("expire");
    expect(refusExport("RESSOURCE_INTROUVABLE", 404)).toBe("introuvable");
    expect(refusExport(undefined, 410)).toBe("expire");
    expect(refusExport("ERREUR", 500)).toBe("indisponible");
  });
  it("ne lit que les refus connus dans l'adresse du profil", () => {
    expect(lireRefusExport("expire")).toBe("expire");
    expect(lireRefusExport(["expire"])).toBeNull();
    expect(lireRefusExport("<script>")).toBeNull();
    expect(lireRefusExport(undefined)).toBeNull();
  });
  it("n'accepte qu'un UUID comme identifiant d'archive", () => {
    expect(identifiantExportValide("0f8fad5b-d9cb-469f-a165-70867728950e")).toBe(true);
    for (const v of ["", "abc", "../moi", "0f8fad5b-d9cb-469f-a165-70867728950e/../x", null, 1]) expect(identifiantExportValide(v)).toBe(false);
  });
  it("n'accepte qu'un lien vers l'origine de TE_API_URL", () => {
    const api = "https://api.exemple.cm";
    expect(lienTelechargementSur("https://api.exemple.cm/a?b=1", api)?.pathname).toBe("/a");
    expect(lienTelechargementSur("http://localhost:8080/a", "http://localhost:8080")).not.toBeNull();
    expect(lienTelechargementSur("https://API.exemple.cm:443/a", api)).not.toBeNull();
    for (const autre of ["https://pirate.exemple.cm/a", "http://api.exemple.cm/a", "https://api.exemple.cm:8443/a", "https://api.exemple.cm.pirate.cm/a",
      "https://moi:secret@api.exemple.cm/a", "file:///etc/passwd", "/relatif"]) expect(lienTelechargementSur(autre, api), autre).toBeNull();
    expect(lienTelechargementSur("https://api.exemple.cm/a", "pas une adresse")).toBeNull();
  });
  it("affiche une taille lisible", () => {
    expect(tailleLisible(512, "fr")).toBe("512 o");
    expect(tailleLisible(2150, "fr")).toBe("2,1 Ko");
    expect(tailleLisible(15 * 1024 * 1024, "en")).toBe("15 MB");
  });
});

