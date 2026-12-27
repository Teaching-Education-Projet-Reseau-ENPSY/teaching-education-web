import { describe, expect, it } from "vitest";
import { adresseRecherche, lireRecherche, nombreFiltres, prixAffiche } from "@/features/catalogue/regles";

describe("lireRecherche (CU26, paramètres de catalogue.yaml)", () => {
  it("garde les valeurs du contrat, nettoyées ; page affichée à partir de 1", () => {
    expect(lireRecherche({ q: "  python ", categorie: "Informatique", niveau: "DEBUTANT", langue: "FR", diffusion: "PUBLIC_PAYANT", page: "3" }))
      .toEqual({ q: "python", categorie: "Informatique", niveau: "DEBUTANT", langue: "fr", diffusion: "PUBLIC_PAYANT", page: 2 });
  });
  it("ignore ce que l'API refuserait plutôt que d'échouer", () => {
    expect(lireRecherche({ niveau: "EXPERT", langue: "fra", diffusion: "PRIVE_CAMPUS", page: "-1" })).toEqual({ page: 0 });
    expect(lireRecherche({ page: "abc" })).toEqual({ page: 0 });
    expect(lireRecherche({ q: "x".repeat(300) }).q).toHaveLength(200);
    expect(lireRecherche({ q: ["a", "b"] }).q).toBe("a");
  });
});

describe("adresseRecherche", () => {
  const r = lireRecherche({ q: "compta", categorie: "Gestion", page: "2" });
  it("changer un filtre ramène à la première page", () => {
    expect(adresseRecherche(r, { niveau: "AVANCE" })).toBe("/catalogue?q=compta&categorie=Gestion&niveau=AVANCE");
  });
  it("page suivante, retrait d'un filtre, recherche vide", () => {
    expect(adresseRecherche(r, { page: 2 })).toBe("/catalogue?q=compta&categorie=Gestion&page=3");
    expect(adresseRecherche(r, { categorie: undefined })).toBe("/catalogue?q=compta");
    expect(adresseRecherche({ page: 0 })).toBe("/catalogue");
  });
  it("encode les caractères spéciaux", () => {
    expect(adresseRecherche({ q: "C++ & réseaux", page: 0 })).toBe("/catalogue?q=C%2B%2B+%26+r%C3%A9seaux");
  });
  it("compte les filtres actifs, sans les mots-clés", () => {
    expect(nombreFiltres(lireRecherche({ q: "x", niveau: "AVANCE", langue: "en" }))).toBe(2);
  });
});

describe("prixAffiche (vente.yaml, OffreReponse)", () => {
  it("gratuit, prix complet, ou pas encore en vente", () => {
    expect(prixAffiche("PUBLIC_GRATUIT", null)).toEqual({ type: "gratuit" });
    expect(prixAffiche("PUBLIC_PAYANT", { enVente: true, prixComplet: 15000 })).toEqual({ type: "prix", montant: 15000 });
    expect(prixAffiche("PUBLIC_PAYANT", { enVente: false, prixComplet: 15000 })).toEqual({ type: "indisponible" });
    expect(prixAffiche("PUBLIC_PAYANT", null)).toEqual({ type: "indisponible" });
  });
});
