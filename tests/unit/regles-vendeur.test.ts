import { describe, expect, it } from "vitest";
import type { Version } from "@/features/vendeur/api-vendeur";
import {
  adresseListe, controlerFichier, diffusionModifiable, droitPossible, elementsManquants, lienValide, lireContenu, lireDescriptif, lireFiltreCours, lireUnite, modifiable, peutEvoluer, uniteChangee
} from "@/features/vendeur/regles";

const formulaire = (o: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(o)) f.set(k, v); return f; };

describe("descriptif (CreerCoursRequete, DescriptifRequete)", () => {
  it("n'envoie que ce qui est rempli", () => {
    expect(lireDescriptif(formulaire({ titre: "  Python ", description: "", langue: "fr", categorie: "Analyse  de données", niveau: "" })))
      .toEqual({ descriptif: { titre: "Python", langue: "fr", categorie: "Analyse de données" } });
  });
  it("dit chaque champ hors contrat", () => {
    expect(lireDescriptif(formulaire({ titre: "", description: "x".repeat(4001), langue: "fra", categorie: "x".repeat(61) })))
      .toEqual({ erreurs: ["titre", "description", "langue", "categorie"] });
  });
});

describe("unité (UniteRequete)", () => {
  it("le téléchargement n'a de sens que pour un fichier", () => {
    expect(lireUnite(formulaire({ titre: "A", type: "TEXTE", telechargeable: "on", obligatoire: "on" })))
      .toEqual({ unite: { titre: "A", type: "TEXTE", obligatoire: true, telechargeable: false, apercu: false } });
  });
  it("refuse un quiz en aperçu et un nombre invalide", () => {
    expect(lireUnite(formulaire({ titre: "A", type: "QUIZ", apercu: "on", nombreElements: "1.5" }))).toEqual({ erreurs: ["nombreElements", "apercuQuiz"] });
    expect(lireUnite(formulaire({ titre: "A", type: "ZIP" }))).toEqual({ erreurs: ["type"] });
  });
});

describe("contenu", () => {
  it("lien : http ou https seulement", () => {
    expect(lienValide("https://exemple.cm/a")).toBe(true);
    for (const u of ["javascript:alert(1)", "data:text/html,x", "exemple.cm", "", "file:///etc/passwd"]) expect(lienValide(u)).toBe(false);
    expect(lireContenu("LIEN", formulaire({ url: "ftp://x" }))).toEqual({ erreur: "url" });
  });
  it("texte ou quiz : non vide, 50 000 caractères au plus", () => {
    expect(lireContenu("QUIZ", formulaire({ texte: " Q1 " }))).toEqual({ contenu: { texte: "Q1" } });
    expect(lireContenu("TEXTE", formulaire({ texte: "x".repeat(50_001) }))).toEqual({ erreur: "texte" });
  });
  it("fichier : type admis pour l'unité et 500 Mo au plus (UsageFichier.CONTENU)", () => {
    expect(controlerFichier("VIDEO", { type: "video/mp4", size: 10 })).toBeNull();
    expect(controlerFichier("AUDIO", { type: "audio/x-m4a", size: 10 })).toBeNull();
    expect(controlerFichier("DOCUMENT", { type: "video/mp4", size: 10 })).toBe("type");
    expect(controlerFichier("DOCUMENT", { type: "application/pdf", size: 0 })).toBe("vide");
    expect(controlerFichier("DOCUMENT", { type: "application/pdf", size: 500 * 1024 * 1024 + 1 })).toBe("taille");
    expect(controlerFichier("TEXTE", { type: "application/pdf", size: 10 })).toBe("type");
  });
});

describe("cycle de publication", () => {
  it("états modifiables, évolution, diffusion", () => {
    expect((["BROUILLON", "EN_REVUE", "PUBLIE", "REFUSE", "RETIRE", "REMPLACEE"] as const).filter(modifiable)).toEqual(["BROUILLON", "REFUSE"]);
    expect((["BROUILLON", "EN_REVUE", "PUBLIE", "REFUSE", "RETIRE"] as const).filter(peutEvoluer)).toEqual(["PUBLIE", "RETIRE"]);
    expect(diffusionModifiable({ numero: 2, etat: "BROUILLON" })).toBe(false);
  });
  it("éléments manquants : comme VersionCours.soumettre", () => {
    const unite = { id: "u", titre: "Intro", ordre: 1, type: "TEXTE" as const, obligatoire: true, telechargeable: false, apercu: false, contenu: null };
    const v = (o: Partial<Version>) => ({ sections: [], categorie: "Gestion", niveau: "DEBUTANT", ...o }) as Version;
    expect(elementsManquants(v({ categorie: null, niveau: null }))).toEqual([{ type: "categorie" }, { type: "niveau" }, { type: "section" }]);
    expect(elementsManquants(v({ sections: [{ id: "a", titre: "A", ordre: 1, unites: [] }, { id: "b", titre: "B", ordre: 2, unites: [unite] }] })))
      .toEqual([{ type: "sectionVide", titre: "A" }, { type: "contenu", titre: "Intro", uniteId: "u" }]);
    expect(elementsManquants(v({ sections: [{ id: "b", titre: "B", ordre: 1, unites: [{ ...unite, contenu: { texte: "x" } }] }] }))).toEqual([]);
  });
});

describe("liste", () => {
  it("filtre et page relus depuis l'adresse, valeurs inconnues ignorées", () => {
    expect(lireFiltreCours({ etat: "PUBLIE", page: "2" })).toEqual({ etat: "PUBLIE", page: 1 });
    expect(lireFiltreCours({ etat: "X", page: "-1" })).toEqual({ page: 0 });
    expect(adresseListe("/vendeur/cours", { etat: "PUBLIE" }, 1)).toBe("/vendeur/cours?etat=PUBLIE&page=2");
    expect(adresseListe("/vendeur/cours", { etat: undefined })).toBe("/vendeur/cours");
  });
});

describe("unité modifiée dans le plan", () => {
  const u = { titre: "Intro", type: "DOCUMENT" as const, obligatoire: true, telechargeable: true, apercu: false };
  it("« Enregistrer » n'est proposé que si l'envoi changerait quelque chose", () => {
    expect(uniteChangee(u, { ...u })).toBe(false);
    expect(uniteChangee(u, { ...u, titre: " Intro " })).toBe(false);
    expect(uniteChangee(u, { ...u, titre: "Autre" })).toBe(true);
    expect(uniteChangee({ ...u, type: "TEXTE", telechargeable: false }, { ...u, type: "TEXTE" })).toBe(false); // sans effet hors fichier
  });
  it("options sans effet pour le type", () => {
    expect(droitPossible("telechargeable", "LIEN")).toBe(false);
    expect(droitPossible("apercu", "QUIZ")).toBe(false);
    expect(droitPossible("obligatoire", "QUIZ")).toBe(true);
  });
});
