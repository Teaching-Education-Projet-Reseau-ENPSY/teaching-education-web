import { describe, expect, it } from "vitest";
import { dictionnaires } from "@/i18n/dictionnaires";
import { estActif, navigationCampus } from "@/navigation/navigation";
import { Moi } from "@/session/moi";

const t = dictionnaires.fr;

describe("navigation du campus selon les rôles (GET /api/moi)", () => {
  it("un étudiant ne voit que ses écrans", () => {
    const s = navigationCampus(t, ["ETUDIANT"]);
    expect(s.map(x => x.role)).toEqual(["ETUDIANT"]);
    expect(s[0].liens.every(l => l.href.startsWith("/campus") && !l.href.startsWith("/campus/formateur"))).toBe(true);
  });
  it("un compte qui cumule les rôles voit une section par rôle, dans un ordre fixe", () => {
    expect(navigationCampus(t, ["ADMINISTRATEUR", "ETUDIANT"]).map(x => x.role)).toEqual(["ETUDIANT", "ADMINISTRATEUR"]);
  });
  it("un formateur gère ses classes depuis son espace ; la page d'une classe y reste active", () => {
    const [s] = navigationCampus(t, ["FORMATEUR"]);
    expect(s.liens[0]).toMatchObject({ href: "/campus/formateur/classes", libelle: "Classes enseignées" });
    expect(estActif("/campus/formateur/classes/c-1", "/campus/formateur/classes")).toBe(true);
    expect(estActif("/campus/formateur/classes/c-1", "/campus/formateur")).toBe(false);
  });
  it("aucun rôle : aucune entrée", () => expect(navigationCampus(t, [])).toEqual([]));
  it("lien actif : la page et ses sous-pages, sauf pour une racine d'espace", () => {
    expect(estActif("/institution/membres/12", "/institution/membres")).toBe(true);
    expect(estActif("/campus/notes", "/campus")).toBe(false);
    expect(estActif("/campus", "/campus")).toBe(true);
  });
});

describe("dictionnaires", () => {
  const feuilles = (o: unknown, chemin = ""): string[] =>
    typeof o === "object" && o !== null ? Object.entries(o).flatMap(([k, v]) => feuilles(v, `${chemin}.${k}`)) : [chemin];
  it("l'anglais a exactement les mêmes textes que le français", () => {
    expect(feuilles(dictionnaires.en).sort()).toEqual(feuilles(dictionnaires.fr).sort());
  });
  it("aucun texte vide", () => {
    const vides = (o: unknown, c = ""): string[] => typeof o === "string" ? (o.trim() ? [] : [c])
      : typeof o === "object" && o !== null ? Object.entries(o).flatMap(([k, v]) => vides(v, `${c}.${k}`)) : [];
    expect([...vides(dictionnaires.fr), ...vides(dictionnaires.en)]).toEqual([]);
  });
});

describe("schéma Moi (contrat socle.yaml)", () => {
  it("accepte une réponse conforme", () => {
    expect(Moi.safeParse({ id: "u1", email: null, institutions: [{ institutionId: "i", roles: ["FORMATEUR"] }], rolesPlateforme: [] }).success).toBe(true);
  });
  it("refuse un rôle inconnu du contrat", () => {
    expect(Moi.safeParse({ id: "u1", institutions: [{ institutionId: "i", roles: ["DIRECTEUR"] }], rolesPlateforme: [] }).success).toBe(false);
  });
});
